const $=s=>document.querySelector(s),tk=()=>localStorage.token,cart=()=>JSON.parse(localStorage.cart||"[]");
const save=c=>{localStorage.cart=JSON.stringify(c);const e=$("#cc");if(e)e.textContent=c.length};
const paint=()=>{$("#auth").textContent=tk()?"Logout":"Login"};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const pr=p=>p.price?"₹"+p.price:"Free",pj=async()=>(await fetch("/products.json")).json();
async function api(u,b,m="POST"){
 const r=await fetch(u,{method:m,headers:{"Content-Type":"application/json",Authorization:"Bearer "+(tk()||"")},body:b?JSON.stringify(b):undefined});
 const d=await r.json().catch(()=>({}));
 if(r.status===401&&tk()){localStorage.removeItem("token");paint()}
 if(!r.ok)throw new Error(d.error||"Something went wrong");return d}
function authModal(then){
 const m=document.createElement("div");m.className="modal";let mode="login";
 m.innerHTML='<div class="box"><h2 id="mt">Login</h2><div id="gb"></div><input id="nm" placeholder="Full name" hidden><input id="em" type="email" placeholder="Email"><input id="pw" type="password" placeholder="Password (min 6 characters)"><button id="go">Login</button><p class="err" id="er"></p><a href="#" id="sw">Create a new account</a> | <a href="#" id="x">Close</a></div>';
 document.body.append(m);const q=s=>m.querySelector(s);
 const ok=d=>{localStorage.token=d.token;m.remove();paint();then&&then()};
 const gid=$("meta[name=gid]")?.content;
 if(gid){const t=setInterval(()=>{if(!m.isConnected)return clearInterval(t);if(window.google){clearInterval(t);google.accounts.id.initialize({client_id:gid,callback:async r=>{try{ok(await api("/api/auth",{mode:"google",credential:r.credential}))}catch(e){q("#er").textContent=e.message}}});google.accounts.id.renderButton(q("#gb"),{theme:"outline",size:"large",width:300})}},200)}
 q("#sw").onclick=e=>{e.preventDefault();mode=mode=="login"?"signup":"login";const s=mode=="signup";q("#mt").textContent=q("#go").textContent=s?"Sign up":"Login";q("#nm").hidden=!s;q("#sw").textContent=s?"I already have an account":"Create a new account"};
 q("#x").onclick=e=>{e.preventDefault();m.remove()};
 q("#go").onclick=async()=>{try{ok(await api("/api/auth",{mode,name:q("#nm").value,email:q("#em").value,password:q("#pw").value}))}catch(e){q("#er").textContent=e.message}}}
const card=p=>`<article class="card">${p.img?`<img src="${p.img}" alt="${esc(p.title)}">`:""}<h3>${esc(p.title)}</h3><p class="st">${esc(p.stack)}</p><p>${esc(p.desc)}</p><div class="row"><b class="pr">${pr(p)}</b><span><a class="btn" href="/product.html?id=${p.id}">Preview</a> <button data-add="${p.id}">Add to Cart</button></span></div></article>`;
async function home(){const g=$("#grid");if(!g)return;try{g.innerHTML=(await pj()).map(card).join("")}catch{}}
async function buy(ids,P){
 const it=P.filter(p=>ids.includes(p.id)),free=it.filter(p=>!p.price).map(p=>p.id),paid=it.filter(p=>p.price).map(p=>p.id);
 const fin=()=>{save(cart().filter(i=>!ids.includes(i)));location.href="/account.html?paid=1"};
 if(free.length)await api("/api/checkout",{action:"claim",ids:free});
 if(!paid.length)return fin();
 const o=await api("/api/checkout",{action:"create",ids:paid});
 new Razorpay({key:o.key,amount:o.amount,currency:"INR",order_id:o.id,name:document.body.dataset.site,handler:async r=>{try{await api("/api/checkout",{action:"verify",...r});fin()}catch(e){$("#er").textContent=e.message}}}).open()}
async function prodPage(){
 const b=$("#pd");if(!b)return;
 const p=(await pj()).find(x=>x.id===new URLSearchParams(location.search).get("id"));
 if(!p){b.innerHTML="<p>Product not found. <a href='/'>Back to home</a></p>";return}
 document.title=p.title+" | "+document.body.dataset.site;
 let own=false;if(tk())try{own=(await api("/api/download",null,"GET")).items.some(i=>i.id===p.id)}catch{}
 const L=(h,a,t="ul")=>a?.length?`<h2>${h}</h2><${t}>${a.map(x=>`<li>${esc(x)}</li>`).join("")}</${t}>`:"";
 b.innerHTML=(p.img?`<img class="hero-img" src="${p.img}" alt="${esc(p.title)}">`:"")+`<h1>${esc(p.title)}</h1><p class="st">${esc(p.stack)} | <b class="pr">${pr(p)}</b></p><p>${esc(p.desc)}</p>`+L("Features",p.features)+(p.code?`<h2>Code preview</h2><pre class="code">${esc(p.code)}</pre>`:"")+L("How to use",p.steps,"ol")+L("What is included",p.includes)+`<p>Use of this code is covered by our <a href="/license.html">License</a>.</p><div class="row">${own?`<button data-dl="${p.id}">Download</button>`:`<button data-buy="${p.id}">${p.price?"Buy Now":"Download Free"}</button> <button data-add="${p.id}">Add to Cart</button>`}</div><p class="err" id="er"></p>`}
async function cartPage(){
 const box=$("#cartbox");if(!box)return;
 const P=await pj(),c=cart(),it=P.filter(p=>c.includes(p.id)),tot=it.reduce((a,p)=>a+p.price,0);
 if(!it.length){box.innerHTML="<p>Your cart is empty. <a href='/'>Browse products</a></p>";return}
 box.innerHTML=it.map(p=>`<div class="row"><span>${esc(p.title)}</span><span>${pr(p)} <a href="#" data-rm="${p.id}">Remove</a></span></div>`).join("")+`<div class="row"><b>Total</b><b>${tot?"₹"+tot:"Free"}</b></div><p><button id="pay">${tot?"Pay with Razorpay":"Get Free Download"}</button></p><p class="err" id="er"></p>`;
 $("#pay").onclick=async()=>{if(!tk())return authModal(cartPage);try{await buy(c,P)}catch(e){$("#er").textContent=e.message}}}
async function accPage(){
 const b=$("#acc");if(!b)return;
 if(!tk()){b.innerHTML="<p>Please login to see your account.</p>";return authModal(accPage)}
 try{const o=await api("/api/download",null,"GET");
  b.innerHTML=(location.search.includes("paid")?"<p><b>Done!</b> Your files are ready below.</p>":"")+`<div class="card"><h3>${esc(o.user.name||"Your account")}</h3><p>${esc(o.user.email)}</p></div><h2>My Downloads</h2>`+(o.items.length?o.items.map(p=>`<div class="row"><span>${esc(p.title)}</span><a href="#" data-dl="${p.id}">Download</a></div>`).join(""):"<p>Nothing here yet. <a href='/'>Browse products</a></p>")+"<h2>Order History</h2>"+(o.orders.length?`<div style="overflow-x:auto"><table><tr><th>Date</th><th>Items</th><th>Amount</th><th>Payment ID</th></tr>${o.orders.map(x=>`<tr><td>${new Date(x.at).toLocaleDateString()}</td><td>${esc(x.titles.join(", "))}</td><td>${x.amount?"₹"+x.amount/100:"Free"}</td><td>${esc(x.payment)}</td></tr>`).join("")}</table></div>`:"<p>No orders yet.</p>")
 }catch(e){b.textContent=e.message}}
document.addEventListener("click",async e=>{
 const t=e.target,d=t.dataset;
 if(d.add){const add=()=>{const c=cart();if(!c.includes(d.add))c.push(d.add);save(c);t.textContent="Added to cart"};tk()?add():authModal(add)}
 if(d.buy){const go=async()=>{try{await buy([d.buy],await pj())}catch(x){$("#er").textContent=x.message}};tk()?go():authModal(go)}
 if(d.rm){e.preventDefault();save(cart().filter(i=>i!==d.rm));cartPage()}
 if(d.dl){e.preventDefault();const r=await fetch("/api/download?id="+d.dl,{headers:{Authorization:"Bearer "+tk()}});if(!r.ok)return alert("Download failed. Contact support.");const a=document.createElement("a");a.href=URL.createObjectURL(await r.blob());a.download=d.dl+".zip";a.click()}
});
$("#auth").onclick=e=>{e.preventDefault();if(tk()){localStorage.removeItem("token");location.href="/"}else authModal()};
save(cart());paint();home();prodPage();cartPage();accPage();
