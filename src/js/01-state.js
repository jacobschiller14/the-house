const DEFAULT_GAMES=['Blackjack',"Ultimate Texas Hold'em"];
const gamesList=()=>(S.games&&Array.isArray(S.games.list)&&S.games.list.length)?S.games.list:DEFAULT_GAMES;
function gameOptions(sel){
  const L=gamesList().slice(); if(sel&&!L.includes(sel))L.push(sel);
  return L.map(g=>`<option value="${esc(g)}" ${g===sel?'selected':''}>${esc(g)}</option>`).join('')+`<option value="__add">+ Add a game…</option>`;
}
function addGameRow(ctx){
  if(S.addingGame!==ctx)return '';
  return `<div class="addgame"><input id="ng-name" placeholder="Game name" autocomplete="off">
    <button class="btn primary" data-act="game-save">Add</button><button class="btn ghost" data-act="game-cancel">Cancel</button></div>
    <div id="ng-err" class="err"></div>`;
}
const VIEWS=[['session','Session'],['graphs','Graphs'],['stats','Stats'],['history','History']];
const S={players:{},sessions:{},payouts:{},mode:'loading',canWrite:true,view:'session',
  range:'all',filter:'all',persp:'house',skyMove:(()=>{try{return localStorage.getItem('lonestar.sky')!=='0'}catch(e){return true}})(),gf:GF0(),hf:GF0(),hq:'',fd:null,ft:'gf',g2:(()=>{try{return localStorage.getItem('lonestar.g2')||'session'}catch(e){return 'session'}})(),editing:null,ending:false,confirm:null,msg:null,note:null};
let db=null, charts=[], deferRender=false;
try{S.role=localStorage.getItem('lonestar.role')==='play'?'play':'host'}catch(e){S.role='host'}
function setRole(r){S.role=r==='play'?'play':'host';try{localStorage.setItem('lonestar.role',S.role)}catch(e){}S.gf=GF0();S.hf=GF0();S.popen=null;S.bdYears=null}

