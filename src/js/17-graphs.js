function viewGraphs(){
  if(S.bd)return viewBreakdown();
  const f=S.gf, pts=series(), p=S.players[f.player];
  const total=pts.reduce((a,x)=>a+x.v,0), chips=gfChips(f);
  if(!pts.length&&!chips.length)return noMissions('graphs');
  const title=f.player==='all'?(S.role==='play'?'Playing net':'Hosting net'):(f.persp==='house'?`Your net vs ${esc(p?.name)}`:`${esc(p?.name)}’s net`);
  return `<section class="card">
    <div class="gf-top"><div style="min-width:0"><div class="eyebrow" id="g-eye">${title}</div>
      <b class="mono ${cls(total)}" id="g-total" style="font-size:34px;letter-spacing:-.03em;display:block;margin-top:4px">${money(total)}</b>
      <div class="g-night" id="g-night">&nbsp;</div></div>
      <button class="gf-btn ${chips.length?'on':''}" data-act="gf-open" aria-label="Filter${chips.length?`, ${chips.length} on`:''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filter${chips.length?`<span class="gf-n">${chips.length}</span>`:''}</button></div>
    ${chips.length?`<div class="gf-chips">${chips.map(([k,l])=>`<button class="gf-chip" data-act="gf-clear" data-k="${k}" aria-label="Remove filter ${esc(l)}">${esc(l)}<span aria-hidden="true">×</span></button>`).join('')}</div>`:''}
    ${pts.length?`<div class="chartbox" style="margin-top:10px"><canvas id="c1"></canvas></div>`:`<div class="empty">No sessions match ${chips.length?'these filters':'yet'}.${chips.length?' <button class="btn sm ghost" data-act="gf-reset">Clear filters</button>':''}</div>`}
  </section>
  ${pts.length?bdList(pts):''}`;
}
function drawCharts(){
  if(!window.Chart)return;
  const pts=series(); if(!pts.length)return;
  let run=0; const cum=pts.map(x=>run+=x.v);
  const labels=pts.map(x=>dfmt(x.s.startedAt));
  const css=getComputedStyle(document.documentElement),V=k=>css.getPropertyValue(k).trim();Chart.defaults.color=V('--muted');Chart.defaults.borderColor=V('--grid');Chart.defaults.font.family="'Space Grotesk', system-ui, sans-serif";
  const grid={color:V('--grid')},noBorder={display:false}, tick={callback:v=>money(v,false)};
  const tip={callbacks:{title:i=>dfmt(pts[i[0].dataIndex].s.startedAt,{weekday:'short',month:'short',day:'numeric',year:'numeric'}),label:c=>' '+money(c.parsed.y)}};
  const ctx=$('#c1').getContext('2d');
  charts.push(new Chart(ctx,{type:'line',data:{labels:['Start',...labels],datasets:[{data:[0,...cum],borderColor:V('--line-c'),backgroundColor:V('--fill'),fill:'origin',tension:.25,pointRadius:pts.length>40?0:2.5,pointBackgroundColor:V('--line-c'),pointHoverRadius:4,borderWidth:1.5}]},
    options:{maintainAspectRatio:false,interaction:{mode:'index',intersect:false},hover:{mode:'index',intersect:false},
      onHover:(e,act)=>scrub(act.length?act[0].index:null),
      plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x:{grid:{display:false},border:noBorder},y:{grid,ticks:tick,border:noBorder}}},
    plugins:[{id:'crosshair',afterDatasetsDraw(c){const a=c.getActiveElements();if(!a.length)return;const x=a[0].element.x,{top,bottom}=c.chartArea,g=c.ctx;g.save();g.strokeStyle=V('--text');g.globalAlpha=.35;g.lineWidth=1;g.setLineDash([4,4]);g.beginPath();g.moveTo(x,top);g.lineTo(x,bottom);g.stroke();g.restore()}}]}));
  const c1=charts[charts.length-1], cv=$('#c1'), eye=$('#g-eye'), tot=$('#g-total'), ngt=$('#g-night');
  const base={eye:eye.textContent,tot:tot.textContent,cls:tot.className};
  function scrub(i){
    if(i===null){eye.textContent=base.eye;tot.textContent=base.tot;tot.className=base.cls;ngt.innerHTML='&nbsp;';fitOne(tot);return}
    const v=i?cum[i-1]:0;
    eye.textContent=i?dfmt(pts[i-1].s.startedAt,{weekday:'short',month:'short',day:'numeric',year:'numeric'})+' · total':'Start';
    tot.textContent=money(v);tot.className='mono '+cls(v);fitOne(tot);
    ngt.innerHTML=i?`<span class="${cls(pts[i-1].v)}">${money(pts[i-1].v)}</span> that night${pts[i-1].s.game?' · '+esc(pts[i-1].s.game):''}`:'&nbsp;';
  }
  const end=()=>{c1.setActiveElements([]);c1.update('none');scrub(null)};
  cv.addEventListener('touchend',end);cv.addEventListener('touchcancel',end);cv.addEventListener('mouseleave',end);
}
