function viewGraphs(){
  premGraph();const lk=premLocked();
  if(S.bd)return viewBreakdown();
  const f=S.gf, pts=series(), p=S.players[f.player], quick=GQUICK.some(x=>x[0]===f.range);
  const total=pts.reduce((a,x)=>a+x.v,0), all=gfChips(f), chips=quick?all.filter(c=>c[0]!=='range'):all;
  if(!pts.length&&!all.length)return noMissions('graphs');
  const title=f.player==='all'?(S.role==='play'?'Playing net':'Hosting net'):(f.persp==='house'?`Your net vs ${esc(p?.name)}`:`${esc(p?.name)}’s net`);
  return `<div class="gf-top gr-top"><div style="min-width:0"><div class="gr-eye" id="g-eye">${title}</div>
      <b class="mono ${cls(total)}" id="g-total">${money(total)}</b></div>
      <button class="gf-btn ${chips.length?'on':''}" data-act="gf-open" aria-label="Filter${lk?', part of Premium':chips.length?`, ${chips.length} on`:''}">${lk?IC_LOCK:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>'}Filter${chips.length?`<span class="gf-n">${chips.length}</span>`:''}</button></div>
  ${chips.length?`<div class="gf-chips">${chips.map(([k,l])=>`<button class="gf-chip" data-act="gf-clear" data-k="${k}" aria-label="Remove filter ${esc(l)}">${esc(l)}<span aria-hidden="true">×</span></button>`).join('')}</div>`:''}
  ${pts.length?`<div class="chartbox"><canvas id="c1" role="img" aria-label="Running total over ${pts.length} session${pts.length===1?'':'s'}, now ${money(total)}"></canvas><div class="g-tip" id="g-tip" aria-hidden="true"></div></div>`:`<div class="empty gr-none">No sessions match these filters. <button class="btn sm ghost" data-act="gf-reset">Clear filters</button></div>`}
  <div class="gr-seg" role="group" aria-label="Time range">${GQUICK.map(([k,l])=>`<button class="${f.range===k?'on':lk?'lk':''}" data-act="gr-range" data-v="${k}" aria-pressed="${f.range===k}"${lk&&k!=='all'?` aria-label="${l}, part of Premium"`:''}>${l}</button>`).join('')}</div>
  ${pts.length?bdList(pts):''}`;
}
const GQUICK=[['1m','1M'],['3m','3M'],['6m','6M'],['1y','1Y'],['all','All']];
/* dollar labels down the side: short, so big totals don't squeeze the graph */
const axisMoney=v=>{const a=Math.abs(v),s=v<0?'-$':'$';const k=(x,u)=>s+(+x.toFixed(x<10&&x%1?1:0))+u;return a>=1e6?k(a/1e6,'M'):a>=1e4?k(a/1e3,'K'):money(v,false)};
/* the running total as a glowing line. It draws itself when the page opens or the range changes; slide a finger along it to read any night */
function drawCharts(){
  const first=$('#app').classList.contains('anim')||S.gDraw;S.gDraw=false;
  const pts=series(), tot=$('#g-total'), eye=$('#g-eye');if(!pts.length)return;
  const total=pts.reduce((a,x)=>a+x.v,0);if(first&&tot)countUp(tot,total);
  if(!window.Chart)return;
  let run=0;const data=[0,...pts.map(x=>run+=x.v)],N=data.length;
  const css=getComputedStyle(document.documentElement),V=k=>css.getPropertyValue(k).trim(),line='#e8f3ff',end=total>0?V('--pos'):total<0?V('--neg'):line;
  Chart.defaults.color=V('--muted');Chart.defaults.font.family="'Space Grotesk', system-ui, sans-serif";
  const cv=$('#c1'),tip=$('#g-tip'),box=cv.parentElement;let shown=first&&!RM.matches?0:1;
  const show=[1,Math.round((N-1)/2)||1,N-1].filter((x,i,a)=>x>0&&a.indexOf(x)===i);
  const c1=new Chart(cv.getContext('2d'),{type:'line',data:{labels:['',...pts.map(x=>dfmt(x.s.startedAt))],datasets:[{data,borderColor:line,borderWidth:2.6,borderJoinStyle:'round',cubicInterpolationMode:'monotone',fill:'origin',
      backgroundColor:c=>{const a=c.chart.chartArea;if(!a)return 'transparent';const g=c.chart.ctx.createLinearGradient(0,a.top,0,a.bottom);g.addColorStop(0,'rgba(143,192,255,.36)');g.addColorStop(1,'rgba(143,192,255,0)');return g},
      pointRadius:c=>c.dataIndex===N-1&&shown===1?5:0,pointHoverRadius:6,pointBackgroundColor:c=>c.dataIndex===N-1?end:'#fff',pointHoverBackgroundColor:'#fff',pointBorderWidth:0,pointHoverBorderWidth:8,pointHoverBorderColor:'rgba(207,230,255,.28)'}]},
    options:{animation:false,maintainAspectRatio:false,layout:{padding:{top:12,right:8}},interaction:{mode:'index',intersect:false},hover:{mode:'index',intersect:false},
      onHover:(e,act)=>scrub(act.length?act[0].index:null),plugins:{legend:{display:false},tooltip:{enabled:false}},
      scales:{x:{grid:{display:false},border:{display:false},afterBuildTicks:a=>{a.ticks=show.map(value=>({value}))},ticks:{autoSkip:false,maxRotation:0,align:'inner',font:{size:12.5}}},
        y:{border:{display:false,dash:c=>c.tick.value===0?[3,5]:[]},grid:{drawTicks:false,color:c=>c.tick.value===0?'rgba(207,230,255,.4)':V('--grid')},ticks:{maxTicksLimit:6,padding:10,font:{size:12.5},callback:axisMoney}}}},
    plugins:[{id:'glow',
      beforeDatasetsDraw(c){const g=c.ctx,a=c.chartArea;g.save();if(shown<1){g.beginPath();g.rect(a.left-12,0,(a.right-a.left+24)*shown,c.height);g.clip()}},
      beforeDatasetDraw(c){c.ctx.shadowColor='rgba(150,198,255,.85)';c.ctx.shadowBlur=16*(c.currentDevicePixelRatio||1)},
      afterDatasetsDraw(c){const g=c.ctx;g.restore();const a=c.getActiveElements();if(!a.length)return;const x=a[0].element.x,{top,bottom}=c.chartArea;g.save();g.strokeStyle='rgba(207,230,255,.55)';g.lineWidth=1;g.beginPath();g.moveTo(x,top);g.lineTo(x,bottom);g.stroke();g.restore()}}]});
  charts.push(c1);
  if(shown<1){let t0=null;const f=t=>{if(!charts.includes(c1))return;if(t0===null)t0=t;const k=Math.min(1,(t-t0)/1000);shown=k<1?1-Math.pow(1-k,2.4):1;if(k<1)c1.draw();else c1.update('none');if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
  const title=eye.textContent;let last=null;
  function scrub(i){
    if(i===last)return;last=i;tot._cu=null;
    const x=i?pts[i-1]:null,v=i===null?total:data[i];
    eye.textContent=x?dfmt(x.s.startedAt,{weekday:'short',month:'short',day:'numeric',year:'numeric'})+' · total':title;
    tot.textContent=money(v);tot.className='mono '+cls(v);fitOne(tot);
    tip.classList.toggle('on',!!x);if(!x)return;
    tip.innerHTML=`<small>${dfmt(x.s.startedAt)}${x.s.game?', '+esc(x.s.game):''}</small><b class="${cls(x.v)}">${money(x.v)}</b>`;
    /* beside the finger's line, on whichever side has room */
    const px=c1.getDatasetMeta(0).data[i].x,w=tip.offsetWidth,W=box.clientWidth;tip.style.left=Math.max(0,Math.min(W-w,px-w-12>=0?px-w-12:px+12))+'px'}
  const stop=()=>{c1.setActiveElements([]);c1.update('none');scrub(null)};
  cv.addEventListener('touchend',stop);cv.addEventListener('touchcancel',stop);cv.addEventListener('mouseleave',stop);
}
