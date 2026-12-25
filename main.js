"use strict";
/* ---------- Settings ---------- */
const WHATSAPP = "923102414955";          // digits only, with country code
// Paste the web address of the order system here (see order-system/SETUP.md). While it is empty, orders go through WhatsApp.
const ORDER_URL = "";
// The live address of this website, for example "https://rbxwear.com/". Used for the picture links in WhatsApp messages.
const SITE = "";
const OFFERS = [{pieces:6, off:.20}, {pieces:3, off:.10}];   // biggest first
const SIZES = ["M","L","XL"];
// The running line at the top of the page
const TELL = ["10% OFF on 3 pieces","20% OFF on 6 pieces"];
// The products live in products.js. Add and change them in the admin panel.
const ITEMS = window.RBX_DATA.items.filter(x=>x.on!==false).map(x=>({...x,sizes:x.sizes?.length?x.sizes:SIZES,colours:x.colours?.length?x.colours:null}));
const TYPES = [["all","All"],["tee","T-shirts"],["sweat","Sweatshirts"],["jacket","Jackets"]];
const TILES = [["tee","T-shirts","nd-red","#07301c","#ffffff"],["sweat","Sweatshirts","time","#d9ab55","#07301c"],["jacket","Jackets","jacket","#07301c","#ffffff"]];
const SLIDES = [["jacket","jacket-colours","Jackets"],["sweat","time-colours","Sweatshirts"],["tee","nd-green","T-shirts"]];
const FRAMES = 30;

/* ---------- Helpers ---------- */
const $ = id => document.getElementById(id), $$ = (s,r=document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v,a=0,b=1) => Math.min(b,Math.max(a,v)), mix = (a,b,t) => a+(b-a)*t, smooth = t => t*t*(3-2*t);
const rs = n => "Rs. "+Math.round(n).toLocaleString("en-PK");
const esc = s => String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const pic = id => id.includes(".")?`img/${id}`:`img/${id}.webp`;
const firstOf = t => ITEMS.find(x=>x.t===t), used = p => ITEMS.some(x=>x.pics.includes(p));
// The home page keeps its chosen pictures for as long as the product is in the store
const homePic = (p,t) => used(p)?p:firstOf(t).pics[0];
const picFor = (x,c) => c&&x.show?.[c]&&x.pics.includes(x.show[c])?x.show[c]:x.pics[0];
const wa = text => `https://wa.me/${WHATSAPP}${text?"?text="+encodeURIComponent(text):""}`;
let toastT; const toast = m => {$("toast").textContent=m;$("toast").classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>$("toast").classList.remove("on"),2200);};
$("footwa").href=$("float").href=wa("Assalam o Alaikum RBX Wear, I have a question.");

/* ---------- Message bar ---------- */
$("tell").innerHTML=Array(2).fill(`<div>${Array(6).fill(TELL.map(t=>`<span>${t}</span>`).join("")).join("")}</div>`).join("");

/* ---------- Banner slides ---------- */
$("slides").innerHTML=SLIDES.filter(s=>firstOf(s[0])).map(([t,p,n],i)=>`<a href="#shop" data-tab="${t}" class="${i?"":"on"}"${i?" inert":""}><img src="${pic(homePic(p,t))}" alt="${n}"${i?"":" fetchpriority=\"high\""}><span>${n}, ${rs(firstOf(t).p)}</span></a>`).join("")+`<div class="ctl"><button type="button" aria-label="Previous picture"><svg><use href="#arr"/></svg></button><button type="button" aria-label="Next picture"><svg><use href="#arr"/></svg></button></div>`;
let slide=0,slideT;const slideEls=$$("#slides>a");
function turnTo(n){if(!slideEls.length)return;slide=(n+slideEls.length)%slideEls.length;slideEls.forEach((s,i)=>{s.classList.toggle("on",i===slide);s.inert=i!==slide;});clearInterval(slideT);if(!calm)slideT=setInterval(()=>{if(!$("slides").matches(":hover,:focus-within"))turnTo(slide+1);},5000);}
$$("#slides button").forEach((b,i)=>b.onclick=()=>turnTo(slide+(i?1:-1)));turnTo(0);

/* ---------- Pieces rise into place the first time they are seen ---------- */
const rise=calm?null:new IntersectionObserver(es=>es.filter(e=>e.isIntersecting).forEach((e,i)=>{rise.unobserve(e.target);e.target.animate([{clipPath:"inset(100% 0 0 0)",transform:"translateY(60px)"},{clipPath:"inset(0 0 0 0)",transform:"none"}],{duration:750,delay:i*80,easing:"cubic-bezier(.2,.8,.2,1)",fill:"backwards"});}));
function reveal(el){rise?.observe(el);}

/* ---------- Tiles and products ---------- */
$("tiles").innerHTML=TILES.filter(s=>firstOf(s[0])).map(([t,n,i,c,k])=>`<a href="#shop" data-tab="${t}" style="--c:${c};--t:${k}"><b>${n}</b><img src="${pic(homePic(i,t))}" alt=""><span>Shop ${n.toLowerCase()} <svg><use href="#arr"/></svg></span></a>`).join("");
$("tabs").innerHTML=TYPES.map(([t,n])=>`<button type="button" data-tab="${t}">${n}</button>`).join("");
let tab="all",term="";
function list(){
  const w=term.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const L=ITEMS.filter(x=>(tab==="all"||x.t===tab)&&w.every(k=>(x.n+" "+x.d+" "+(x.colours||[]).join(" ")+" "+TYPES.find(y=>y[0]===x.t)[1]).toLowerCase().includes(k)));
  $("grid").innerHTML=L.map(x=>`<article class="card"><div class="picbox"><button type="button" class="pic" data-q="${x.id}" aria-label="Look at ${esc(x.n)}"><img src="${pic(x.pics[0])}" alt="${esc(x.n)}" loading="lazy">${x.pics[1]?`<img class="two" src="${pic(x.pics[1])}" alt="" loading="lazy">`:""}</button><div class="add">${x.sizes.map(s=>`<button type="button" data-add="${x.id}" data-s="${esc(s)}" aria-label="Order ${esc(x.n)}, size ${esc(s)}">${esc(s)}</button>`).join("")}</div></div><button type="button" class="name" data-q="${x.id}">${esc(x.n)}</button><span class="price">${rs(x.p)}</span></article>`).join("");
  $("none").hidden=L.length>0;$$(".card").forEach(reveal);
  $$("[data-tab]",$("tabs")).forEach(b=>b.setAttribute("aria-pressed",b.dataset.tab===tab));
  $$("header nav [data-tab]").forEach(b=>b.classList.toggle("on",b.dataset.tab===tab&&tab!=="all"));
}
document.addEventListener("click",e=>{
  const t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;term=$("q").value="";list();}
  const a=e.target.closest("[data-add]");if(a){const x=ITEMS.find(x=>x.id===a.dataset.add);if(x.colours?.length>1)look(x.id,a.dataset.s);else start({id:x.id,s:a.dataset.s,...(x.colours&&{c:x.colours[0]})});}
  const q=e.target.closest("[data-q]");if(q)look(q.dataset.q);
  const c=e.target.closest(".close");if(c)c.closest("dialog").close();
  if(e.target.nodeName==="DIALOG"){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}
});
$("q").addEventListener("input",e=>{term=e.target.value;tab="all";list();});
$("search").addEventListener("submit",e=>{e.preventDefault();$("shop").scrollIntoView();});
$("clear").onclick=()=>{tab="all";term=$("q").value="";list();};
if(!calm&&matchMedia("(hover:hover)").matches){
  $("grid").addEventListener("pointermove",e=>{const p=e.target.closest(".picbox");if(!p)return;const r=p.getBoundingClientRect(),i=p.querySelector("img");i.style.setProperty("--rx",((e.clientX-r.left)/r.width-.5)*22);i.style.setProperty("--ry",(.5-(e.clientY-r.top)/r.height)*12);i.style.setProperty("--s",1.05);});
  $("grid").addEventListener("pointerout",e=>{const p=e.target.closest(".picbox");if(p&&!p.contains(e.relatedTarget))p.querySelector("img").removeAttribute("style");});
}
let seen=null,qsize="",qcol="";
function look(id,size="",colour=""){const x=seen=ITEMS.find(i=>i.id===id);qsize=size||(x.sizes.length===1?x.sizes[0]:"");qcol=colour||(x.colours?.length===1?x.colours[0]:"");$("qn").textContent=x.n;$("qp").textContent=rs(x.p);$("qd").textContent=x.d;
  $("qimg").alt=x.n;$("qthumbs").innerHTML=x.pics.length>1?x.pics.map((p,i)=>`<button type="button" data-v="${p}" aria-label="Picture ${i+1}"><img src="${pic(p)}" alt=""></button>`).join(""):"";shot(picFor(x,qcol));
  $("qcbox").hidden=!x.colours;choices();$("quick").showModal();}
function shot(p){$("qimg").src=pic(p);$$("#qthumbs button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===p));}
function choices(){const o=(id,L,v)=>{const had=$(id).contains(document.activeElement);$(id).innerHTML=L.map(s=>`<button type="button" data-v="${esc(s)}" aria-pressed="${s===v}">${esc(s)}</button>`).join("");if(had)$(id).querySelector("[aria-pressed=true]")?.focus();};
  o("qs",seen.sizes,qsize);o("qc",seen.colours||[],qcol);$("qadd").textContent=seen.colours&&!qcol?"Choose a colour":!qsize?"Choose a size":"Order now";}
$("qthumbs").onclick=e=>{const b=e.target.closest("button");if(b)shot(b.dataset.v);};
$("qs").onclick=e=>{const b=e.target.closest("button");if(b){qsize=b.dataset.v;choices();}};
$("qc").onclick=e=>{const b=e.target.closest("button");if(b){qcol=b.dataset.v;choices();shot(picFor(seen,qcol));}};
$("qadd").onclick=()=>{if(seen.colours&&!qcol){$("qc").querySelector("button").focus();return;}if(!qsize){$("qs").querySelector("button").focus();return;}$("quick").close();start({id:seen.id,s:qsize,...(qcol&&{c:qcol})});};

/* ---------- Pages: home, order, done, contact ---------- */
let page="home";
function route(){
  const h=location.hash.slice(1),was=page;page=h==="order"||h==="contact"?h:h==="done"&&last?"done":"home";
  for(const p of["home","order","done","contact"])$("page"+p).hidden=p!==page;
  $("float").hidden=page==="order";if(page==="order")drawOrder();
  if(page!=="home"){scrollTo({top:0,behavior:"instant"});requestAnimationFrame(()=>requestAnimationFrame(()=>scrollTo({top:0,behavior:"instant"})));if(was!==page)$("page"+page).querySelector("h1").focus({preventScroll:true});}
  else if(was!=="home"){const t=h&&h!=="done"&&document.getElementById(h);if(t)t.scrollIntoView({behavior:"instant"});else scrollTo({top:0,behavior:"instant"});}
  if(!calm)scrolled();
}
const go=p=>{if(location.hash==="#"+p)route();else location.hash=p;};
addEventListener("hashchange",route);

/* ---------- Order ---------- */
let lines=[],adding=false,last=null,number="";
try{lines=(JSON.parse(sessionStorage.getItem("rbx-order"))||[]).filter(l=>l&&l.q>0&&(l.custom||ITEMS.some(i=>i.id===l.id)));for(const l of lines)if(!l.custom){const x=ITEMS.find(i=>i.id===l.id);if(!x.sizes.includes(l.s))l.s="";if(l.c&&!x.colours?.includes(l.c))delete l.c;}}catch{}
const item=l=>ITEMS.find(i=>i.id===l.id),price=l=>l.custom?0:item(l).p,title=l=>l.custom?l.n:item(l).n;
const face=l=>l.custom?l.pics[0].src:pic(photo(l)),photo=l=>picFor(item(l),l.c);
const code=l=>l.custom?"CUSTOM":"RBX-"+String(item(l).no).padStart(2,"0");
// A tap on a size starts a fresh order, unless the customer came from "add another piece"
function start(l){lines=adding?[...lines,{...l,q:1}]:[{...l,q:1}];adding=false;keep();go("order");}
function keep(){try{sessionStorage.setItem("rbx-order",JSON.stringify(lines));}catch{}}
function totals(){const stock=lines.filter(l=>!l.custom),m=stock.reduce((a,l)=>a+l.q,0),sub=stock.reduce((a,l)=>a+l.q*price(l),0),deal=OFFERS.find(o=>m>=o.pieces),off=deal?sub*deal.off:0;return{m,sub,off,deal,next:[...OFFERS].reverse().find(o=>m<o.pieces),custom:lines.some(l=>l.custom)};}
$("strip").innerHTML=ITEMS.map(x=>`<button type="button" data-more="${x.id}"><img src="${pic(x.pics[0])}" alt="" loading="lazy"><span>${esc(x.n)}</span><span class="price">${rs(x.p)}</span></button>`).join("")+`<button type="button" data-more="own"><img src="img/turn-00.webp" alt="" loading="lazy"><span>Your own design</span></button>`;
const pickList=(k,i,label,L,v)=>`<label class="pick"><span class="vh">${label}</span><select data-k="${k}" data-i="${i}" required><option value="">${label}</option>${L.map(o=>`<option${o===v?" selected":""}>${esc(o)}</option>`).join("")}</select></label>`;
function drawOrder(){
  const t=totals();
  $("lines").innerHTML=lines.length?lines.map((l,i)=>`<div class="ln"><img src="${face(l)}" alt=""><div><b>${esc(title(l))}</b>${l.custom?`<p>${esc(l.about)}</p>`:""}<div class="picks">${pickList("s",i,"Size",l.custom?SIZES:item(l).sizes,l.s)}${!l.custom&&item(l).colours?pickList("c",i,"Colour",item(l).colours,l.c):""}<div class="qty"><button type="button" data-m="${i}" aria-label="One less ${esc(title(l))}">−</button><span>${l.q}</span><button type="button" data-p="${i}" aria-label="One more ${esc(title(l))}">+</button></div></div></div><b>${l.custom?"Price on WhatsApp":rs(price(l)*l.q)}</b></div>`).join(""):`<p class="lead">Nothing chosen yet. Pick a piece below.</p>`;
  $("sum").innerHTML=!lines.length?"":`${t.off?`<div><span>Subtotal</span><span>${rs(t.sub)}</span></div><div class="off"><span>${t.deal.off*100}% off</span><span>-${rs(t.off)}</span></div>`:""}${t.m&&t.next?`<div class="off"><span>Add ${t.next.pieces-t.m} more to get ${t.next.off*100}% off</span></div>`:""}<div class="big"><span>Total</span><span>${t.sub?rs(t.sub-t.off):"On WhatsApp"}</span></div>${t.custom&&t.sub?`<p class="small">The custom print is priced separately.</p>`:""}`;
  $("send").disabled=!lines.length;$("send").textContent="Send order";
}
$("lines").onclick=e=>{const b=e.target.closest("button");if(!b)return;const k=b.dataset.m!==undefined?"m":"p",i=+b.dataset[k];if(k==="p")lines[i].q++;else if(--lines[i].q<1)lines.splice(i,1);keep();drawOrder();document.querySelector(`#lines [data-${k}="${i}"]`)?.focus();};
$("lines").onchange=e=>{const d=e.target.dataset;if(!d.k)return;lines[d.i][d.k]=e.target.value;keep();const im=e.target.closest(".ln").querySelector("img");im.src=face(lines[d.i]);};
$("strip").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.more==="own"){adding=true;go("studio");return;}const x=ITEMS.find(i=>i.id===b.dataset.more);lines.push({id:x.id,s:x.sizes.length===1?x.sizes[0]:"",q:1,...(x.colours?.length===1&&{c:x.colours[0]})});keep();drawOrder();$("lines").lastElementChild.scrollIntoView({behavior:calm?"instant":"smooth",block:"center"});};

const cleanPhone=v=>v.replace(/[^\d+]/g,"").replace(/^(\+92|0092|92)(?=3)/,"0");
$$("[name=phone]").forEach(i=>i.addEventListener("input",()=>i.setCustomValidity(!i.value||/^03\d{9}$/.test(cleanPhone(i.value))?"":"Write the mobile number like 0300 1234567")));
const siteBase=()=>SITE||(/^https?:$/.test(location.protocol)&&!/claude|localhost|127\.0/.test(location.hostname)?location.origin+location.pathname.replace(/[^/]*$/,""):"");
const colourOf=l=>l.c?`, ${l.c.toLowerCase()}`:"";
function orderText(o){
  const base=siteBase(),t=o.t;
  return[`*New order ${o.id}*`,"",...o.lines.flatMap((l,i)=>[`${i+1}. ${title(l)} (${code(l)})`,`   Size ${l.s}${colourOf(l)}, quantity ${l.q}${l.custom?"":`, ${rs(price(l)*l.q)}`}`,l.custom?`   ${l.about}`:"",!l.custom&&base?`   Picture: ${base}${pic(photo(l))}`:""]).filter(Boolean),"",t.off?`${t.deal.off*100}% off: -${rs(t.off)}`:"",t.sub?`*Total before delivery: ${rs(t.sub-t.off)}*`:"",t.custom?"Custom print: please tell me the price":"","",`Name: ${o.name}`,`Mobile: ${o.phone}`,`City: ${o.city}`,`Address: ${o.address}`,`Payment: ${o.pay}`,o.note?`Note: ${o.note}`:""].filter((s,i,a)=>s||(i&&a[i-1])).join("\n");
}
// Every piece goes with its picture, shrunk so that it sends quickly
async function jpeg(src,max=700){const m=new Image();m.src=src;await m.decode();const z=Math.min(1,max/Math.max(m.width,m.height)),c=document.createElement("canvas");c.width=Math.round(m.width*z);c.height=Math.round(m.height*z);const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(m,0,0,c.width,c.height);return c.toDataURL("image/jpeg",.82);}
async function pictures(L){const out=[];for(const[i,l]of L.entries())for(const p of l.custom?l.pics:[{name:title(l)+colourOf(l),src:pic(photo(l))}])out.push({name:`${i+1}. ${p.name}`,data:await jpeg(p.src,l.custom?1100:700)});return out;}
async function post(data){const stop=new AbortController(),t=setTimeout(()=>stop.abort(),30000);try{const r=await fetch(ORDER_URL,{method:"POST",body:JSON.stringify(data),signal:stop.signal}),j=await r.json();if(!j.ok)throw Error(j.error||"refused");}finally{clearTimeout(t);}}

$("orderform").onsubmit=async e=>{
  e.preventDefault();if(!lines.length||$("send").disabled)return;
  const f=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,String(v).trim()])),d=new Date();
  number=number||`RBX${String(d.getDate()).padStart(2,"0")}${String(d.getMonth()+1).padStart(2,"0")}-${Math.random().toString(36).slice(2,6).toUpperCase()}`;
  const o={...f,phone:cleanPhone(f.phone),id:number,lines:lines.map(l=>({...l})),t:totals()};o.text=orderText(o);$("orderbad").textContent="";
  if(ORDER_URL){
    $("send").disabled=true;$("send").textContent="Sending";
    try{await post({type:"order",id:o.id,name:o.name,phone:o.phone,city:o.city,address:o.address,pay:o.pay,note:o.note,items:o.lines.map(l=>`${l.q} x ${title(l)} (${code(l)}), size ${l.s}${colourOf(l)}${l.custom?`: ${l.about}`:""}`).join("\n"),total:o.t.sub?Math.round(o.t.sub-o.t.off):"Price to be confirmed",pictures:await pictures(o.lines)});o.direct=true;}
    catch{$("send").disabled=false;$("send").textContent="Send order";$("orderbad").innerHTML=`The order did not go through. Try again, or <a target="_blank" rel="noopener" href="${esc(wa(o.text))}">send it on WhatsApp</a>.`;return;}
  }else window.open(wa(o.text),"_blank","noopener");
  last=o;lines=[];number="";keep();e.target.reset();finish();go("done");
};
let files=[];
async function finish(){
  const o=last,needPics=!o.direct&&(!siteBase()||o.lines.some(l=>l.custom));
  $("dh").textContent=o.direct?"Order received":"Now press send";
  $("dp").textContent=o.direct?`Your order number is ${o.id}. We will message you on ${o.phone} with the delivery charges and payment details.`:`Order ${o.id} is written out in WhatsApp. It reaches us when you press send there.${needPics?" Then send the picture too, so we make the right piece.":""}`;
  $("dpics").innerHTML=o.lines.map(l=>`<figure><img src="${face(l)}" alt=""><figcaption>${l.q} x ${esc(title(l))}, ${l.s}</figcaption></figure>`).join("");
  $("dact").innerHTML=(o.direct?"":`<a class="btn green" target="_blank" rel="noopener" href="${esc(wa(o.text))}">Open WhatsApp</a>${needPics?`<button type="button" class="btn gold" id="sendpics">Send the picture</button>`:""}`)+`<a class="btn" href="#shop">Back to the store</a>`;
  if(!needPics)return;files=[];
  try{for(const[i,p]of(await pictures(o.lines)).entries()){const b=Uint8Array.from(atob(p.data.split(",")[1]),c=>c.charCodeAt(0));files.push(new File([b],`${o.id}-${i+1}.jpg`,{type:"image/jpeg"}));}}catch{}
}
$("dact").onclick=async e=>{
  if(e.target.id!=="sendpics"||!files.length)return;
  if(navigator.canShare?.({files})){try{await navigator.share({files,text:`Order ${last.id}`});return;}catch(x){if(x.name==="AbortError")return;}}
  for(const f of files){const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}
  toast("Picture saved. Attach it in WhatsApp");
};

/* ---------- Contact ---------- */
$("cwa").href=wa("");
$("contactform").onsubmit=async e=>{
  e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),n=$("contactnote"),text=`Assalam o Alaikum RBX Wear.\n${f.message.trim()}\n\nName: ${f.name.trim()}\nMobile: ${cleanPhone(f.phone)}`;
  if(!ORDER_URL){window.open(wa(text),"_blank","noopener");n.textContent="Your message is written in WhatsApp. Press send there.";return;}
  n.textContent="Sending";try{await post({type:"contact",id:"MSG-"+Date.now().toString(36).toUpperCase(),name:f.name,phone:cleanPhone(f.phone),note:f.message});e.target.reset();n.textContent="Message received. We will reply on WhatsApp.";}
  catch{n.innerHTML=`That did not go through. <a target="_blank" rel="noopener" href="${esc(wa(text))}">Send it on WhatsApp</a>.`;}
};

/* ---------- Scroll effects ---------- */
const belt=$("belt");belt.innerHTML=Array(10).fill(`<span>RBX Wear <svg><use href="#mono"/></svg> Born to stand out <svg><use href="#mono"/></svg></span>`).join("");
const fanIds=[["time","sweat"],["nd-green","tee"],["jacket","jacket"]].filter(f=>firstOf(f[1])).map(f=>homePic(...f));$("fan").innerHTML=fanIds.map(i=>`<img src="${pic(i)}" alt="" loading="lazy">`).join("");
const reel=$("reel"),shots=[];let shown=0;
const tileImgs=$$(".tiles img"),fan=$$("#fan img"),steps=$$("#say div"),ghost=document.querySelector(".ghost");
function loadReel(){if(calm){reel.src=`img/turn-${FRAMES-1}.webp`;return;}for(let i=0;i<FRAMES;i++){const m=new Image();m.src=`img/turn-${String(i).padStart(2,"0")}.webp`;m.decode().then(()=>{shots[i]=m;frame();}).catch(()=>{});}}
let want=calm?FRAMES-1:0;
function frame(){let b=0;for(let i=0;i<FRAMES;i++)if(shots[i]&&Math.abs(i-want)<Math.abs(b-want))b=i;if(b!==shown){shown=b;reel.src=shots[b]?shots[b].src:"img/turn-00.webp";}}
if(document.readyState==="complete")loadReel();else addEventListener("load",loadReel);
// One design, five colours: each photo lands on the pile and recolours the words behind it
const PILE=[["nd-green","Green","#8ccf4d"],["nd-red","Red","#f0525c"],["nd-blue","Blue","#35a9f2"],["nd-yellow","Yellow","#f6cd2c"],["nd-orange","Orange","#fb8664"]].filter(p=>ITEMS.some(x=>x.id===p[0])),TILT=[-5,4,-2,6,-3];
$("stack").hidden=!PILE.length;$("pile").innerHTML=PILE.map(([p,n])=>`<img src="${pic(ITEMS.find(x=>x.id===p).pics[0])}" alt="No Days Off T-shirt, ${n.toLowerCase()} print" loading="lazy">`).join("");
const pile=$$("#pile img"),giant=$$(".giant span");let top5=-1;
function topCard(i){if(i===top5||!PILE[i])return;top5=i;$("stack").style.setProperty("--ac",PILE[i][2]);$("pilename").textContent=`${PILE[i][1]} print, ${rs(ITEMS.find(x=>x.id===PILE[i][0]).p)}`;}
$("pilebuy").onclick=()=>look(PILE[Math.max(0,top5)][0]);topCard(0);
// The jackets hang on a rail: scrolling slides them along, and each one turns as it passes
const RAIL=[["Denim blue",""],["Light grey","#8a8d97"],["Charcoal","#47484d"],["Maroon","#561a28"],["Olive","#7f755a"],["Mint","#95aea3"],["Navy","#1b2340"],["Black","#1d1d20"],["Brown","#3f2a24"]].filter(c=>ITEMS.find(x=>x.id==="jacket")?.colours?.includes(c[0]));
$("rack").hidden=RAIL.length<2;$("rackh").textContent=`One jacket, ${["","one","two","three","four","five","six","seven","eight","nine"][RAIL.length]} colours`;
let railGoal=0,railAt=0,railSeen=false,railTop=-1,rail=null,railAsked=false;
if(!calm&&window.THREE)$("rack").classList.add("live");
$("raildots").innerHTML=RAIL.map(([n,c],i)=>`<button type="button" data-i="${i}" aria-label="${n}" title="${n}"><i style="--c:${c||"#3f4754"}"></i></button>`).join("");
function railColour(i){if(i===railTop||!RAIL[i])return;railTop=i;$("railname").textContent=`${RAIL[i][0]}, ${rs(ITEMS.find(x=>x.id==="jacket").p)}`;$$("#raildots button").forEach((b,k)=>b.setAttribute("aria-pressed",k===i));}
$("raildots").onclick=e=>{const b=e.target.closest("button");if(!b)return;const i=+b.dataset.i;if(!rail){railColour(i);return;}const s=$("rack");scrollTo({top:s.getBoundingClientRect().top+scrollY+i/(RAIL.length-1)*(s.offsetHeight-innerHeight),behavior:"smooth"});};
$("railbuy").onclick=()=>look("jacket","",RAIL[railTop][0]);railColour(0);
async function makeRail(){
  const T=window.THREE,cv=$("rail");if(!T||calm)return;
  const load=u=>new T.TextureLoader().loadAsync(u);let cut,map,R;
  try{[cut,map]=await Promise.all([load(pic("jacket-cut")),load(pic("jacket-map"))]);R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});}catch{$("rack").classList.remove("live");return;}
  cut.anisotropy=R.capabilities.getMaxAnisotropy();R.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.1,60),geo=new T.PlaneGeometry(1.5,1.7,75,85);
  // jacket-map holds, in red, what is cloth and, in green, how far the jacket bulges out
  const vs=`uniform sampler2D map2;varying vec2 v;varying vec3 vn;
    float d(vec2 p){return texture2D(map2,p).g;}
    void main(){v=uv;vec2 e=vec2(.012,0.);float z=d(uv);vec3 n=vec3((d(uv-e.xy)-d(uv+e.xy))*4.7,(d(uv-e.yx)-d(uv+e.yx))*4.2,1.);
    vn=normalize(normalMatrix*n);gl_Position=projectionMatrix*modelViewMatrix*vec4(position.xy,z*.2,1.);}`;
  const fs=`uniform sampler2D map,map2;uniform vec3 col;uniform float own;varying vec2 v;varying vec3 vn;
    void main(){vec4 t=texture2D(map,v);float a=clamp((t.a-.5)/max(fwidth(t.a),.001)+.5,0.,1.);if(a<.02)discard;
    float l=min(dot(t.rgb,vec3(.3,.59,.11))/.235,2.2),k=texture2D(map2,v).r;vec3 c=mix(t.rgb,col*pow(l,.5),k*own);
    float s=.62+.5*max(dot(normalize(vn),normalize(vec3(-.35,.35,.9))),0.);gl_FragColor=vec4(c*s,a);}`;
  const steel=new T.MeshBasicMaterial({color:0x23211f}),wire=new T.CylinderGeometry(.008,.008,.15,8);
  const hang=RAIL.map(([n,c])=>{const g=new T.Group(),sway=new T.Group(),h=c?parseInt(c.slice(1),16):0;sway.position.y=.85;g.add(sway);
    const mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{map:{value:cut},map2:{value:map},col:{value:new T.Vector3((h>>16&255)/255,(h>>8&255)/255,(h&255)/255)},own:{value:c?1:0}},vertexShader:vs,fragmentShader:fs,side:T.DoubleSide,alphaToCoverage:true}));mesh.position.y=-.85;
    const hook=new T.Mesh(wire,steel);hook.position.set(.003,-.045,0);sway.add(mesh,hook);
    scene.add(g);return g;});
  const bar=new T.Mesh(new T.CylinderGeometry(.018,.018,60,16),new T.MeshBasicMaterial({color:0x23211f}));bar.rotation.z=Math.PI/2;bar.position.y=.862;scene.add(bar);
  let w=0,h=0,phone=false;
  const cap=document.querySelector(".rack .cap");
  const size=()=>{phone=innerWidth<=760;cv.style.height=phone?`calc(100% - ${104+cap.offsetHeight}px)`:"";w=cv.clientWidth;h=cv.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;const f=Math.tan(12*Math.PI/180),z=Math.max((phone?1.02:1.12)/f,.86/(f*cam.aspect));cam.position.set(phone?0:-.42,phone?-.02:-.1,z);cam.updateProjectionMatrix();};
  rail=true;$("rack").classList.add("ready");new ResizeObserver(size).observe(document.querySelector(".rack .pin"));size();scrolled();railAt=railGoal;let speed=0;
  (function loop(){requestAnimationFrame(loop);if(!railSeen||page!=="home"||document.hidden||!w)return;
    const was=railAt;railAt+=(railGoal-railAt)*.11;speed=mix(speed,railAt-was,.15);
    hang.forEach((g,i)=>{const d=i-railAt,q=clamp(d,-1,1),near=1-Math.abs(q);g.visible=Math.abs(d)<4.5;const z=near*.35;g.position.set(d*.78+q*(phone?.35:.42),-(.862-cam.position.y)*z/cam.position.z,z);g.rotation.y=-q*1.18;g.children[0].rotation.z=clamp(speed*2.2,-.16,.16);});
    railColour(Math.round(clamp(railAt,0,RAIL.length-1)));R.render(scene,cam);})();
}
let bx=0,vel=0,lastY=scrollY,lastT=0;
function scrolled(){
  if(page!=="home")return;
  const vh=innerHeight,y=scrollY,phone=innerWidth<=760;
  const h=clamp(y/vh);$("h1a").style.transform=`translateX(${-h*14}vw)`;$("h1b").style.transform=`translateX(${h*(phone?8:14)}vw)`;
  tileImgs.forEach((m,i)=>{const r=m.parentNode.getBoundingClientRect();if(r.bottom>-100&&r.top<vh+100)m.style.transform=`translateY(${mix(-5,5,clamp((r.top+r.height)/(vh+r.height)))*(i%2?1:-.6)}%)`;});
  const t=$("turn").getBoundingClientRect(),p=clamp(-t.top/(t.height-vh));
  if(t.top<vh&&t.bottom>0){want=Math.round(smooth(clamp((p-.16)/.62))*(FRAMES-1));frame();ghost.style.transform=`rotate(${mix(-10,8,p)}deg) scale(${mix(1,1.18,p)})`;const s=p<.24?0:p<.72?1:2;steps.forEach((d,i)=>d.classList.toggle("on",i===s));}
  const k=$("stack").getBoundingClientRect();
  if(k.top<vh&&k.bottom>0){const g=clamp(-k.top/(k.height-vh))*(PILE.length-.4);let up=0;pile.forEach((m,i)=>{const s=i?smooth(clamp((g-i+.55)/.55)):1;if(s>.55)up=i;m.style.transform=`translate(${mix(i%2?60:-60,0,s)}%,${mix(130,0,s)}%) rotate(${mix(i%2?24:-24,TILT[i],s)}deg)`;});topCard(up);giant.forEach((s,i)=>s.style.transform=`translateX(${(i?1:-1)*mix(-16,10,g/PILE.length)}%)`);}
  const c=$("rack").getBoundingClientRect();railSeen=c.top<vh&&c.bottom>0;if(!railAsked&&c.height&&c.top<vh*5){railAsked=true;makeRail();}railGoal=clamp(-c.top/(c.height-vh))*(RAIL.length-1);
  const f=$("fan").getBoundingClientRect(),q=smooth(clamp((vh-f.top)/(vh*.75)));
  fan.forEach((m,i)=>m.style.transform=`translateX(${(i-1)*q*40-4}%) rotate(${(i-1)*q*15}deg) scale(${i===1?1:mix(.8,.96,q)})`);if(fan[1])fan[1].style.zIndex=2;
}
if(calm){pile.forEach((m,i)=>m.style.transform=`translateX(${(i-2)*42}%) rotate(${TILT[i]}deg)`);steps.forEach(d=>{d.classList.add("on");});$("say").style.cssText="position:relative;display:grid;gap:24px;padding:24px 16px 48px";steps.forEach(d=>d.style.cssText="position:static;translate:none;width:auto;text-align:center");$("reel").style.marginTop="24px";fan.forEach((m,i)=>m.style.transform=`translateX(${(i-1)*40-4}%) rotate(${(i-1)*15}deg)`);}
else{
  addEventListener("scroll",scrolled,{passive:true});addEventListener("resize",scrolled);
  // The belt always drifts, and hurries in the direction of the scroll
  let on=true;new IntersectionObserver(e=>on=e[0].isIntersecting).observe(belt.parentNode);
  const run=ms=>{requestAnimationFrame(run);const dt=Math.min(50,ms-lastT);lastT=ms;const d=scrollY-lastY;lastY=scrollY;if(!on||!dt)return;vel=mix(vel,d/dt,.12);bx-=dt*(.05+vel*.35);const w=belt.scrollWidth/10;bx=((bx%w)-w)%w;belt.style.transform=`translateX(${bx}px) skewX(${clamp(-vel*5,-14,14)}deg)`;};
  requestAnimationFrame(run);
}

/* ---------- Design your own ---------- */
const CLOTHS=[["Black","#1b1c1e"],["Forest green","#0d3b25"],["Cream","#e9e1cf"],["White","#f4f3ef"],["Sand","#cbb694"],["Maroon","#5a1420"],["Grey","#8f9192"]];
const INKS=[["Gold","#d9a94f"],["White","#ffffff"],["Cream","#efe6d2"],["Green","#07301c"],["Black","#121312"],["Red","#c3242b"]];
const GARMENTS=[["drop","Drop shoulder"],["tee","T-shirt"],["hoodie","Hoodie"],["zip","Zipper"]],SIDES=[["F","Front"],["B","Back"]];
const FACES=[["Cinzel","Classic"],["Dela","Block"],["Yellowtail","Script"]],ARTS=[["none","None"],["mono","RBX logo"],["own","Your picture"]];
const blank=()=>({words:"",face:"Cinzel",art:"none",ink:"#d9a94f",size:100,own:null});
const S={g:"hoodie",cloth:"#1b1c1e",side:"F",s:"L",F:{...blank(),words:"Your name\nhere",ink:"#d9a94f"},B:{...blank(),art:"mono"}};
const MONO=new Path2D(document.querySelector("#mono path").getAttribute("d"));
const TW=1024,texs={};for(const k of["F","B"]){const c=document.createElement("canvas");c.width=c.height=TW;texs[k]=c;}
function paint(k){
  const c=texs[k].getContext("2d"),d=S[k];c.setTransform(1,0,0,1,0,0);c.fillStyle=S.cloth;c.fillRect(0,0,TW,TW);
  const lines=d.words.trim()?d.words.trim().split("\n").slice(0,4):[],fs0=100;c.font=`${d.face==="Cinzel"?600:400} ${fs0}px ${d.face}`;
  const wide=Math.max(1,...lines.map(l=>c.measureText(l).width)),fs=Math.min(130,fs0*300/wide),lh=fs*(d.face==="Yellowtail"?.95:1.12);
  const art=d.art==="mono"||(d.art==="own"&&d.own),ah=art?(lines.length?170:250):0,h=ah+lines.length*lh+(art&&lines.length?18:0);if(!h)return;
  const hood=S.g==="hoodie"||S.g==="zip",mid=hood&&k==="F"?510:hood?530:470,max=hood&&k==="F"?270:480,sc=Math.min(d.size/100,max/h);
  c.translate(512,mid);c.scale((k==="B"?-1:1)*sc/1.13,sc);  // the back panel is seen from behind, so it is painted mirrored
  c.translate(0,-h/2);
  if(d.art==="mono"){c.save();const z=ah/544;c.scale(z,z);c.translate(-369,-22);c.fillStyle=d.ink;c.fill(MONO);c.restore();}
  else if(art){const z=Math.min(ah/d.own.height,320/d.own.width);c.drawImage(d.own,-d.own.width*z/2,(ah-d.own.height*z)/2,d.own.width*z,d.own.height*z);}
  c.font=`${d.face==="Cinzel"?600:400} ${fs}px ${d.face}`;c.fillStyle=d.ink;c.textAlign="center";c.textBaseline="middle";lines.forEach((l,i)=>c.fillText(l,0,ah+(art?18:0)+lh*(i+.5)));
}
let view=null;
function make3D(){
  const T=window.THREE;if(!T||!window.GARMENTS)return null;let R;
  try{R=new T.WebGLRenderer({canvas:$("gl"),antialias:true,alpha:true,preserveDrawingBuffer:true});}catch{return null;}
  R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.2;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(17,1,.1,40),pivot=new T.Group();scene.add(pivot);
  // A small photo studio to reflect: soft boxes in a grey room
  const room=new T.Scene();room.add(new T.Mesh(new T.BoxGeometry(12,12,12),new T.MeshBasicMaterial({color:0x5c5c5a,side:T.BackSide})));
  const box=(x,y,z,w,h,v)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(v,v,v),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);room.add(m);};
  box(-4,3,4,4,4,5);box(5,1,2,1.5,6,4);box(0,5,-3,6,2,3);
  scene.environment=new T.PMREMGenerator(R).fromScene(room,.03).texture;
  const key=new T.DirectionalLight(0xfffaf0,1.9);key.position.set(-3,2.4,3);scene.add(key);const rim=new T.DirectionalLight(0xffffff,.9);rim.position.set(3,1,-2);scene.add(rim);
  const nc=document.createElement("canvas");nc.width=nc.height=128;{const x=nc.getContext("2d"),d=x.createImageData(128,128);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=110+((i/4%4<2)!==((i/512|0)%4<2)?26:0)+Math.random()*34;d.data[i+3]=255;}x.putImageData(d,0,0);}
  const weave=new T.CanvasTexture(nc);weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(14,14);
  const maps={};for(const k of["F","B"]){const m=maps[k]=new T.CanvasTexture(texs[k]);m.colorSpace=T.SRGBColorSpace;m.flipY=false;m.anisotropy=R.capabilities.getMaxAnisotropy();}
  const base={roughness:.92,vertexColors:true,side:T.DoubleSide,envMapIntensity:.75},mats={
    bodyF:new T.MeshStandardMaterial({...base,map:maps.F,bumpMap:weave,bumpScale:.6}),bodyB:new T.MeshStandardMaterial({...base,map:maps.B,bumpMap:weave,bumpScale:.6}),
    cloth:new T.MeshStandardMaterial(base),cord:new T.MeshStandardMaterial({...base,color:"#e9e1cf"}),metal:new T.MeshStandardMaterial({color:"#e0a63f",metalness:1,roughness:.28,side:T.DoubleSide})};
  const raw=(s,A)=>new A(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),cache={};
  function garment(g){
    if(cache[g])return cache[g];const G=new T.Group();
    for(const q of window.GARMENTS[g]){const e=new T.BufferGeometry(),p=raw(q.p,Int16Array),a=raw(q.a,Uint8Array),n=p.length/3,P=new Float32Array(p.length),C=new Float32Array(p.length);
      for(let i=0;i<p.length;i++)P[i]=p[i]/20000;for(let i=0;i<n;i++){const v=.62+.38*Math.min(1,a[i]/190);C[i*3]=C[i*3+1]=C[i*3+2]=v;}
      e.setAttribute("position",new T.BufferAttribute(P,3));e.setAttribute("color",new T.BufferAttribute(C,3));
      if(q.u){const u=raw(q.u,Int16Array),U=new Float32Array(u.length);for(let i=0;i<u.length;i+=2){U[i]=u[i]/8000;U[i+1]=1-u[i+1]/8000;}e.setAttribute("uv",new T.BufferAttribute(U,2));}
      e.setIndex(new T.BufferAttribute(raw(q.i,Uint16Array),1));e.computeVertexNormals();G.add(new T.Mesh(e,mats[q.k]));}
    return cache[g]=G;
  }
  let rot=0,goal=0,tilt=0,down=null,idle=0,on=true,shownG="";
  const hoody=()=>S.g==="hoodie"||S.g==="zip";
  function size(){const w=$("stage").clientWidth,h=$("stage").clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;const hf=Math.tan(8.5*Math.PI/180);cam.position.set(0,.02,Math.max((hoody()?1.12:.98)/hf,.92/(hf*cam.aspect))+.4);cam.lookAt(0,.0,0);cam.updateProjectionMatrix();}
  new ResizeObserver(size).observe($("stage"));size();new IntersectionObserver(e=>on=e[0].isIntersecting).observe($("stage"));
  const st=$("stage");st.addEventListener("pointerdown",e=>{down=[e.clientX,goal];try{st.setPointerCapture(e.pointerId);}catch{}});
  st.addEventListener("pointermove",e=>{if(down){goal=down[1]+(e.clientX-down[0])*.011;$("hint").style.opacity=0;}});
  for(const v of["pointerup","pointercancel"])st.addEventListener(v,()=>down=null);
  const render=()=>{pivot.rotation.y=rot;R.render(scene,cam);};
  (function loop(ms){requestAnimationFrame(loop);if(!on||document.hidden)return;idle=calm||down?0:Math.sin(ms/1700)*.13;rot+=(goal+idle-rot)*(calm?1:.09);render();})(0);
  return{update(){for(const k of["F","B"]){paint(k);maps[k].needsUpdate=true;}mats.cloth.color.set(S.cloth);if(shownG!==S.g){pivot.clear();const G=garment(S.g);G.position.y=S.g==="hoodie"||S.g==="zip"?-.1:0;pivot.add(G);shownG=S.g;size();}},
    face(k){const two=Math.PI*2,t=k==="B"?Math.PI:0;goal=t+Math.round((goal-t)/two)*two;},
    // Pictures of the finished design, front and back, to go with the order
    shots(L){const k=rot,out=L.map(([side,name])=>{rot=side==="B"?Math.PI:0;render();const s=$("gl"),c=document.createElement("canvas");c.width=660;c.height=720;const x=c.getContext("2d"),z=720/s.height;x.fillStyle="#eeedea";x.fillRect(0,0,660,720);x.drawImage(s,(660-s.width*z)/2,0,s.width*z,720);return{name,src:c.toDataURL("image/jpeg",.85)};});rot=k;return out;}};
}
const opts=(id,L,get,set)=>{const e=$(id);e.innerHTML=L.map(o=>`<button type="button" data-v="${o[0]}"${id==="faces"?` style="font-family:${o[0]}"`:""}>${o[1]}</button>`).join("");reg.push(()=>$$("button",e).forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===get())));e.onclick=v=>{const b=v.target.closest("button");if(b){set(b.dataset.v);change();}};};
const dots=(id,L,get,set)=>{const e=$(id);e.innerHTML=L.map(o=>`<button type="button" data-v="${o[1]}" aria-label="${o[0]}" title="${o[0]}"><i style="--c:${o[1]}"></i></button>`).join("");reg.push(()=>$$("button",e).forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===get())));e.onclick=v=>{const b=v.target.closest("button");if(b){set(b.dataset.v);change();}};};
const reg=[],D=()=>S[S.side];
opts("garments",GARMENTS,()=>S.g,v=>S.g=v);dots("cloths",CLOTHS,()=>S.cloth,v=>S.cloth=v);
opts("sides",SIDES,()=>S.side,v=>{S.side=v;view?.face(v);});
opts("faces",FACES,()=>D().face,v=>D().face=v);dots("inks",INKS,()=>D().ink,v=>D().ink=v);opts("csizes",SIZES.map(s=>[s,s]),()=>S.s,v=>S.s=v);
opts("arts",ARTS,()=>D().art,v=>{if(v==="own"){$("file").click();if(!D().own)return;}D().art=v;});
$("words").oninput=e=>{D().words=e.target.value;change();};$("size").oninput=e=>{D().size=+e.target.value;change();};
$("file").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;try{D().own=await createImageBitmap(f);D().art="own";$("filenote").textContent=Math.max(D().own.width,D().own.height)<900?"Added. It is a small picture, so a larger one will print sharper.":"Added.";}catch{$("filenote").textContent="That file did not open. Use a PNG or JPG picture.";}change();};
function change(){reg.forEach(f=>f());if($("words").value!==D().words)$("words").value=D().words;$("size").value=D().size;if(view)view.update();}
$("design").onsubmit=e=>{e.preventDefault();
  const nm=(L,v,i=0)=>L.find(x=>x[i]===v)?.[1-i]??"";
  const part=k=>{const d=S[k],w=d.words.trim().replace(/\s*\n\s*/g," "),a=d.art==="mono"?"RBX logo":d.art==="own"&&d.own?"my picture":"";if(!w&&!a)return"";return`${nm(SIDES,k).toLowerCase()}: ${[a,w&&`"${w}" in ${nm(FACES,d.face).toLowerCase()} letters`].filter(Boolean).join(" and ")}, ${nm(INKS,d.ink,1).toLowerCase()} print, size ${d.size}%`;};
  const about=[part("F"),part("B")].filter(Boolean).join("; ");if(!about){toast("Add words or a picture first");$("words").focus();return;}
  const sides=SIDES.filter(([k])=>part(k)).sort(([a],[b])=>(b===S.side)-(a===S.side)),pics=view?view.shots(sides.map(([k,n])=>[k,`Custom design, ${n.toLowerCase()}`])):[{name:"Custom design",src:"img/turn-00.webp"}];
  for(const[k,n]of sides){const o=S[k].art==="own"&&S[k].own;if(o){const z=Math.min(1,1100/Math.max(o.width,o.height)),c=document.createElement("canvas");c.width=o.width*z;c.height=o.height*z;c.getContext("2d").drawImage(o,0,0,c.width,c.height);pics.push({name:`Customer's picture, ${n.toLowerCase()}`,src:c.toDataURL("image/png")});}}
  start({custom:1,n:`Custom ${nm(GARMENTS,S.g).toLowerCase()}, ${nm(CLOTHS,S.cloth,1).toLowerCase()}`,s:S.s,about,pics});};

/* ---------- Start ---------- */
list();change();$$(".tiles a,.facts div").forEach(reveal);route();if(page==="home"&&location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:"instant"});
Promise.all(FACES.map(f=>document.fonts.load(`40px ${f[0]}`,"RBX"))).catch(()=>{}).then(()=>{
  const go=()=>{view=make3D();if(!view){$("stage").innerHTML=`<img src="${"img/turn-00.webp"}" alt="" style="height:100%;margin:auto;object-fit:contain">`;$("hint")?.remove();}change();};
  new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();go();}},{rootMargin:"900px"}).observe($("studio"));
});
/* Designed and built by Torvik Group, Karachi. https://torvikgroupofficial.github.io | (c) 2026 Torvik Group. All rights reserved. */
