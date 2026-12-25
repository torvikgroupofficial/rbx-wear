"use strict";
// Where the store's own files are, seen from this folder
const ROOT = "../";
const TYPES = [["tee","T-shirt","T-shirts"],["sweat","Sweatshirt","Sweatshirts"],["jacket","Jacket","Jackets"]];
const SIZES = ["S","M","L","XL","XXL"], USUAL = ["M","L","XL"];
const COLOURS = [["Black","#141414"],["White","#ffffff"],["Grey","#8d9196"],["Navy","#1b2340"],["Blue","#2d62b3"],["Green","#1f6b41"],["Olive","#7f755a"],["Maroon","#561a28"],["Red","#c22f33"],["Brown","#4e342b"],["Beige","#d8c7a5"],["Mustard","#cf9b2c"],["Pink","#e3a1b1"]];
const MAX_PICS = 8, MAX_SIDE = 1280;

/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id), $$ = (s,r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const rs = n => "Rs. "+Number(n).toLocaleString("en-US");
const file = p => p.includes(".")?p:p+".webp";
const plural = (n,w) => `${n} ${w}${n===1?"":"s"}`;
const wait = ms => new Promise(r=>setTimeout(r,ms));
const same = (a,b) => a.toLowerCase()===b.toLowerCase();
function ask(text,yes,no="Go back"){
  $("askt").textContent=text;$("askyes").textContent=yes;$("askno").textContent=no;const d=$("ask");d.returnValue="";d.showModal();
  return new Promise(done=>{$("askyes").onclick=()=>d.close("yes");$("askno").onclick=()=>d.close("no");d.onclose=()=>done(d.returnValue==="yes");});
}

/* ---------- What this device remembers: the connection, and changes that are not live yet ---------- */
let conn=null,demo=false;
try{conn=JSON.parse(localStorage.getItem("rbx-admin"));}catch{}
const dbOpen=new Promise((ok,no)=>{const r=indexedDB.open("rbx-admin",1);r.onupgradeneeded=()=>r.result.createObjectStore("kv");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
dbOpen.catch(()=>{});
async function kv(mode,run){const db=await dbOpen;return new Promise((ok,no)=>{const t=db.transaction("kv",mode),q=run(t.objectStore("kv"));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error);});}
const remember=(k,v)=>kv("readwrite",s=>s.put(v,k)),recall=k=>kv("readonly",s=>s.get(k));

let store={items:[]};     // as it is on GitHub
let queue=[];             // [{id, item} or {id, gone:true}], with files:{name:Blob} for new pictures
// Returns false when the device refuses to keep the change
async function saveQueue(){if(demo)return true;try{await remember("queue",queue);return true;}catch{return false;}}
function apply(items,q){
  const out=[...items];
  for(const c of q){const i=out.findIndex(x=>x.id===c.id);if(c.gone){if(i>=0)out.splice(i,1);}else if(i>=0)out[i]={...c.item,no:out[i].no};else out.unshift(c.item);}
  return out;
}
const current=()=>apply(store.items,queue);

/* ---------- GitHub ---------- */
class Trouble extends Error{constructor(m,status){super(m);this.status=status;}}
async function api(path,{method="GET",body,raw,c=conn}={}){
  let r;
  try{r=await fetch(`https://api.github.com/repos/${c.repo}${path}`,{method,cache:"no-store",headers:{Authorization:`Bearer ${c.token}`,Accept:raw?"application/vnd.github.raw+json":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},...(body&&{body:JSON.stringify(body)})});}
  catch{throw new Trouble("No connection to GitHub. Check the internet and try again.",0);}
  if(r.ok)return raw==="blob"?r.blob():raw?r.text():r.json();
  let why="";try{why=(await r.json()).message||"";}catch{}
  throw new Trouble(r.status===401?"GitHub does not accept this key. It may have run out. Make a new one and add it in Settings."
    :r.status===404?"GitHub cannot find this repository with this key. Check the name, and that the key was made for this repository."
    :r.status===403&&/rate limit/i.test(why)?"GitHub is asking for a pause. Wait a few minutes and try again."
    :r.status===403?"This key may only read. Make a new key with Contents set to Read and write."
    :`GitHub answered: ${why||r.status}`,r.status);
}
const path=p=>p.split("/").map(encodeURIComponent).join("/");
const branchRef=c=>`heads/${path(c.branch)}`;
function parse(text){const a=text.indexOf("{"),b=text.lastIndexOf("}");const d=JSON.parse(text.slice(a,b+1));if(!Array.isArray(d.items))throw Error("no items");return d;}
const print=d=>"// The products in the store. The admin panel (admin folder) writes this file.\nwindow.RBX_DATA = "+JSON.stringify(d,null,1)+";\n/* Designed and built by Torvik Group, Karachi. https://torvikgroupofficial.github.io | (c) 2026 Torvik Group. All rights reserved. */\n";
async function connect(repo,token){
  const c={repo,token};
  const info=await api("",{c});c.branch=info.default_branch;c.repo=info.full_name;
  let tree;try{tree=await api(`/git/trees/${path(c.branch)}?recursive=1`,{c});}catch(e){if(e.status===409||e.status===404)throw new Trouble("This repository is empty. Upload the website files to it first.",0);throw e;}
  const names=new Set(tree.tree.map(t=>t.path)),at=[...names].filter(p=>/(^|\/)products\.js$/.test(p)&&names.has(p.replace(/products\.js$/,"main.js"))).sort((a,b)=>a.length-b.length)[0];
  if(!at)throw new Trouble("The store files are not in this repository. Upload the new website files, with products.js among them, and try again.",0);
  c.base=at.replace(/products\.js$/,"");
  await api("/git/blobs",{method:"POST",body:{content:"check",encoding:"utf-8"},c});   // finds out now, not later, whether the key may write
  return c;
}
async function load(){
  if(demo)return;
  store=parse(await api(`/contents/${path(conn.base+"products.js")}?ref=${encodeURIComponent(conn.branch)}`,{raw:true}));
  remember("last",store).catch(()=>{});
}
const base64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(",")[1]);r.onerror=()=>no(r.error);r.readAsDataURL(b);});
// All waiting changes go up as one commit, so the store is rebuilt once
async function publish(sent,say){
  const uploaded={};
  for(let tries=0;;tries++){
    const head=(await api(`/git/ref/${branchRef(conn)}`)).object.sha;
    const root=(await api(`/git/commits/${head}`)).tree.sha;
    const tree=await api(`/git/trees/${root}?recursive=1`),there=new Set(tree.tree.map(t=>t.path));
    const old=parse(await api(`/contents/${path(conn.base+"products.js")}?ref=${head}`,{raw:true}));
    const items=apply(old.items,sent).map(x=>({...x}));
    let next=Math.max(old.next||1,...items.map(x=>(x.no||0)+1));
    for(const x of [...items].reverse())if(!x.no)x.no=next++;
    const data={stamp:Date.now().toString(36)+Math.random().toString(36).slice(2,6),next,items};
    const use=new Set(items.flatMap(x=>x.pics)),entries=[];
    const news=sent.flatMap(c=>Object.entries(c.files||{})).filter(([n])=>use.has(n));
    for(const[i,[n,blob]]of news.entries()){
      say(`Sending picture ${i+1} of ${news.length}`);
      uploaded[n]??=(await api("/git/blobs",{method:"POST",body:{content:await base64(blob),encoding:"base64"}})).sha;
      entries.push({path:`${conn.base}img/${file(n)}`,mode:"100644",type:"blob",sha:uploaded[n]});
    }
    // Pictures that this panel added (they start with p-) and that nothing uses any more
    for(const n of new Set(old.items.flatMap(x=>x.pics)))if(n.startsWith("p-")&&!use.has(n)&&there.has(`${conn.base}img/${file(n)}`))entries.push({path:`${conn.base}img/${file(n)}`,mode:"100644",type:"blob",sha:null});
    entries.push({path:conn.base+"products.js",mode:"100644",type:"blob",content:print(data)});
    say("Saving");
    const t=await api("/git/trees",{method:"POST",body:{base_tree:root,tree:entries}});
    const words=sent.length===1?`${sent[0].gone?"Remove":"Update"} ${sent[0].gone?sent[0].name:sent[0].item.n}`:`Update ${sent.length} products`;
    const commit=await api("/git/commits",{method:"POST",body:{message:words,tree:t.sha,parents:[head]}});
    try{await api(`/git/refs/${branchRef(conn)}`,{method:"PATCH",body:{sha:commit.sha,force:false}});return data;}
    catch(e){if(![409,422].includes(e.status)||tries>=3)throw e;}   // someone else saved in between: start from their version
  }
}

/* ---------- The bar at the bottom: what is waiting, and what became of it ---------- */
let busy=false,news="",watchId=0;
function drawBar(){
  const v=view,n=queue.length,show=v==="list"&&(busy||n>0||news);
  $("bar").hidden=!show;$("fab").hidden=v!=="list";$("fab").classList.toggle("up",!!show);
  if(!busy)$("bartext").textContent=news||`${plural(n,"change")} waiting`;
  $("bargo").hidden=busy||!n;$("bargo").textContent=n?"Put live":"";
}
function tell(m){news=m;drawBar();}
async function goLive(){
  if(busy||!queue.length)return;
  if(demo){store={...store,items:current()};queue=[];tell("In the real panel this would now go to your store.");drawList();return;}
  busy=true;news="";const id=++watchId,sent=[...queue],say=m=>{$("bartext").textContent=m;};
  drawBar();say("Sending");
  try{
    const data=await publish(sent,say);
    for(const c of sent)for(const[n,b]of Object.entries(c.files||{}))keepPic(n,b);
    store=data;queue=queue.filter(c=>!sent.includes(c));await saveQueue();
    busy=false;tell(queue.length?"":"Saved. The store is updating, usually a minute or two.");drawList();
    watch(data.stamp,id);
  }catch(e){busy=false;tell(e instanceof Trouble?e.message:"That did not work. Your changes are still here, try again.");console.error(e);drawList();}
}
// Asks the store itself whether the new list has arrived
async function watch(stamp,id){
  for(let i=0;i<50;i++){
    await wait(6000);if(id!==watchId)return;
    try{const r=await fetch(`${ROOT}products.js?t=${Date.now()}`,{cache:"no-store"});if(r.ok&&parse(await r.text()).stamp===stamp){tell("Live. Customers can see it now.");await wait(6000);if(id===watchId&&news.startsWith("Live"))tell("");return;}}catch{}
  }
  if(id===watchId)tell("Saved on GitHub, but the store has not changed after 5 minutes. Open the repository on GitHub and look under Actions.");
}
$("bargo").onclick=goLive;

/* ---------- Pictures ---------- */
const urls=new Map();
function keepPic(n,blob){if(!urls.has(n))urls.set(n,URL.createObjectURL(blob));return urls.get(n);}
function picUrl(n){
  if(urls.has(n))return urls.get(n);
  for(const c of queue)if(c.files?.[n])return keepPic(n,c.files[n]);
  return `${ROOT}img/${file(n)}`;
}
// A picture that is on GitHub but not yet on the store comes from GitHub
document.addEventListener("error",async e=>{
  const m=e.target;if(m.nodeName!=="IMG"||!m.dataset.p||m.dataset.tried||demo||!conn)return;m.dataset.tried=1;const n=m.dataset.p;
  try{m.src=keepPic(n,await api(`/contents/${path(`${conn.base}img/${file(n)}`)}?ref=${encodeURIComponent(conn.branch)}`,{raw:"blob"}));}catch{}
},true);
const img=(n,alt="")=>`<img src="${esc(picUrl(n))}" data-p="${esc(n)}" alt="${esc(alt)}">`;
async function shrink(f){
  const u=URL.createObjectURL(f);
  try{
    const m=new Image();m.src=u;await m.decode();
    const z=Math.min(1,MAX_SIDE/Math.max(m.naturalWidth,m.naturalHeight)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(m.naturalWidth*z));c.height=Math.max(1,Math.round(m.naturalHeight*z));
    const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.imageSmoothingQuality="high";x.drawImage(m,0,0,c.width,c.height);
    const make=(t,q)=>new Promise(r=>c.toBlob(r,t,q));
    let b=await make("image/webp",.84);if(b?.type!=="image/webp")b=await make("image/jpeg",.84);   // Safari cannot write WebP
    if(!b)throw Error("no picture");
    return{name:`p-${Date.now().toString(36)}${Math.random().toString(36).slice(2,7)}.${b.type==="image/webp"?"webp":"jpg"}`,blob:b};
  }finally{URL.revokeObjectURL(u);}
}

/* ---------- Pages ---------- */
let view="",hash="",draft=null,clean="",stay=false;
const dirty=()=>draft&&JSON.stringify(draft.x)!==clean;
async function route(){
  if(stay){stay=false;return;}
  const h=location.hash.slice(1);
  if(view==="edit"&&h!==hash&&dirty()){
    const to=location.hash;stay=true;location.hash=hash;
    if(!await ask("Leave without saving?","Leave","Keep editing"))return;
    clean=JSON.stringify(draft.x);location.hash=to||"#list";return;
  }
  hash=h;
  let v=!conn&&!demo||h==="connect"?"connect":h==="new"||h.startsWith("edit/")?"edit":h==="settings"?"settings":"list";
  if(v==="edit"){const x=h==="new"?null:current().find(x=>x.id===h.slice(5));if(h!=="new"&&!x){location.replace("#list");return;}openEdit(x);}
  view=v;for(const k of["connect","list","edit","settings"])$("v-"+k).hidden=k!==v;
  if(v==="list")drawList();if(v==="settings")$("setrepo").textContent=demo?"You are looking around. Nothing here changes the store.":`Connected to ${conn.repo}`;
  if(v==="connect"&&conn)$("connectform").repo.value=conn.repo;
  drawBar();scrollTo(0,0);if(route.on)$("v-"+v).querySelector("h1").focus({preventScroll:true});route.on=true;
}
addEventListener("hashchange",route);
addEventListener("beforeunload",e=>{if(busy||view==="edit"&&dirty())e.preventDefault();});

/* ---------- Connect ---------- */
$("connectform").onsubmit=async e=>{
  e.preventDefault();const f=e.target,b=$("connectgo"),bad=$("connectbad");bad.textContent="";
  const repo=f.repo.value.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i,"").replace(/(\.git)?\/*$/,""),token=f.token.value.trim();
  if(!/^[\w.-]+\/[\w.-]+$/.test(repo)){bad.textContent="Write the repository as name/repository, or paste its GitHub address.";f.repo.focus();return;}
  if(!/^[\w-]{20,}$/.test(token)){bad.textContent="Paste the whole key from GitHub.";f.token.focus();return;}
  b.disabled=true;b.textContent="Checking";
  try{conn=await connect(repo,token);demo=false;localStorage.setItem("rbx-admin",JSON.stringify(conn));f.reset();navigator.storage?.persist?.().catch(()=>{});await load();queue=await recall("queue").catch(()=>null)||[];location.hash="#list";if(view==="connect"&&location.hash===("#"+hash))route();}
  catch(err){bad.textContent=err instanceof Trouble?err.message:"That did not work. Try again.";if(!(err instanceof Trouble))console.error(err);}
  b.disabled=false;b.textContent="Connect";
};
$("demo").onclick=async()=>{
  try{store=parse(await(await fetch(`${ROOT}products.js`)).text());demo=true;queue=[];if(location.hash==="#list")route();else location.hash="#list";}
  catch{$("connectbad").textContent="The product list could not be opened here.";}
};
$("rekey").onclick=()=>{location.hash="#connect";};
$("logout").onclick=async()=>{
  if(!await ask(queue.length?`${plural(queue.length,"change")} not live yet will be lost. Log out?`:"Log out on this device?","Log out"))return;
  localStorage.removeItem("rbx-admin");queue=[];store={items:[]};await Promise.all([remember("queue",[]),remember("last",null)]).catch(()=>{});conn=null;demo=false;news="";watchId++;location.hash="#connect";
};

/* ---------- Products ---------- */
let tab="all";
function drawList(){
  const L=current(),gone=queue.filter(c=>c.gone).map(c=>store.items.find(x=>x.id===c.id)).filter(Boolean),all=[...L,...gone];
  $("tabs").innerHTML=[["all","","All"],...TYPES].map(([t,,n])=>`<button type="button" data-t="${t}" aria-pressed="${t===tab}">${n} ${t==="all"?L.length:L.filter(x=>x.t===t).length}</button>`).join("");
  const S=all.filter(x=>tab==="all"||x.t===tab);
  $("items").innerHTML=S.map(x=>{const q=queue.find(c=>c.id===x.id),g=q?.gone;return`<a class="it${g?" gone":""}" href="${g?"#list":`#edit/${esc(x.id)}`}"${g?` data-undo="${esc(x.id)}"`:""}><span class="ph">${x.pics[0]?img(x.pics[0]):""}</span><span><b>${esc(x.n)}</b><span class="pr">${rs(x.p)}</span><br><span class="de">${esc(TYPES.find(t=>t[0]===x.t)?.[1]||"")}, ${esc((x.sizes||USUAL).join(" "))}${x.colours?.length?`, ${plural(x.colours.length,"colour")}`:""}</span>${g?`<br><span class="st">Will be deleted. Tap to keep it</span>`:q?`<br><span class="st">Not live yet</span>`:x.on===false?`<br><span class="st off">Hidden from the store</span>`:""}</span></a>`;}).join("");
  $("empty").hidden=S.length>0;$("emptytext").textContent=tab==="all"?"No products yet. Add the first one.":`No ${TYPES.find(t=>t[0]===tab)[2].toLowerCase()} yet.`;
}
$("tabs").onclick=e=>{const b=e.target.closest("button");if(b){tab=b.dataset.t;drawList();$$("#tabs button").find(x=>x.dataset.t===tab).focus();}};
$("items").onclick=async e=>{const a=e.target.closest("[data-undo]");if(!a)return;e.preventDefault();if(busy)return;queue=queue.filter(c=>c.id!==a.dataset.undo);await saveQueue();drawList();drawBar();};

/* ---------- One product ---------- */
function openEdit(x){
  const id=x?.id;
  draft={id,files:{...(queue.find(c=>c.id===id)?.files)},x:x?{sizes:[...USUAL],colours:[],show:{},d:"",...structuredClone(x)}:{t:tab==="all"?"":tab,n:"",p:0,pics:[],sizes:[...USUAL],colours:[],show:{},d:""}};
  clean=JSON.stringify(draft.x);
  $("edittitle").textContent=x?"Edit product":"New product";$("del").hidden=!x;
  $("price").value=draft.x.p?Number(draft.x.p).toLocaleString("en-US"):"";$("name").value=draft.x.n;$("about").value=draft.x.d||"";$("on").checked=draft.x.on!==false;$("ownsize").value=$("owncolour").value="";
  $$("#edit .bad").forEach(b=>b.textContent="");drawPics();drawChoices();
}
const say=(f,m)=>{const s=document.querySelector(`#edit [data-f=${f}]`);s.querySelector(".bad").textContent=m;return s;};
function drawPics(){
  const P=draft.x.pics;
  $("pics").innerHTML=P.map((n,i)=>`<div class="pc">${img(n,`Picture ${i+1}`)}<button type="button" class="rm" data-rm="${i}" aria-label="Remove picture ${i+1}"><svg><use href="#x"/></svg></button>${i?`<button type="button" class="mk" data-first="${i}">Make first</button>`:""}</div>`).join("")+(P.length<MAX_PICS?`<button type="button" class="pc addpic" id="pick"><svg><use href="#plus"/></svg>Add pictures</button>`:"");
}
function drawChoices(){
  const x=draft.x,own=(L,M)=>[...L,...M.filter(m=>!L.includes(m))];
  $("sizes").innerHTML=own(SIZES,x.sizes).map(s=>`<button type="button" data-v="${esc(s)}" aria-pressed="${x.sizes.includes(s)}">${esc(s)}</button>`).join("");
  $("colours").innerHTML=own(COLOURS.map(c=>c[0]),x.colours).map(c=>{const h=COLOURS.find(k=>k[0]===c)?.[1];return`<button type="button" data-v="${esc(c)}" aria-pressed="${x.colours.includes(c)}">${h?`<i style="--c:${h}"></i>`:""}${esc(c)}</button>`;}).join("");
  $("types").innerHTML=TYPES.map(([t,n])=>`<button type="button" data-v="${t}" aria-pressed="${x.t===t}">${n}</button>`).join("");
  const ty=TYPES.find(t=>t[0]===x.t);$("typenote").textContent=ty?`It goes to ${ty[2]} in the store.`:"";
  const m=x.colours.length>1&&x.pics.length>1;$("match").hidden=!m;
  if(m)$("matchrows").innerHTML=x.colours.map(c=>{const on=x.pics.includes(x.show?.[c])?x.show[c]:x.pics[0];return`<div class="mr"><span>${esc(c)}</span><div>${x.pics.map((p,i)=>`<button type="button" data-c="${esc(c)}" data-pic="${esc(p)}" aria-pressed="${p===on}" aria-label="${esc(c)}: picture ${i+1}">${img(p)}</button>`).join("")}</div></div>`;}).join("");
}
$("pics").onclick=e=>{
  const b=e.target.closest("button");if(!b)return;const P=draft.x.pics;
  if(b.id==="pick"){$("files").click();return;}
  if(b.dataset.rm){const[n]=P.splice(+b.dataset.rm,1);delete draft.files[n];}else P.unshift(...P.splice(+b.dataset.first,1));
  drawPics();drawChoices();$("pick")?.focus();
};
$("files").onchange=async e=>{
  const L=[...e.target.files],d=draft;e.target.value="";if(!L.length)return;say("pics","");
  const room=MAX_PICS-d.x.pics.length,bad=[];$("pick").disabled=true;$("pick").lastChild.textContent="Getting ready";
  for(const f of L.slice(0,room))try{const p=await shrink(f);d.files[p.name]=p.blob;keepPic(p.name,p.blob);d.x.pics.push(p.name);}catch{bad.push(f.name);}
  if(d!==draft)return;drawPics();drawChoices();
  if(bad.length)say("pics",`This device could not open ${bad.join(", ")}. Try a JPG or PNG picture.`);else if(L.length>room)say("pics",`A product can have ${MAX_PICS} pictures. The rest were left out.`);
};
$("price").oninput=e=>{const n=+e.target.value.replace(/\D/g,"").slice(0,7);draft.x.p=n;e.target.value=n?n.toLocaleString("en-US"):"";say("p","");};
$("name").oninput=e=>{draft.x.n=e.target.value;say("n","");};$("about").oninput=e=>{draft.x.d=e.target.value;};
$("on").onchange=e=>{if(e.target.checked)delete draft.x.on;else draft.x.on=false;};
function choose(box,run){$(box).onclick=e=>{const b=e.target.closest("button");if(!b)return;run(b.dataset.v);drawChoices();$$(`#${box} button`).find(x=>x.dataset.v===b.dataset.v)?.focus();};}
const flip=(L,v)=>{const i=L.indexOf(v);if(i<0)L.push(v);else L.splice(i,1);};
const inOrder=L=>{const at=s=>SIZES.includes(s)?SIZES.indexOf(s):99;L.sort((a,b)=>at(a)-at(b));};
choose("sizes",v=>{flip(draft.x.sizes,v);inOrder(draft.x.sizes);say("sizes","");});
choose("colours",v=>flip(draft.x.colours,v));
choose("types",v=>{draft.x.t=v;say("t","");});
$("matchrows").onclick=e=>{const b=e.target.closest("button");if(!b)return;const{c,pic:p}=b.dataset;(draft.x.show??={})[c]=p;drawChoices();$$("#matchrows button").find(k=>k.dataset.c===c&&k.dataset.pic===p).focus();};
function addOwn(input,key,known){
  const v=$(input).value.trim().replace(/\s+/g," ");if(!v)return;const L=draft.x[key],k=[...known,...L].find(s=>same(s,v))||v;
  if(!L.includes(k))L.push(k);if(key==="sizes"){inOrder(L);say("sizes","");}$(input).value="";drawChoices();
}
const ownSize=()=>addOwn("ownsize","sizes",SIZES),ownColour=()=>addOwn("owncolour","colours",COLOURS.map(c=>c[0]));
$("addsize").onclick=()=>{ownSize();$("ownsize").focus();};$("addcolour").onclick=()=>{ownColour();$("owncolour").focus();};
for(const[i,f]of[["ownsize",ownSize],["owncolour",ownColour],["price",()=>$("name").focus()],["name",()=>$("name").blur()]])$(i).onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();f();}};

let saving=false;
async function keepChange(change){
  const was=queue;queue=[...queue.filter(c=>c.id!==change.id),change];
  if(await saveQueue())return true;
  queue=was;await ask("This device has no room to keep the change. Free some space, or put waiting changes live first.","OK","Back");return false;
}
$("edit").onsubmit=async e=>{
  e.preventDefault();if(saving)return;
  const live=e.submitter?.value==="live";ownSize();ownColour();
  const x=draft.x;x.n=x.n.trim();x.d=(x.d||"").trim();
  const wrong=[!x.pics.length&&say("pics","Add at least one picture."),!x.p&&say("p","Write the price."),!x.n&&say("n","Write the name."),!x.sizes.length&&say("sizes","Choose at least one size."),!x.t&&say("t","Choose T-shirt, Sweatshirt or Jacket.")].filter(Boolean);
  if(wrong.length){wrong[0].scrollIntoView({block:"center"});wrong[0].querySelector("input:not([type=file]),button")?.focus({preventScroll:true});return;}
  if(busy){await ask("The last change is still being sent. Try again in a moment.","OK","Back");return;}
  saving=true;
  const id=draft.id||(x.n.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,30)||"item")+"-"+Math.random().toString(36).slice(2,6);
  const item={...x,id};for(const c of Object.keys(item.show||{}))if(!x.colours.includes(c)||!x.pics.includes(item.show[c]))delete item.show[c];
  if(!Object.keys(item.show||{}).length)delete item.show;
  const files=Object.fromEntries(Object.entries(draft.files).filter(([n])=>x.pics.includes(n)));
  const ok=JSON.stringify(x)===clean&&draft.id||await keepChange({id,item,files});
  saving=false;if(!ok)return;
  clean=JSON.stringify(x);news="";watchId++;if(tab!=="all"&&tab!==item.t)tab="all";location.hash="#list";if(live)goLive();
};
$("del").onclick=async()=>{
  const id=draft.id,x=store.items.find(k=>k.id===id);
  if(busy||!await ask(`Delete ${draft.x.n||"this product"}?`,"Delete"))return;
  if(x){if(!await keepChange({id,gone:true,name:x.n}))return;}else{queue=queue.filter(c=>c.id!==id);await saveQueue();}
  clean=JSON.stringify(draft.x);news="";location.hash="#list";
};

/* ---------- Install as an app ---------- */
let prompt=null;
addEventListener("beforeinstallprompt",e=>{e.preventDefault();prompt=e;$("install").hidden=false;$("howinstall").textContent="It opens like any other app.";});
$("install").onclick=async()=>{prompt.prompt();await prompt.userChoice;prompt=null;$("install").hidden=true;};
addEventListener("appinstalled",()=>{$("install").hidden=true;$("howinstall").textContent="It is on this device.";});
if("serviceWorker"in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register("sw.js").catch(()=>{});

/* ---------- Start ---------- */
(async()=>{
  if(!conn){route();return;}
  try{queue=await recall("queue")||[];store=await recall("last")||store;}catch{}
  route();
  try{await load();$("listnote").hidden=true;}
  catch(e){$("listnote").hidden=false;$("listnote").textContent=e instanceof Trouble?e.message:"The product list could not be read. Check products.js on GitHub.";}
  if(view==="list")drawList();
})();
/* Designed and built by Torvik Group, Karachi. https://torvikgroupofficial.github.io | (c) 2026 Torvik Group. All rights reserved. */
