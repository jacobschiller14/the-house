/* ---------- the move to lunaliti.com: the same app also runs at the old addresses. There it sends people to the new one, but only when
   nothing can be lost: everything on the phone has been uploaded, no game is running, and the new address really opens for them ---------- */
const NEW_HOME='https://lunaliti.com/';
function atOldAddress(){return !!window.LONESTAR_OLD||/\.(github\.io|workers\.dev)$|^www\.lunaliti\.com$/.test(location.hostname)}
let moveFrom=Date.now(),moving=false;
const canMove=()=>{
  if(!cloud.on()||S.mode!=='local'||S.movedLater||cloud.queued)return '';
  if(!cloud.signedIn)return !Object.keys(S.sessions).length&&(!S.gate||['welcome','tour'].includes(S.gate.step))&&!$('#g-email')?.value&&!$('#g-pw')?.value?'go':'';
  const a=document.activeElement,typing=!!a&&/INPUT|SELECT|TEXTAREA/.test(a.tagName);
  return !S.gate&&!S.needProfile&&!S.acct&&!S.sug&&!typing&&!openSession()&&!Object.keys(pending).length&&cloud.st.state==='idle'&&cloud.st.last>=moveFrom?'ask':'';
};
async function moveHome(){
  if(moving||!atOldAddress()||!canMove())return;
  moving=true;
  try{await fetch(NEW_HOME+'manifest.webmanifest?_='+Date.now(),{mode:'no-cors',cache:'no-store'});
    const w=canMove();
    if(w==='go')location.replace(NEW_HOME+location.hash);
    else if(w==='ask'){S.gate={step:'moved'};renderGate()}}
  catch(e){}
  moving=false;
}
const movedHTML=()=>`<h2>We’ve moved to lunaliti.com</h2><p class="g-tag">All your sessions are saved to your account. Sign in there with the same email and password.</p>
    <a class="gf-go g-go" href="${NEW_HOME}">Open lunaliti.com</a>
    <p class="g-tag g-homes"><b>Using the Home Screen icon?</b> Open lunaliti.com in Safari or Chrome, add it to your Home Screen, then delete this old icon.</p>
    <button class="tlink g-alt" data-act="g-later">Not now</button>`;
