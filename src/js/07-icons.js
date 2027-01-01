/* ---------- views ---------- */
const IC_DN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>';
const IC_PEN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const NI=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const NAVIC={session:NI('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>'),
  live:NI('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>'),
  graphs:NI('<path d="M3 17l5-6 4 3 5-7 4 4"/><path d="M3 21h18"/>'),
  stats:NI('<rect x="4" y="11" width="4" height="9" rx="1"/><rect x="10" y="5" width="4" height="15" rx="1"/><rect x="16" y="14" width="4" height="6" rx="1"/>'),
  history:NI('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  premium:NI('<path d="M7 4h10l4.5 5.5L12 20.5 2.5 9.5z"/><path d="M2.5 9.5h19M9 9.5l3 11 3-11"/>')};

/* what the pages show before there is anything to show */
function noSessions(page){
  const play=S.role==='play',what={history:'Your sessions will be logged here.',stats:'Your stats show up after your first one.',graphs:'Your graph starts with your first one.'}[page];
  return `<section class="card nosess"><i class="nosess-moon" aria-hidden="true"></i><b>No sessions yet</b><p>${play?`You have no playing sessions. When you start one, pick Playing. ${what}`:`You have no hosted sessions. ${what}`}</p></section>`}
