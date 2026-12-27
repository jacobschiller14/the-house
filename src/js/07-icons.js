/* ---------- views ---------- */
const IC_UP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 21h14"/></svg>';
const IC_DN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>';
const IC_PEN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const NI=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const NAVIC={session:NI('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>'),
  live:NI('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>'),
  graphs:NI('<path d="M3 17l5-6 4 3 5-7 4 4"/><path d="M3 21h18"/>'),
  stats:NI('<rect x="4" y="11" width="4" height="9" rx="1"/><rect x="10" y="5" width="4" height="15" rx="1"/><rect x="16" y="14" width="4" height="6" rx="1"/>'),
  history:NI('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')};

/* space station that orbits the moon on Home, and the rocket that lifts off when Start is tapped */
const IC_STATION='<svg viewBox="0 0 48 20" width="44" height="18"><rect x="0" y="5" width="15" height="10" rx="1" fill="#8fb4e8"/><path d="M5 5v10M10 5v10" stroke="#0b0d10" stroke-width=".8" opacity=".45"/><rect x="33" y="5" width="15" height="10" rx="1" fill="#8fb4e8"/><path d="M38 5v10M43 5v10" stroke="#0b0d10" stroke-width=".8" opacity=".45"/><rect x="15" y="9" width="18" height="2" fill="#cfd8e3"/><rect x="19" y="5.5" width="10" height="9" rx="2.5" fill="#eef3f9"/><circle cx="24" cy="10" r="1.6" fill="#8fb4e8"/><circle class="st-blink" cx="24" cy="3.6" r="1.4" fill="#4ade80"/></svg>';
const IC_ROCKET='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 68" width="204" height="408"><path d="M9 28 L2.5 40 L2.5 47 L10 42 Z M25 28 L31.5 40 L31.5 47 L24 42 Z" fill="#7fa3d6"/><path d="M17 2 C25 10 26.5 24 24.5 43 L9.5 43 C7.500 24 9 10 17 2 Z" fill="#eef3f9"/><path d="M17 2 C25 10 26.5 24 24.5 43 L19 43 C22 24 21.500 10 17 2 Z" fill="#b9c5d4"/><path d="M17 2 C20.200 5.200 22.300 9.300 23.500 14 L10.500 14 C11.700 9.300 13.800 5.200 17 2 Z" fill="#8fb4e8"/><circle cx="17" cy="21" r="3.800" fill="#26374f" stroke="#8fb4e8" stroke-width="1.500"/><rect x="11.500" y="43" width="11" height="3.500" rx="1.200" fill="#7b8592"/></svg>';
