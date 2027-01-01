/* Lunaliti billing: the only code that talks to Stripe.
   The app sends {action} with the person's sign-in: "checkout" opens Stripe's payment page, "portal" opens the page to change plan, card or
   cancel, "sync" re-reads their subscription, "stop" turns off renewal (used when someone deletes their account; they keep
   the time they paid for in case they come back), "cancel" ends it now (used by older versions of the app).
   Stripe sends its updates here too. They are never trusted as sent: the event is looked up at Stripe, then the subscription itself.
   STRIPE_SECRET_KEY is a Supabase secret. With a test key, only admins can open the payment page. */
const env = (k: string) => Deno.env.get(k) ?? "";
const KEY = env("STRIPE_SECRET_KEY").trim(), URL_ = env("SUPABASE_URL"), SERVICE = env("SUPABASE_SERVICE_ROLE_KEY"), ANON = env("SUPABASE_ANON_KEY");
const LIVE = /^(sk|rk)_live_/.test(KEY);
/* where the app lives, and the page Stripe sends people back to */
const SITES: Record<string, string> = {
  "https://lunaliti.com": "https://lunaliti.com/",
  "https://lunaliti.tracklnl.workers.dev": "https://lunaliti.tracklnl.workers.dev/",
  "https://jacobschiller14.github.io": "https://jacobschiller14.github.io/the-house/",
};
const RUNNING = ["active", "trialing", "past_due", "unpaid", "incomplete", "paused"];
type J = Record<string, any>;
class Bad extends Error { constructor(public code: string, public status = 400) { super(code); } }

function form(o: J, pre = "", out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(o)) {
    const n = pre ? `${pre}[${k}]` : k;
    if (v && typeof v === "object") form(v, n, out); else if (v !== undefined && v !== null) out.append(n, String(v));
  }
  return out;
}
async function stripe(method: string, path: string, body?: J, once?: string): Promise<J> {
  const q = method === "GET" && body ? "?" + form(body) : "";
  const r = await fetch("https://api.stripe.com/v1/" + path + q, {
    method, body: method === "GET" ? undefined : form(body ?? {}), signal: AbortSignal.timeout(20000),
    headers: { Authorization: "Bearer " + KEY, ...(once ? { "Idempotency-Key": once } : {}) },
  });
  const j = await r.json();
  if (!r.ok) { console.error("stripe", method, path.split("/")[0], r.status, j?.error?.code, j?.error?.message); throw new Bad(j?.error?.code === "resource_missing" ? "missing" : "stripe", 502); }
  return j;
}
async function db(fn: string, body: J) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: "POST", body: JSON.stringify(body), headers: { apikey: SERVICE, Authorization: "Bearer " + SERVICE, "Content-Type": "application/json" } });
  const t = await r.text();
  if (!r.ok) { console.error("db", fn, r.status, t.slice(0, 200)); throw new Bad("db", 500); }
  return t ? JSON.parse(t) : null;
}
async function person(req: Request): Promise<J> {
  const a = req.headers.get("Authorization") ?? "";
  const r = a ? await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: ANON, Authorization: a } }) : null;
  const u = r?.ok ? await r.json() : null;
  if (!u?.id) throw new Bad("signed_out", 401);
  return u;
}
async function subsOf(customer: string): Promise<J[]> { return (await stripe("GET", "subscriptions", { customer, status: "all", limit: 20 })).data; }
/* US cards only. Looks once at the card behind a new subscription's first payment; if it isn't a US card, the payment is refunded and the plan ends.
   A payment method with no country (Cash App, a bank account) is allowed: Stripe already asked for a US address. Later card changes aren't checked.
   Safe to run twice: the refund comes before the cancellation, and neither can happen twice. */
const HOME = ["US", "PR", "GU", "VI", "AS", "MP", "UM"];
async function usOnly(customer: string) {
  for (const s of await subsOf(customer)) {
    if (!RUNNING.includes(s.status) || s.metadata?.card_ok) continue;
    const paid: J[] = (await stripe("GET", "charges", { customer, limit: 100, created: { gte: s.created - 60 } })).data.filter((c: J) => c.paid);
    const c = paid.sort((a, b) => a.created - b.created)[0];
    if (!c) continue;
    const m = c.payment_method_details ?? {}, from = m.card?.country ?? m.link?.country ?? m.amazon_pay?.funding?.card?.country ?? m.klarna?.payer_details?.address?.country ?? null;
    if (!from || HOME.includes(from)) { await stripe("POST", "subscriptions/" + s.id, { metadata: { card_ok: from ?? "unknown" } }); continue; }
    await stripe("POST", "subscriptions/" + s.id, { metadata: { refused: "card_country" } });
    if (!c.refunded) await stripe("POST", "refunds", { charge: c.id, metadata: { why: "card not from the US" } }, "refund-" + c.id).catch(async (e) => { if (!(await stripe("GET", "charges/" + c.id)).refunded) throw e; });
    await stripe("DELETE", "subscriptions/" + s.id).catch(async (e) => { if ((await stripe("GET", "subscriptions/" + s.id)).status !== "canceled") throw e; });
  }
}
/* copy the customer's current subscription from Stripe into the database */
async function save(account: string, customer: string) {
  await usOnly(customer);
  const end = (s: J) => s.current_period_end ?? s.items?.data?.[0]?.current_period_end ?? 0;
  const all = await subsOf(customer), rank = (s: J) => (RUNNING.indexOf(s.status) + 1) || 99;
  const s = all.sort((a, b) => rank(a) - rank(b) || end(b) - end(a))[0];
  const every = s?.items?.data?.[0]?.price?.recurring?.interval;
  await db("billing_save", {
    account, is_live: LIVE, customer, subscription: s?.id ?? null, new_plan: every === "year" || every === "month" ? every : null, new_status: s?.status ?? null,
    until: s && end(s) ? new Date((s.cancel_at ?? end(s)) * 1000).toISOString() : null, will_cancel: !!(s && (s.cancel_at_period_end || s.cancel_at)),
  });
  return s;
}
async function fromStripe(id: string) {
  const ev = await stripe("GET", "events/" + id), o = ev.data?.object ?? {};
  const customer = typeof o.customer === "string" ? o.customer : null;
  if (!customer || !/^(customer\.subscription\.|checkout\.session\.completed$)/.test(ev.type)) return "ignored";
  const account = (await db("billing_owner", { customer })) ?? o.metadata?.user_id ?? null;
  if (!account || !/^[0-9a-f-]{36}$/.test(account)) { await usOnly(customer); return "no account"; }
  await save(account, customer);
  return "saved";
}
async function act(req: Request, b: J) {
  const u = await person(req), acc = await db("billing_account", { account: u.id, is_live: LIVE });
  const back = SITES[req.headers.get("Origin") ?? ""] ?? Object.values(SITES)[0];
  if (b.action === "sync") { const s = acc.customer ? await save(u.id, acc.customer) : null; return { ok: true, refused: s?.status === "canceled" && s.metadata?.refused || null }; }
  if (b.action === "stop") {
    if (acc.customer) {
      for (const s of await subsOf(acc.customer)) {
        if (["active", "trialing"].includes(s.status)) { if (!s.cancel_at_period_end && !s.cancel_at) await stripe("POST", "subscriptions/" + s.id, { cancel_at_period_end: "true" }); }
        else if (RUNNING.includes(s.status)) await stripe("DELETE", "subscriptions/" + s.id); // not paid for: Stripe would keep trying the card
      }
      await save(u.id, acc.customer);
    }
    return { ok: true };
  }
  if (b.action === "cancel") {
    if (acc.customer) {
      for (const s of await subsOf(acc.customer)) if (RUNNING.includes(s.status)) await stripe("DELETE", "subscriptions/" + s.id);
      await save(u.id, acc.customer);
    }
    return { ok: true };
  }
  if (b.action === "portal") {
    if (!acc.customer) throw new Bad("no_subscription");
    return { url: (await stripe("POST", "billing_portal/sessions", { customer: acc.customer, return_url: back + "?billing=back#premium" })).url };
  }
  if (b.action === "checkout") {
    if (!LIVE && !acc.admin) throw new Bad("not_open", 403);
    if (b.plan !== "year" && b.plan !== "month") throw new Bad("plan");
    let customer = acc.customer;
    if (customer) { const c = await stripe("GET", "customers/" + customer).catch((e) => { if (e.code === "missing") return { deleted: true }; throw e; }); if (c.deleted) customer = null; }
    const had = customer ? await subsOf(customer) : [];
    if (had.some((s) => ["active", "trialing", "past_due", "unpaid", "paused"].includes(s.status))) { await save(u.id, customer); throw new Bad("already", 409); }
    // each refused payment costs a fee, so stop after three
    if (had.filter((s) => s.metadata?.refused).length >= 3) throw new Bad("card_country", 403);
    if (!customer) {
      customer = (await stripe("POST", "customers", { email: u.email, metadata: { user_id: u.id } }, `customer-${u.id}-${acc.customer ?? "first"}`)).id;
      await db("billing_save", { account: u.id, is_live: LIVE, customer, subscription: null, new_plan: null, new_status: null, until: null, will_cancel: false });
    }
    const price = (await stripe("GET", "prices", { "lookup_keys": ["premium_" + b.plan], active: true, limit: 1 })).data[0];
    if (!price) throw new Bad("no_price", 500);
    const cost = "$" + (price.unit_amount / 100).toFixed(2);
    const s = await stripe("POST", "checkout/sessions", {
      mode: "subscription", customer, client_reference_id: u.id, line_items: [{ price: price.id, quantity: 1 }],
      // US only: Stripe can limit the shipping country but not the billing one, so the US address is asked for there
      shipping_address_collection: { allowed_countries: ["US"] }, customer_update: { address: "auto", shipping: "auto" }, adaptive_pricing: { enabled: "false" },
      // the person must tick this before paying: a clear yes to automatic renewal, with the real price
      consent_collection: { terms_of_service: "required" },
      custom_text: { terms_of_service_acceptance: { message: `I agree that my plan **renews automatically at ${cost} every ${b.plan}** until I cancel, and to the [Terms](${back}legal/terms.html) and [Refund policy](${back}legal/refunds.html). I can cancel any time on the Premium page.` },
        shipping_address: { message: "Nothing is shipped. Premium is only sold in the United States for now, so you need a US address and a US card. Payments from other cards are refunded." } },
      subscription_data: { metadata: { user_id: u.id } }, success_url: back + "?billing=paid#premium", cancel_url: back + "#premium",
    });
    return { url: s.url };
  }
  throw new Bad("action");
}
Deno.serve(async (req) => {
  const o = req.headers.get("Origin") ?? "";
  const h = { "Content-Type": "application/json", Vary: "Origin", ...(SITES[o] ? { "Access-Control-Allow-Origin": o, "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST" } : {}) };
  const send = (x: J, status = 200) => new Response(JSON.stringify(x), { status, headers: h });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  if (req.method !== "POST") return send({ error: "method" }, 405);
  try {
    if (!/^(sk|rk)_(test|live)_/.test(KEY)) throw new Bad("no_key", 503);
    const b = await req.json().catch(() => ({}));
    if (b.object === "event") return send({ ok: /^evt_\w+$/.test(b.id) ? await fromStripe(b.id) : "ignored" });
    return send(await act(req, b));
  } catch (e) {
    if (!(e instanceof Bad)) console.error(e);
    return send({ error: e instanceof Bad ? e.code : "failed" }, e instanceof Bad ? e.status : 500);
  }
});
