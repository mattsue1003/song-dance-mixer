(()=>{"use strict";
const $=id=>document.getElementById(id), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const mmss=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s/60)%60,x=String(s%60).padStart(2,"0");return h?`${h}:${String(m).padStart(2,"0")}:${x}`:`${m}:${x}`};
const parseT=s=>{const p=String(s).trim().replace(/：/g,":").split(":").map(Number);return p.some(n=>!isFinite(n)||n<0)||!String(s).trim()?NaN:p.reduce((a,n)=>a*60+n,0)};
const LS={get(k,d){try{return JSON.parse(localStorage.getItem("mixer."+k))??d}catch{return d}},set(k,v){try{localStorage.setItem("mixer."+k,JSON.stringify(v));return true}catch{return false}}};
const VID=/^[\w-]{11}$/;

/* ---------- 資料 ---------- */
const T=window.TRACKS, LONG=window.LONGS;
let mine=LS.get("mine",[]);
const byK=new Map(); const reindex=()=>{byK.clear();T.forEach(t=>byK.set(t.k,t));mine.forEach(t=>byK.set(t.k,t))};
T.forEach((t,i)=>{t.i=i;t.k=t.L?`${t.v}@${Math.floor(t.a)}`:t.v});
reindex();
const len=t=>t.b-t.a;
const speed=t=>!t.bpm?"":t.bpm<100?"慢":t.bpm<=126?"中":"快";
const era=t=>!t.y||t.y<0?"":t.y<1970?"1960 以前":t.y<1980?"1970":t.y<1990?"1980":t.y<2000?"1990":t.y<2010?"2000":"2010 以後";
const thumb=v=>`https://i.ytimg.com/vi/${v}/mqdefault.jpg`;
const artist=t=>[t.s,t.y>0?t.y+" 年":""].filter(Boolean).join("，");

/* ---------- 練習帶 ---------- */
let L=LS.get("cur",null)||{n:"我的練習帶",g:10,loop:false,i:[]};
L.i=L.i.filter(x=>byK.has(x.k)||x.t);
const tk=x=>x.t||byK.get(x.k);
const A=x=>x.a??tk(x).a, B=x=>x.b??tk(x).b, N=x=>x.r||1;
const zone=(x,i,n)=>x.z||(n>=3&&i===0?"w":n>=3&&i===n-1?"c":"m");
const ZN={w:"暖身",m:"主運動",c:"緩和"};
const total=()=>{const n=L.i.reduce((s,x)=>s+N(x),0);return L.i.reduce((s,x)=>s+(B(x)-A(x))*N(x),0)+Math.max(0,n-1)*L.g};
const inList=k=>L.i.some(x=>x.k===k);
const saveCur=()=>LS.set("cur",L);
function add(k,quiet){const t=byK.get(k);if(!t)return;L.i.push({k});if(!quiet){drawDeck();toast(`已加入〈${t.t}〉，目前 ${L.i.length} 首`)}}
function toggle(k){const j=L.i.findIndex(x=>x.k===k);if(j>=0){const t=tk(L.i[j]);L.i.splice(j,1);drawDeck();toast(`已拿掉〈${t.t}〉`)}else add(k)}

function drawDeck(){
  const n=L.i.length,el=$("list");
  $("listName").value=L.n;$("gap").value=String(L.g);$("loop").checked=!!L.loop;
  $("total").textContent=mmss(total());$("nSongs").textContent=n+" 首";
  $("hSum").textContent=n?`${n} 首，${mmss(total())}`:"還沒選歌";
  $("empty").hidden=n>0;$("playAll").disabled=!n;["save","share","print","empt"].forEach(i=>$(i).disabled=!n);
  $("tape").innerHTML=L.i.map((x,i)=>`<i class="${zone(x,i,n)}" style="flex:${(B(x)-A(x))*N(x)}"></i>`).join("");
  el.innerHTML=L.i.map((x,i)=>{const t=tk(x),z=zone(x,i,n);return `<li class="${z}" draggable="true" data-i="${i}"><span class="n">${i+1}</span><span><span class="t">${esc(t.t)}</span><br><span class="s">${esc(t.p)}，${esc(t.c)}</span></span><span class="d">${mmss((B(x)-A(x))*N(x))}</span>
  <span class="tools"><button data-a="up" ${i?"":"disabled"} aria-label="把${esc(t.t)}往上移">上移</button><button data-a="dn" ${i<n-1?"":"disabled"} aria-label="把${esc(t.t)}往下移">下移</button><select data-a="z" aria-label="${esc(t.t)}的階段">${Object.entries(ZN).map(([k,v])=>`<option value="${k}" ${k===z?"selected":""}>${v}</option>`).join("")}</select><select data-a="r" aria-label="${esc(t.t)}播放次數">${[1,2,3,4].map(r=>`<option value="${r}" ${r===N(x)?"selected":""}>${r} 次</option>`).join("")}</select><button data-a="ed" aria-label="調整${esc(t.t)}的開始和結束">起訖</button><button data-a="rm" class="rm" aria-label="移除${esc(t.t)}">移除</button></span></li>`}).join("");
  saveCur();markIn();
}
function markIn(){
  $$("[data-song]").forEach(c=>{const on=inList(c.dataset.song);c.classList.toggle("in",on);const b=c.matches("button")?c:c.querySelector(".add");if(!b)return;if(c.matches(".strip button"))return;b.textContent=on?"已加入，按一下拿掉":"加入";b.classList.toggle("ghost",on)});
  $$(".segs button[data-k]").forEach(b=>{const on=inList(b.dataset.k);b.classList.toggle("in",on);b.textContent=on?"已加入":"加入"});
}
const move=(i,j)=>{const[x]=L.i.splice(i,1);L.i.splice(j,0,x);drawDeck()};
$("list").addEventListener("click",e=>{const b=e.target.closest("button[data-a]");if(!b)return;const i=+b.closest("li").dataset.i,a=b.dataset.a;
  if(a==="up")move(i,i-1);else if(a==="dn")move(i,i+1);else if(a==="rm"){L.i.splice(i,1);drawDeck()}else if(a==="ed")editItem(i)});
$("list").addEventListener("change",e=>{const s=e.target;if(!s.dataset.a)return;const x=L.i[+s.closest("li").dataset.i];if(s.dataset.a==="z")x.z=s.value;else x.r=+s.value;drawDeck()});
let dragI=-1;
$("list").addEventListener("dragstart",e=>{const li=e.target.closest("li");if(!li)return;dragI=+li.dataset.i;li.classList.add("drag");e.dataTransfer.effectAllowed="move"});
$("list").addEventListener("dragover",e=>{if(dragI<0)return;e.preventDefault();$$("li.over",$("list")).forEach(l=>l.classList.remove("over"));e.target.closest("li")?.classList.add("over")});
$("list").addEventListener("drop",e=>{e.preventDefault();const li=e.target.closest("li");if(li&&dragI>=0)move(dragI,+li.dataset.i);dragI=-1});
$("list").addEventListener("dragend",()=>{dragI=-1;$$("li",$("list")).forEach(l=>l.classList.remove("drag","over"))});
$("listName").onchange=e=>{L.n=e.target.value.trim()||"我的練習帶";drawDeck()};
$("gap").onchange=e=>{L.g=+e.target.value;drawDeck()};$("loop").onchange=e=>{L.loop=e.target.checked;saveCur()};
$("empt").onclick=()=>{const old=L.i;L.i=[];drawDeck();toast("已清空",["復原",()=>{L.i=old;drawDeck()}])};
$("deckHandle").onclick=()=>{const o=$("deck").classList.toggle("open");$("deckHandle").setAttribute("aria-expanded",o)};

function editItem(i){const x=L.i[i],t=tk(x);
  dlg(`<h2>調整〈${esc(t.t)}〉的起訖</h2><p>只播想要的那一段，例如跳過開頭的說明。時間寫成 分:秒。</p>
  <div class="frame" style="margin-top:10px">${frame(t.v,A(x),0,0)}</div>
  <div class="two" style="margin-top:12px"><div class="fld"><label for="eA">開始</label><input type="text" id="eA" value="${mmss(A(x))}"></div><div class="fld"><label for="eB">結束</label><input type="text" id="eB" value="${mmss(B(x))}"></div></div><p class="err" id="eErr" role="alert"></p>
  <div class="row"><button class="btn" id="eOk">套用</button><button class="btn ghost" id="eRs">恢復原本</button><button class="btn ghost" data-close>取消</button></div>`);
  $("eOk").onclick=()=>{const a=parseT($("eA").value),b=parseT($("eB").value);if(!(b-a>=5)){$("eErr").textContent="結束時間要比開始時間晚至少 5 秒。";return}
    if(a!==Math.round(A(x)))x.a=a;if(b!==Math.round(B(x)))x.b=b;$("dlg").close();drawDeck()};
  $("eRs").onclick=()=>{delete x.a;delete x.b;$("dlg").close();drawDeck()};
}

/* ---------- 對話框與提示 ---------- */
const frame=(v,a,b,auto)=>`<iframe src="https://www.youtube.com/embed/${v}?start=${Math.floor(a)}${b?`&end=${Math.ceil(b)}`:""}${auto?"&autoplay=1":""}&rel=0&playsinline=1" title="影片" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
function dlg(h){$("dlgIn").innerHTML=h;if(!$("dlg").open)$("dlg").showModal()}
$("dlg").addEventListener("close",()=>$("dlgIn").innerHTML="");
$("dlg").addEventListener("click",e=>{if(e.target===$("dlg")||e.target.closest("[data-close]"))$("dlg").close()});
let tt;function toast(m,act){const el=$("toast");el.textContent=m;el.style.pointerEvents=act?"auto":"none";if(act){const b=document.createElement("button");b.textContent=act[0];b.style.cssText="margin-left:14px;border:0;background:none;color:#f7cf6d;font-weight:700";b.onclick=()=>{act[1]();el.classList.remove("on")};el.append(b)}el.classList.add("on");clearTimeout(tt);tt=setTimeout(()=>el.classList.remove("on"),act?6000:2200)}
function preview(k){const t=byK.get(k);if(!t)return;dlg(`<h2>${esc(t.t)}</h2><p>${esc([artist(t),t.p,t.c].filter(Boolean).join("，"))}</p><div class="frame" style="margin-top:10px">${frame(t.v,t.a,t.L||t.mine?t.b:0,1)}</div><div class="row"><button class="btn" id="pvAdd">${inList(k)?"從練習帶拿掉":"加入練習帶"}</button><button class="btn ghost" data-close>關閉</button><a href="https://www.youtube.com/watch?v=${t.v}&t=${Math.floor(t.a)}s" target="_blank" rel="noopener">在 YouTube 開啟</a></div>`);
  $("pvAdd").onclick=()=>{toggle(k);$("dlg").close()}}

/* ---------- 選歌曲 ---------- */
const F=[
 {k:"p",lab:"姿勢",o:["坐姿","站姿"],f:t=>t.p},
 {k:"r",lab:"語言",o:["華台語","外語"],n:{"華台語":"華語台語"},f:t=>t.r},
 {k:"sp",lab:"速度",o:["慢","中","快"],n:{"慢":"慢，100 拍以下","中":"中等，100–126 拍","快":"快，126 拍以上"},f:speed},
 {k:"y",lab:"年代",o:["1960 以前","1970","1980","1990","2000","2010 以後"],f:era},
 {k:"src",lab:"來源",o:["單曲影片","長影片段落"],f:t=>t.L?"長影片段落":"單曲影片"}];
const S={};F.forEach(f=>S[f.k]=new Set());let shown=48;
$("filters").innerHTML=F.map(f=>`<div class="frow"><b>${f.lab}</b><div>${f.o.map(o=>`<button class="chip" aria-pressed="false" data-f="${f.k}" data-o="${o}">${f.n?.[o]||o}</button>`).join("")}</div></div>`).join("");
$("filters").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;const s=S[b.dataset.f],o=b.dataset.o;s.has(o)?s.delete(o):s.add(o);b.setAttribute("aria-pressed",s.has(o));shown=48;drawSongs()};
$("clearF").onclick=()=>{F.forEach(f=>S[f.k].clear());$$(".chip",$("filters")).forEach(c=>c.setAttribute("aria-pressed",false));$("q").value="";shown=48;drawSongs()};
const norm=s=>String(s||"").toLowerCase().replace(/臺/g,"台").replace(/[\s\W_]+/gu,m=>m.replace(/[^\p{L}\p{N}]/gu,""));
T.forEach(t=>t.q=norm([t.t,t.s,t.c,t.te].join("")));
const card=t=>`<article class="song" data-song="${esc(t.k)}"><button class="thumb" data-pv="${esc(t.k)}" aria-label="試看${esc(t.t)}"><img loading="lazy" src="${thumb(t.v)}" alt=""><span class="pv">試看</span><span class="len">${mmss(len(t))}</span></button><div class="sb"><h4>${esc(t.t)}</h4>${artist(t)?`<div class="by">${esc(artist(t))}</div>`:""}<div class="by">${esc(t.te||t.c)}</div><div class="meta"><span>${esc(t.p)}</span>${t.bpm?`<span>${speed(t)}速，約 <b>${Math.round(t.bpm)}</b> 拍</span>`:""}${t.L?`<span class="from">長影片段落</span>`:""}</div><button class="btn add" data-add="${esc(t.k)}">加入</button>${t.mine?`<button class="link" data-del="${esc(t.k)}">刪除這一段</button>`:""}</div></article>`;
function drawSongs(){
  const q=norm($("q").value);
  let R=T.filter(t=>(!q||t.q.includes(q))&&F.every(f=>!S[f.k].size||S[f.k].has(f.f(t))));
  const s=$("sort").value;
  if(s==="t")R.sort((a,b)=>a.t.localeCompare(b.t,"zh-Hant"));
  else if(s==="y")R.sort((a,b)=>(a.y>0?a.y:9999)-(b.y>0?b.y:9999));
  else if(s==="slow")R.sort((a,b)=>(a.bpm||999)-(b.bpm||999));
  else if(s==="len")R.sort((a,b)=>len(a)-len(b));
  else R.sort((a,b)=>a.o-b.o);
  const any=q||F.some(f=>S[f.k].size);const ns=S.sp.size?"（還沒測速度的歌沒有列出）":"";
  $("count").textContent=R.length?`${R.length} 段歌曲${ns}`:"找不到符合的歌，換個歌名或少選一個條件試試。";$("clearF").hidden=!any;
  $("grid").innerHTML=R.slice(0,shown).map(card).join("");$("more").hidden=R.length<=shown;markIn();
}
$("q").oninput=()=>{shown=48;drawSongs()};$("sort").onchange=()=>{shown=48;drawSongs()};$("more").onclick=()=>{shown+=48;drawSongs()};
document.addEventListener("click",e=>{const a=e.target.closest("[data-add]"),p=e.target.closest("[data-pv]"),d=e.target.closest("[data-del]");
  if(a)toggle(a.dataset.add);else if(p)preview(p.dataset.pv);
  else if(d){const k=d.dataset.del;mine=mine.filter(t=>t.k!==k);L.i=L.i.filter(x=>x.k!==k);LS.set("mine",mine);reindex();drawMine();drawDeck();toast("已刪除這一段")}});

/* ---------- 長影片 ---------- */
let lp="";
$("lfilters").innerHTML=`<div class="frow"><b>姿勢</b><div>${["","坐姿","站姿"].map((o,i)=>`<button class="chip" aria-pressed="${!i}" data-o="${o}">${o||"全部"}</button>`).join("")}</div></div>`;
$("lfilters").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;lp=b.dataset.o;$$(".chip",$("lfilters")).forEach(c=>c.setAttribute("aria-pressed",c===b));drawLongs()};
function drawLongs(){
  $("longList").innerHTML=LONG.filter(l=>!lp||l.p===lp).map(l=>{const seg=T.filter(t=>t.L===l.v);let c=0;const st=[];
    seg.forEach(t=>{if(t.a-c>3)st.push(`<button class="x" tabindex="-1" aria-hidden="true" style="flex:${t.a-c}"></button>`);st.push(`<button data-song="${t.k}" data-add="${t.k}" style="flex:${len(t)}" title="${esc(t.t)}，${mmss(t.a)} 到 ${mmss(t.b)}">${esc(t.t)}</button>`);c=t.b});
    if(l.d-c>3)st.push(`<button class="x" tabindex="-1" aria-hidden="true" style="flex:${l.d-c}"></button>`);
    return `<article class="long"><button class="thumb" data-lv="${l.v}" aria-label="試看${esc(l.t)}"><img loading="lazy" src="${thumb(l.v)}" alt=""><span class="pv">試看整支</span><span class="len">${mmss(l.d)}</span></button><div><h4>${esc(l.t)}</h4><p class="by">${esc(l.c)}，${esc(l.p)}，${seg.length} 段</p><button class="btn ghost whole" data-all="${l.v}">整支依序加入</button></div><div class="strip">${st.join("")}</div><ol class="segs">${seg.map(t=>`<li><span class="tm">${mmss(t.a)}</span><span class="nm">${esc(t.t)}</span><button data-pv="${t.k}" aria-label="試看${esc(t.t)}">試看</button><button data-k="${t.k}" data-add="${t.k}">加入</button></li>`).join("")}</ol></article>`}).join("");markIn()}
$("longList").addEventListener("click",e=>{const a=e.target.closest("[data-all]"),v=e.target.closest("[data-lv]");
  if(a){const s=T.filter(t=>t.L===a.dataset.all&&!inList(t.k));s.forEach(t=>add(t.k,1));drawDeck();toast(`已加入 ${s.length} 段`)}
  if(v){const l=LONG.find(x=>x.v===v.dataset.lv);dlg(`<h2>${esc(l.t)}</h2><div class="frame" style="margin-top:10px">${frame(l.v,0,0,1)}</div><div class="row"><button class="btn ghost" data-close>關閉</button></div>`)}});

/* ---------- YouTube API ---------- */
let apiP;const api=()=>apiP||(apiP=new Promise((ok,no)=>{if(window.YT?.Player)return ok();window.onYouTubeIframeAPIReady=ok;const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=()=>{apiP=null;no(new Error("api"))};document.head.append(s)}));

/* ---------- 自己切段 ---------- */
let cp,cv="",cTitle="";
const ytId=u=>{u=u.trim();if(VID.test(u))return u;const m=u.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/);return m?m[1]:""};
$("cutForm").onsubmit=async e=>{e.preventDefault();const id=ytId($("cutUrl").value);$("cutErr").textContent="";
  if(!id){$("cutErr").textContent="看不出影片編號，請貼上完整的 YouTube 網址。";return}
  cv=id;cTitle="";$("cutBox").hidden=false;$("cA").value="0:00";$("cB").value="0:00";drawCut();
  try{await api()}catch{$("cutErr").textContent="連不上 YouTube，請確認網路後再試一次。";return}
  if(cp?.loadVideoById)cp.loadVideoById(id);
  else cp=new YT.Player("cutPlayer",{width:"100%",height:"100%",videoId:id,playerVars:{playsinline:1,rel:0},events:{onStateChange:()=>{cTitle=cp.getVideoData?.().title||cTitle;drawCut()},onError:()=>$("cutErr").textContent="這支影片不開放在其他網站播放，換一支試試。"}})};
setInterval(()=>{if($("v-cutter").hidden||!cp?.getCurrentTime)return;const n=cp.getCurrentTime()||0,d=cp.getDuration?.()||0;$("cutNow").textContent=mmss(n);const u=$("cutBar").querySelector("u");if(u&&d)u.style.left=n/d*100+"%"},300);
$$("[data-j]").forEach(b=>b.onclick=()=>cp?.seekTo?.(Math.max(0,cp.getCurrentTime()+ +b.dataset.j),true));
$("setA").onclick=()=>{$("cA").value=mmss(cp?.getCurrentTime?.()||0);drawCut()};$("setB").onclick=()=>{$("cB").value=mmss(cp?.getCurrentTime?.()||0);drawCut()};
$("cA").onchange=$("cB").onchange=()=>drawCut();
$("cPose").onclick=e=>{const b=e.target.closest("button");if(b)$$("button",$("cPose")).forEach(x=>x.setAttribute("aria-pressed",x===b))};
$("cutBar").onclick=e=>{const r=$("cutBar").getBoundingClientRect(),d=cp?.getDuration?.();if(d)cp.seekTo((e.clientX-r.left)/r.width*d,true)};
function drawCut(){const d=cp?.getDuration?.()||0,s=mine.filter(t=>t.v===cv).sort((a,b)=>a.a-b.a),a=parseT($("cA").value),b=parseT($("cB").value);
  $("cutBar").innerHTML=(d?s.map(t=>`<i style="left:${t.a/d*100}%;width:${len(t)/d*100}%"></i>`).join("")+(b>a?`<i class="cur" style="left:${a/d*100}%;width:${(b-a)/d*100}%"></i>`:""):"")+"<u></u>";
  $("cutList").innerHTML=s.map(t=>`<li>${esc(t.t)}，${mmss(t.a)} 到 ${mmss(t.b)} <button data-del="${esc(t.k)}">刪除</button></li>`).join("")||"<li>還沒有段落</li>"}
$("cSave").onclick=()=>{const a=parseT($("cA").value),b=parseT($("cB").value),t=$("cName").value.trim(),m=$("cMsg");
  if(!t){m.textContent="先寫這一段的歌名。";$("cName").focus();return}if(!(b-a>=5)){m.textContent="結束時間要比開始時間晚至少 5 秒。";return}
  const d=cp?.getDuration?.();if(d&&b>d+1){m.textContent=`影片只有 ${mmss(d)}，結束時間超過了。`;return}
  const o={k:`my:${cv}@${a}-${Date.now().toString(36)}`,v:cv,a,b,t,p:$("cPose").querySelector("[aria-pressed=true]").dataset.p,c:cTitle||"自己切的段落",mine:1};
  mine.push(o);if(!LS.set("mine",mine))toast("瀏覽器不允許儲存，關掉網頁後段落會消失");reindex();add(o.k);m.textContent="";$("cName").value="";$("cA").value=mmss(b);$("cB").value=mmss(b);drawCut();drawMine()};
function drawMine(){$("mineH").hidden=!mine.length;$("mineGrid").innerHTML=mine.map(card).join("");if(cv)drawCut();markIn()}

/* ---------- 自動排歌 ---------- */
const seg=id=>{$(id).onclick=e=>{const b=e.target.closest("button");if(b)$$("button",$(id)).forEach(x=>x.classList.toggle("on",x===b))};return()=>$(id).querySelector(".on").dataset.v};
const vMin=seg("aMin"),vPose=seg("aPose"),vLang=seg("aLang");
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function autoMix(min,pose,lang){
  const goal=min*60,g=L.g,P=shuf(T.filter(t=>(!pose||t.p===pose)&&(!lang||t.r===lang)&&len(t)>=80&&len(t)<=360&&t.bpm)),used=new Set(),out=[];
  const take=(ok,sec,z,key)=>{let s=0;const c=[];for(const t of P){if(used.has(t.t)||!ok(t))continue;const l=len(t)+g;if(s+l>sec+45)continue;c.push(t);used.add(t.t);s+=l;if(s>=sec-45)break}c.sort(key).forEach(t=>out.push({k:t.k,z}));return s};
  let w=take(t=>t.bpm<=118,Math.max(170,goal*.17),"w",(a,b)=>a.bpm-b.bpm);
  const cool=[];const n0=out.length;const c=take(t=>t.bpm<=108,Math.max(170,goal*.15),"c",(a,b)=>b.bpm-a.bpm);cool.push(...out.splice(n0));
  take(t=>t.bpm>=106,goal-w-c,"m",()=>0);
  const M=out.filter(x=>x.z==="m").sort((a,b)=>tk(a).bpm-tk(b).bpm),up=[],dn=[];M.forEach((x,i)=>i%3===1?dn.unshift(x):up.push(x));
  return[...out.filter(x=>x.z==="w"),...up,...dn,...cool]}
$("aGo").onclick=()=>{const r=autoMix(+vMin(),vPose(),vLang()),old=L.i;if(r.length<3){toast("符合條件的歌太少，放寬一個條件再試");return}L.i=r;L.n=`${vMin()} 分鐘${vPose()}練習`;drawDeck();toast(`排好了，${r.length} 首`,old.length?["換回原本的",()=>{L.i=old;drawDeck()}]:null)};

/* ---------- 歌單：現成、儲存、分享、列印 ---------- */
let saved=LS.get("saved",[]);
const sumOf=o=>{const x=o.i.filter(i=>byK.has(i.k)||i.t),n=x.reduce((s,i)=>s+N(i),0);return x.reduce((s,i)=>s+(B(i)-A(i))*N(i),0)+Math.max(0,n-1)*o.g};
const load=o=>{const old=L;L=JSON.parse(JSON.stringify(o));L.i=L.i.filter(x=>byK.has(x.k)||x.t);drawDeck();if(innerWidth<=1020)$("deck").classList.add("open");toast(`已載入「${L.n}」`,old.i.length?["換回原本的",()=>{L=old;drawDeck()}]:null)};
const PRE=window.PRESETS.map(p=>({...p,g:10,i:p.i.map(([k,z])=>({k,z})).filter(x=>byK.has(x.k))}));
const pcard=(o,i,m)=>`<article class="preset"><h4>${esc(o.n)}</h4><p>${o.i.length} 首，${mmss(sumOf(o))}</p>${o.d?`<p>${esc(o.d)}</p>`:""}<p>${esc(o.i.map(x=>tk(x)?.t).filter(Boolean).join("、"))}</p><div class="tape">${o.i.filter(tk).map((x,j)=>`<i class="${zone(x,j,o.i.length)}" style="flex:${B(x)-A(x)}"></i>`).join("")}</div><div class="row"><button class="btn" data-${m}="${i}">載入</button>${m==="sv"?`<button class="btn ghost" data-sd="${i}">刪除</button>`:""}</div></article>`;
function drawSaved(){$("presets").innerHTML=PRE.map((o,i)=>pcard(o,i,"pr")).join("");$("savedList").innerHTML=saved.map((o,i)=>pcard(o,i,"sv")).join("")||"<p>還沒有存過歌單。排好練習帶後按「存起來」，就會出現在這裡。</p>"}
$("v-saved").onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;if(d.pr)load(PRE[d.pr]);if(d.sv)load(saved[d.sv]);if(d.sd){const[x]=saved.splice(+d.sd,1);LS.set("saved",saved);drawSaved();toast(`已刪除「${x.n}」`,["復原",()=>{saved.push(x);LS.set("saved",saved);drawSaved()}])}};
$("save").onclick=()=>{const o=JSON.parse(JSON.stringify(L)),j=saved.findIndex(s=>s.n===o.n);j>=0?saved[j]=o:saved.push(o);toast(LS.set("saved",saved)?`已存「${o.n}」，在「我的歌單」可以找到`:"瀏覽器不允許儲存，可以改用「分享」留下網址");drawSaved()};
const enc=()=>{const o=[L.n,L.g,L.loop?1:0,L.i.map(x=>{const t=tk(x);return[t.mine?[t.v,t.a,t.b,t.t,t.p==="坐姿"?1:0]:x.k,x.z||0,N(x),x.a??-1,x.b??-1]})];return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
function dec(h){try{const o=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0))));
  const num=v=>typeof v==="number"&&isFinite(v)&&v>=0;
  const i=o[3].slice(0,200).map(([k,z,r,a,b])=>{const x={};if(Array.isArray(k)){if(!VID.test(k[0])||!num(k[1])||!num(k[2]))return null;x.k=`my:${k[0]}@${k[1]}`;x.t={k:x.k,v:k[0],a:k[1],b:k[2],t:String(k[3]).slice(0,60),p:k[4]?"坐姿":"站姿",c:"分享的段落",mine:1}}else if(byK.has(k))x.k=k;else return null;if(ZN[z])x.z=z;if(r>1&&r<=4)x.r=r|0;if(num(a))x.a=a;if(num(b)&&b>0)x.b=b;return x}).filter(Boolean);
  return i.length?{n:String(o[0]).slice(0,30),g:num(o[1])?Math.min(60,o[1]):10,loop:!!o[2],i}:null}catch{return null}}
const link=()=>location.href.split("#")[0]+"#p="+enc();
const qr=u=>{if(u.length>1100||!window.qrcode)return"";const g=qrcode(0,"L");g.addData(u);g.make();return g.createDataURL(5,8)};
$("share").onclick=()=>{const u=link(),q=qr(u);dlg(`<h2>分享「${esc(L.n)}」</h2><p>打開這個網址就能看到同一份歌單，直接開始練習。</p><div class="qr">${q?`<img src="${q}" alt="歌單 QR code">`:"<p>歌比較多，QR code 會太密，請直接傳網址。</p>"}</div><input class="url" type="text" readonly value="${esc(u)}" id="shU" aria-label="歌單網址"><div class="row"><button class="btn" id="shC">複製網址</button><button class="btn ghost" data-close>關閉</button></div>`);
  $("shC").onclick=async()=>{try{await navigator.clipboard.writeText(u);$("shC").textContent="已複製"}catch{$("shU").select();$("shC").textContent="請按複製快速鍵"}}};
$("print").onclick=()=>{const u=link(),q=qr(u),n=L.i.length;$("printArea").innerHTML=`<h1>${esc(L.n)}</h1><p>${n} 首，共 ${mmss(total())}，每首之間休息 ${L.g} 秒</p><table><tr><th>順序</th><th>歌名</th><th>階段</th><th>姿勢</th><th>時間</th><th>老師或頻道</th></tr>${L.i.map((x,i)=>{const t=tk(x);return`<tr><td>${i+1}</td><td>${esc(t.t)}${N(x)>1?`（${N(x)} 次）`:""}</td><td>${ZN[zone(x,i,n)]}</td><td>${esc(t.p)}</td><td>${mmss((B(x)-A(x))*N(x))}</td><td>${esc(t.te||t.c)}</td></tr>`}).join("")}</table>${q?`<div class="pq"><img src="${q}" alt=""><div>掃描就能打開這份歌單</div></div>`:""}`;setTimeout(()=>print(),q?120:0)};

/* ---------- 串接播放 ---------- */
let pl,ready=false,Q=[],ci=0,armed=false,rt=null,failT=null,again=false,userPaused=false,wake=null,lastFocus;
const queue=()=>{const n=L.i.length,o=[];L.i.forEach((x,i)=>{for(let r=0;r<N(x);r++)o.push({v:tk(x).v,a:A(x),b:B(x),t:tk(x).t,by:[tk(x).s,tk(x).te||tk(x).c].filter(Boolean).join("，"),z:zone(x,i,n),rep:N(x)>1?`第 ${r+1} 次`:""})});return o};
async function openStage(){
  Q=queue();if(!Q.length)return;ci=0;again=false;$("again").setAttribute("aria-pressed",false);lastFocus=document.activeElement;
  $("stage").hidden=false;document.body.style.overflow="hidden";$("deck").classList.remove("open");$("rest").hidden=$("fail").hidden=true;$("pp").focus();
  $("tape2").innerHTML=Q.map((x,i)=>`<i class="${x.z}" data-i="${i}" style="flex:${x.b-x.a}" title="${esc(x.t)}"></i>`).join("");head();
  try{wake=await navigator.wakeLock?.request("screen")}catch{}
  try{await api()}catch{fail("連不上 YouTube，請確認網路後重新開始。",false);return}
  if($("stage").hidden)return;
  if(pl&&ready)go(0);
  else if(!pl)pl=new YT.Player("player",{width:"100%",height:"100%",videoId:Q[0].v,playerVars:{autoplay:1,playsinline:1,rel:0,start:Math.floor(Q[0].a)},events:{
    onReady:()=>{ready=true;if($("stage").hidden)return;go(ci)},
    onStateChange:e=>{if($("stage").hidden){pl.pauseVideo();return}if(e.data===1){$("pp").textContent="暫停";userPaused=false;pl.setPlaybackRate(+$("rate").value)}else if(e.data===2)$("pp").textContent="播放";else if(e.data===0&&armed)done()},
    onError:()=>{if(!$("stage").hidden)fail(`〈${Q[ci].t}〉目前無法播放，5 秒後跳到下一首。`,true)}}});
}
function head(){const x=Q[ci];$("stIdx").textContent=`${ci+1}／${Q.length}`;$("stName").textContent=x.t+(x.rep?`　${x.rep}`:"");$("stBy").textContent=x.by;$("tEnd").textContent=mmss(x.b-x.a);$("tNow").textContent="0:00";$("seek").value=0;
  $$("i",$("tape2")).forEach((e,i)=>{e.classList.toggle("cur",i===ci);e.classList.toggle("done",i<ci)});$("prev").disabled=ci===0;$("next").textContent=ci<Q.length-1?"下一首":"完成"}
function go(i){clearInterval(rt);clearTimeout(failT);rt=null;$("rest").hidden=$("fail").hidden=true;ci=i;armed=false;head();const x=Q[i];if(!ready)return;
  const same=pl.getVideoData?.().video_id===x.v&&pl.getPlayerState()>0;
  if(same){if(Math.abs(pl.getCurrentTime()-x.a)>1.5)pl.seekTo(x.a,true);pl.playVideo()}else pl.loadVideoById({videoId:x.v,startSeconds:x.a})}
function done(){armed=false;if(again){go(ci);return}if(ci<Q.length-1)rest(ci+1);else if(L.loop)rest(0);else finish()}
function rest(i){if(!L.g){go(i);return}pl.pauseVideo();let s=L.g;const x=Q[i];$("restHd").textContent="休息一下，喝口水";$("cd").textContent=s;$("nxName").textContent=x.t;$("nxBy").textContent=x.by;$$(".nx,#nxName,#nxBy,#cd").forEach(e=>e.hidden=false);$("skipRest").textContent="馬上開始";$("skipRest").onclick=()=>go(i);$("rest").hidden=false;
  clearInterval(rt);rt=setInterval(()=>{if(userPaused)return;s--;$("cd").textContent=s;if(s<=0)go(i)},1000)}
function finish(){pl.pauseVideo();$("restHd").textContent=`完成了，一共跳了 ${Q.length} 首`;$$(".nx,#nxName,#nxBy,#cd").forEach(e=>e.hidden=true);$("skipRest").textContent="再跳一次";$("skipRest").onclick=()=>go(0);$("rest").hidden=false}
function fail(m,skip){const el=$("fail");el.innerHTML=`<p>${esc(m)}</p>`;el.hidden=false;clearTimeout(failT);if(skip&&ci<Q.length-1)failT=setTimeout(()=>go(ci+1),5000)}
setInterval(()=>{if($("stage").hidden||!ready||rt||!Q[ci])return;const x=Q[ci],n=pl.getCurrentTime?.()||0;
  if(!armed){if(pl.getPlayerState()===1&&n>=x.a-2.5&&n<x.b-.5&&pl.getVideoData().video_id===x.v)armed=true;else return}
  const d=x.b-x.a,c=Math.min(d,Math.max(0,n-x.a));if(document.activeElement!==$("seek")||!seeking){$("seek").value=c/d*1000;$("tNow").textContent=mmss(c)}
  if(n>=x.b-.12&&pl.getPlayerState()===1)done()},200);
let seeking=false;$("seek").oninput=e=>{seeking=true;const x=Q[ci];$("tNow").textContent=mmss(e.target.value/1000*(x.b-x.a))};$("seek").onchange=e=>{seeking=false;const x=Q[ci];if(ready)pl.seekTo(x.a+e.target.value/1000*(x.b-x.a-1),true)};
const playPause=()=>{if(!ready)return;if(rt){userPaused=!userPaused;$("pp").textContent=userPaused?"播放":"暫停";return}pl.getPlayerState()===1?pl.pauseVideo():pl.playVideo()};
$("pp").onclick=playPause;$("prev").onclick=()=>ci>0&&go(ci-1);$("next").onclick=()=>ci<Q.length-1?go(ci+1):(clearInterval(rt),rt=null,ready&&finish());
$("again").onclick=()=>{again=!again;$("again").setAttribute("aria-pressed",again)};$("rate").onchange=()=>ready&&pl.setPlaybackRate(+$("rate").value);
$("tape2").onclick=e=>{const i=e.target.dataset?.i;if(i!==undefined)go(+i)};
function closeStage(){clearInterval(rt);clearTimeout(failT);rt=null;armed=false;userPaused=false;$("stage").hidden=true;document.body.style.overflow="";if(ready)pl.pauseVideo();if(document.fullscreenElement)document.exitFullscreen();wake?.release?.();wake=null;lastFocus?.focus?.()}
$("stClose").onclick=closeStage;$("stFull").onclick=()=>document.fullscreenElement?document.exitFullscreen():$("stage").requestFullscreen?.();
document.addEventListener("fullscreenchange",()=>$("stFull").textContent=document.fullscreenElement?"離開全螢幕":"全螢幕");
$("playAll").onclick=openStage;
document.addEventListener("keydown",e=>{if($("stage").hidden||/INPUT|SELECT/.test(e.target.tagName))return;if(e.key===" "&&e.target.tagName!=="BUTTON"){e.preventDefault();playPause()}else if(e.key==="ArrowRight")$("next").click();else if(e.key==="ArrowLeft")$("prev").click();else if(e.key==="Escape"&&!document.fullscreenElement)closeStage()});

/* ---------- 分頁與說明 ---------- */
$$(".tabs button").forEach(b=>b.onclick=()=>{$$(".tabs button").forEach(x=>x.setAttribute("aria-selected",x===b));$$(".view").forEach(v=>v.hidden=v.id!=="v-"+b.dataset.view);if(b.dataset.view!=="cutter")cp?.pauseVideo?.();if(b.dataset.view==="longs"&&!$("longList").innerHTML)drawLongs();if(b.dataset.view==="cutter")drawMine();if(b.dataset.view==="saved")drawSaved();scrollTo(0,0)});
$("helpBtn").onclick=()=>dlg(`<h2>怎麼用</h2><ol><li>在「選歌曲」用姿勢、語言、速度、年代挑歌，按「加入」。</li><li>「長影片分段」把 20 到 40 分鐘的影片依歌曲切開，只拿想要的那幾首。</li><li>右邊的練習帶可以拖拉換順序、標暖身或緩和、設定播幾次、調整起訖時間。</li><li>按「開始練習」，會一首接一首播放，中間留休息時間。鍵盤空白鍵暫停，左右鍵換歌。</li><li>資料庫沒有的影片，到「自己切段」貼網址，自己標歌曲段落。</li><li>排好後按「存起來」留在這台裝置，按「分享」可以傳給其他老師。</li></ol><p>影片前面可能會有 YouTube 廣告，上課前先播一次比較順。</p><div class="row"><button class="btn" data-close>知道了</button></div>`);

if(location.hash.startsWith("#p=")){const o=dec(location.hash.slice(3));history.replaceState(null,"",location.pathname+location.search);if(o){L=o;setTimeout(()=>toast(`已打開分享的歌單「${o.n}」`),300)}else setTimeout(()=>toast("這個歌單網址不完整，請對方重新分享一次"),300)}
drawSongs();drawDeck();
})();
