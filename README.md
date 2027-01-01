# Lunaliti

Track what you win and lose at table games, whether you're hosting (the house) or playing. Live site: https://lunaliti.com/

## How the code is laid out

The site is one file, `index.html`, but **you never edit it directly**. It's built from the pieces in `src/`:

```
src/shell.html      the page skeleton (head, header, nav); @@CSS@@ and @@JS@@ mark where the pieces go
src/css/NN-*.css    styles, joined in number order
src/js/NN-*.js      code, joined in number order into one script
tools/build.js      joins them into index.html
tools/site.js       packs the public files into dist/ for Cloudflare (not committed); settings in wrangler.jsonc
tools/legal.js      makes legal/*.html (privacy, terms, refunds) from src/legal/*.md
tools/lint.js       static checks (see below)
tests/              browser checks, a stand-in Supabase server, sample data
```

Order matters. JS files run top to bottom as one script, so a file can use anything defined in a lower-numbered file. In CSS, when two rules tie, the higher-numbered file wins.

| JS file | What's in it |
|---|---|
| 01-state | the app state `S`, games list, Hosting/Playing switch |
| 02-helpers-math | formatting, money, dates, the stats chart, net math for hosting vs playing |
| 03-storage | saving to the phone (debounced), flush on close |
| 04-cloud | Supabase: password sign-in, sign-up/reset codes, profile, sync, delete account |
| 05-backup | backup file, spreadsheet export, import |
| 06-load | startup (`init`), loading saved data |
| 07-icons | SVG icons |
| 08-sky-planets | moving background, stars, home planets and their clock |
| 09-accounts-ui | welcome / sign-in / sign-up / reset screens, profile form, Account page |
| 10-fit-role | big numbers that shrink to fit, the H/P token menu |
| 11-account-actions | Account page actions: save, change password, delete |
| 12-render | header and the main `render()` |
| 13-live-session | Home and live session: editor, players, close-out panel |
| 14-graph-filters-data | filter state, the data series behind Graphs, date boxes |
| 15-filter-sheet | the Filters sheet |
| 16-breakdown | Graphs → By week / month / location |
| 17-graphs | the Graphs page and chart drawing |
| 18-stats | the Stats page, player cards |
| 19-player-picker | saved-player dropdown when adding someone |
| 19-edge-data | Ultimate Texas Hold'em odds, made outside the app by the programs in `tools/odds/` |
| 19-edge | the Edge calculator under each hosted night in History (Premium): expected against actual, the luck label and the bet details sheet. The details are saved on the session as the optional `edge`; the net rule doesn't use them |
| 19-payouts | the Edge calculator page in the menu (Premium): what each game pays, side bets, the max payout, and the house edge from them. One record per game in `S.payouts`, synced as `docs` rows with `col='payouts'`, id `g_` plus the game's name. Also the "Save correct game" popup |
| 19-premium | the Premium page, locked Stats, the plan screen, and `PREM`, this person's plan. It follows the switches in the admin app (`my_premium`, kept on the phone for offline); `?premium=free`, `trial`, `week`, `gift` or `member` previews a state |
| 20-players-history | the History page |
| 21-events | every tap, change and key handler (the big `switch(act)`) |
| 21-add-home | The Add to Home Screen page, shown on every opening in a phone's browser |
| 22-auto-update | `BUILD` version and the update check |

CSS files are named for the screen they style.

## Making a change

1. Edit the file in `src/` for the part you're changing.
2. `node tools/build.js` to rebuild `index.html`. The page has a security policy that only runs this exact script and only talks to our own site and Supabase. To load or call anything from a new address, add it to the policy in `src/shell.html`. For the claude.ai copy, use `node tools/build.js --claude-copy <file>`.
3. `bash tests/check.sh` runs everything. `bash tests/check.sh quick` runs build and lint only.
4. Bump `BUILD` in `src/js/22-auto-update.js` so phones pick up the new version.
5. Commit and push. The hooks in `.githooks/` run the checks for you: a commit is blocked if `index.html` is out of date or lint fails, and a push is blocked unless every check passes. A push that only changes images, `manifest.webmanifest` or `.md` notes runs the quick checks (build, lint, and `tools/links.js`, which makes sure every linked file and manifest icon exists at the right size); anything else runs the full check. Turn the hooks on once per clone with `git config core.hooksPath .githooks`.

Rules that keep one change from breaking another:

- **Prefix class names with the screen** (`gf-` filters, `bd-` breakdown, `pf-`/`ac-` account, `g-` sign-in, `pl-` players). A short generic name like `.pl` is how the planets once restyled the player cards. Lint fails if a class gets its own base rule in two files.
- **Every button uses `data-act="name"`**, handled in `21-events.js` (`case 'name':`) or in `gateHandle` for `g-` sign-in actions. Lint fails if a button's action has no handler.
- **Read values from the screen before re-rendering.** `render()` and `renderAcct()` replace the markup, so typed text is lost unless you save it into `S` first.
- **Keep every text box at 16px or more.** iPhone zooms into anything smaller.
- **Don't edit `index.html`, and don't search-and-replace across files.** Change the one place you mean.

## What the checks cover

`tools/lint.js`
- the joined script parses
- no name declared twice (a second `function x` would silently replace the first)
- every `data-act` has a handler
- no CSS class gets its own base rule in two files
- every `#id` the code looks up exists in some markup
- one `BUILD` line, with the update matcher intact
- `index.html` matches `src/`
- warnings for unused functions, handlers and CSS

`tests/` (needs Playwright and Google Chrome; `cd tests && npm install` once)
- `accounts.js`: sign-up, codes, sign-in, wrong password, forgot password, profile and photo, Account page, change password, keep/start fresh, two phones, sign out, expired sign-in, delete account, offline, screen sizes. Runs against `mock-supabase.py`.
- `hunt.js`: 14 groups of user scenarios on normal, empty, single-session, losing and odd data, looking for NaN, overflow, sideways scrolling, small text boxes, lost edits and JS errors.
- `regress.js`: walks every screen with sample data and on an empty app, and checks that Home fits on small, large and sideways phones.
- `screens.js` + `compare.py`: pixel snapshots with a frozen clock. `check.sh` lists every screen that looks different from the live version, so unintended visual changes stand out.

## Data

Sessions are saved on the phone first and synced to Supabase (`docs` table, one row per player, session or setting) when signed in. Profiles live in `profiles`. Row-level security limits every user to their own rows. Codes are 8 digits and use the Confirm signup and Reset Password email templates (`{{ .Token }}`).

## Admin app
`admin/` is a separate page (`/the-house/admin/`) with its own sign-in. It calls the database functions `admin_accounts()`, `admin_account(account)` and `admin_suggestions()`, which refuse anyone not in the `admins` table; that table can only be changed in the Supabase SQL editor. It sets Premium with `admin_set_premium(account, premium)` for one person and `admin_set_premium_mode(mode)` for everyone (`off`, `free` or `paid`, which starts a free week). The only other change it can make is `admin_set_active(account, active)`: deactivating sets `auth.users.banned_until` and ends the account's sign-ins (nothing is deleted). Only sign-ups that never entered their email code can be deactivated. Its content policy allows no inline scripts or styles. Tested by `tests/admin.js`.

## Keeping the database awake

`.github/workflows/keep-awake.yml` calls `keep_awake()` once a day, because Supabase pauses free projects after a quiet week. The function only records the time in `private.heartbeat`.

## Payments

`supabase/functions/billing/index.ts` is the only code that talks to Stripe: it opens Stripe's payment and manage pages, receives Stripe's updates and records them in `private.subscriptions`. Pushing does not deploy it; it is deployed to Supabase separately, with JWT checking off because Stripe calls it too (it checks sign-ins itself). The key is the Supabase secret `STRIPE_SECRET_KEY`. While that is a test key, only admins can pay and only admins' test subscriptions count. Prices are found by lookup key, `premium_month` and `premium_year`; the amounts shown in the app are `PRICE` in `src/js/19-premium.js`.
