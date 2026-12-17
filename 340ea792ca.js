
(()=>{
const $=q=>document.querySelector(q),sc=$("#feedScroll");if(!sc)return;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const esc=t=>String(t).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const S=load("jx-set",{priv:false,push:false,snd:true,off:{},blocked:[],name:"Alexandra Borke",handle:"alexsunshine",bio:"",loc:"",site:""});
const keep=()=>save("jx-set",S);
const TYPES={like:"J’aime",comment:"Commentaires",follow:"Nouveaux abonnés",mention:"Mentions",msg:"Messages",story:"Réactions aux stories",share:"Partages",invite:"Invitations"};
const H=36e5,now=Date.now();
const seed=[["like","Laura Fisher","women/68","a aimé votre publication",.2],["comment","Sam Brown","men/32","a commenté : « Superbe ! »",1],["follow","Diego Voss","men/15","s’est abonné à vous",3],["mention","Roger Miller","men/12","vous a mentionnée",26],["msg","Laura Fisher","women/68","vous a envoyé un message",30],["story","Sam Brown","men/32","a réagi à votre story",80],["share","Diego Voss","men/15","a partagé votre publication",200],["invite","Sam Brown","men/32","vous a invitée à rejoindre <b>Studio Créatif</b>",4]];
let N=load("jx-notifs2",null)||seed.map(([t,w,a,x,h],i)=>({id:i,t,w,a,x:t==="comment"?"a commenté votre publication":x,q:t==="comment"?"Superbe ! J’aimerais bien savoir comment vous avez créé cet effet.":"",at:now-h*H,u:i<3||t==="invite"})).sort((a,b)=>b.at-a.at);
const vis=()=>N.filter(n=>!S.off[n.t]&&!S.blocked.includes(n.w));
const page=document.createElement("section");page.className="jx-page";sc.appendChild(page);
let view="",tab="all",menu=null;
const navBtn=document.createElement("button");navBtn.type="button";navBtn.className="nav-link";navBtn.dataset.nav="notifications";
navBtn.innerHTML='<svg class="icon"><use href="#i-bell"></use></svg><span class="nav-label">Notifications</span><span class="nav-count"></span>';
$('.sidebar-nav').insertBefore(navBtn,$('[data-nav="photos"]'));
const badge=()=>{const c=vis().filter(n=>n.u).length,b=navBtn.querySelector(".nav-count");b.textContent=c;b.hidden=!c;const d=$(".m-ico .m-dot");if(d)d.hidden=!c};
const btn=(a,l,c="",v="")=>`<button type="button" class="jx-b ${c}" data-j="${a}" data-v="${v}">${l}</button>`;
const tog=(k,l,d,on)=>`<label class="jx-row"><span>${l}<small>${d}</small></span><input type="checkbox" data-k="${k}" ${on?"checked":""}></label>`;
const ago=t=>{const h=(Date.now()-t)/H;return h<1?"à l’instant":h<24?`il y a ${h|0} h`:`il y a ${h/24|0} j`};
function notifs(){
 const all=vis(),l=all.filter(n=>tab==="all"||n.t===tab);
 const when=t=>{const d=new Date(t),j=d.toLocaleDateString("fr-FR",{weekday:"long"});return j[0].toUpperCase()+j.slice(1)+" "+d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})};
 const h=l.map(n=>`<div class="jn-row ${menu===n.id?"sel":""}" data-j="menu" data-v="${n.id}"><span class="jn-av"><img src="https://randomuser.me/api/portraits/${n.a}.jpg" alt="">${n.t==="like"?"<i>♥</i>":""}</span><div class="jn-body">${n.u?'<em class="jn-dot"></em>':""}<p><b>@${esc(n.w.toLowerCase().replace(/ /g,"_"))}</b> ${n.x}</p><div class="jn-time"><span>${when(n.at)}</span><span>${ago(n.at)}</span></div>${n.q?`<blockquote>${esc(n.q)}</blockquote>`:""}${n.t==="invite"?`<div class="jn-act">${n.r?`<small>${n.r}</small>`:btn("no","Refuser","",n.id)+btn("yes","Accepter","on",n.id)}</div>`:""}${menu===n.id?`<div class="jn-act">${n.t==="follow"?btn("follow",n.f?"Abonné":"Suivre en retour","",n.id):n.t==="msg"?btn("msg","Répondre"):""}${btn("read",n.u?"Lue":"Non lue","",n.id)}${btn("mute","Désactiver ce type","",n.t)}${btn("del","Supprimer","red",n.id)}</div>`:""}</div></div>`).join("");
 const tabs=[["all","Tout"],["mention","Mentions"],["follow","Abonnés"],["invite","Invitations"]].map(([k,t])=>btn("tab",`${t} <i>${k==="all"?all.length:all.filter(n=>n.t===k).length}</i>`,tab===k?"on":"",k)).join("");
 return `<header><h1>Vos notifications</h1>${btn("all","✓✓ Tout marquer comme lu","jn-all")}</header><div class="jn-tabs">${tabs}</div>${h||'<p class="jn-empty">Aucune notification ici.</p>'}<div class="jn-foot">${btn("prefs","Préférences")}</div>`}
function settings(){
 const f=(k,l,max)=>`<label class="jx-field">${l}<input id="jx-${k}" maxlength="${max}" value="${esc(S[k])}"></label>`;
 return `<header><h1>Paramètres</h1></header><div class="jx-hero"><img src="https://randomuser.me/api/portraits/women/44.jpg" alt=""><span><b>${esc(S.name)}</b>@${esc(S.handle)}</span></div><h4>Mon compte</h4><div class="jx-card">${f("name","Nom",40)}${f("handle","Nom d’utilisateur",24)}<label class="jx-field">Bio<textarea id="jx-bio" maxlength="150" rows="3">${esc(S.bio)}</textarea></label>${f("loc","Lieu",40)}${f("site","Site web",100)}<div class="jx-row"><span></span>${btn("save","Enregistrer","on")}</div></div>
<h4>Confidentialité et alertes</h4><div class="jx-card">${tog("priv","Compte privé","Seuls vos abonnés voient vos publications",S.priv)}${tog("push","Notifications push","Autorisation du navigateur",S.push)}${tog("snd","Sons","Petit son quand vous aimez",S.snd)}<div class="jx-row"><span>Préférences de notification</span>${btn("prefs","Ouvrir")}</div></div>
<h4>Comptes bloqués</h4><div class="jx-card">${S.blocked.map((w,i)=>`<div class="jx-row"><span>${esc(w)}</span>${btn("unblock","Débloquer","",i)}</div>`).join("")||'<div class="jx-row">Aucun compte bloqué.</div>'}<label class="jx-field">Bloquer un compte<input id="jx-block" placeholder="Nom exact" maxlength="40"></label><div class="jx-row"><span></span>${btn("block","Bloquer","red")}</div></div>
<div class="jx-card"><div class="jx-row"><span>Session</span>${btn("out","Se déconnecter","red")}</div></div>`}
const prefs=()=>`<header><h1>Préférences</h1>${btn("done","Terminé","on")}</header><div class="jx-card">${Object.entries(TYPES).map(([k,l])=>tog("t-"+k,l,"Recevoir ces notifications",!S.off[k])).join("")}</div>`;
const draw=()=>{page.classList.toggle("jx-n",view==="notifications");page.classList.toggle("jx-s",view!=="notifications");page.innerHTML=view==="notifications"?notifs():view==="settings"?settings():prefs();badge()};
const mark=()=>document.querySelectorAll("[data-nav]").forEach(x=>x.classList.toggle("is-active",x.dataset.nav===view));
function open(v){$('[data-nav="news"]').click();view=v;sc.classList.add("jx-on");draw();sc.scrollTop=0;setTimeout(mark,20)}
const close=()=>{view="";sc.classList.remove("jx-on")};
const identity=()=>{[".account-menu-heading strong",".profile-copy strong"].forEach(q=>{const e=$(q);if(e)e.textContent=S.name});[".account-menu-heading span",".profile-copy span"].forEach(q=>{const e=$(q);if(e)e.textContent="@"+S.handle})};
addEventListener("click",e=>{
 const t=e.target.closest('[data-nav="settings"],[data-nav="notifications"],[data-account-action="settings"],.m-ico[aria-label="Notifications"]');
 if(t){e.stopImmediatePropagation();e.preventDefault();const m=$("#accountMenu");if(m)m.hidden=true;open(t.matches('[data-nav="notifications"],.m-ico')?"notifications":"settings");return}
 if(e.target.closest('[data-nav],.brand-area'))close()},true);
const back=document.createElement("button");back.type="button";back.className="jx-back";back.textContent="‹ Accueil";back.onclick=()=>$('[data-nav="news"]').click();document.body.appendChild(back);
page.addEventListener("click",e=>{const el=e.target.closest("[data-j]");if(!el)return;e.stopPropagation();
 const a=el.dataset.j,v=el.dataset.v,n=N.find(x=>x.id==v);
 if(a==="tab")tab=v;else if(a==="all")N.forEach(x=>x.u=false);else if(a==="prefs")view="prefs";else if(a==="done")view="notifications";
 else if(a==="yes"||a==="no"){n.r=a==="yes"?"Invitation acceptée":"Invitation refusée";n.u=false}else if(a==="open")n.u=false;else if(a==="follow"){n.f=!n.f;n.u=false}else if(a==="menu"){menu=menu==v?null:+v;n.u=false}
 else if(a==="read"){n.u=!n.u;menu=null}else if(a==="del")N=N.filter(x=>x!==n);else if(a==="mute")S.off[v]=true;
 else if(a==="msg"){$('[data-nav="messages"]').click();return}
 else if(a==="unblock")S.blocked.splice(+v,1);
 else if(a==="block"){const w=$("#jx-block").value.trim();if(!w)return showToast("Écrivez un nom à bloquer");if(!S.blocked.includes(w))S.blocked.push(w)}
 else if(a==="out"){$('[data-account-action="logout"]').click();return}
 else if(a==="save"){const g=k=>$("#jx-"+k).value.trim(),name=g("name"),handle=g("handle").replace(/^@/,"").toLowerCase(),site=g("site");
  if(name.length<2)return showToast("Nom : 2 caractères minimum");
  if(!/^[a-z0-9_.]{3,24}$/.test(handle))return showToast("Pseudo : 3 à 24 lettres, chiffres, _ ou .");
  if(site&&!/^https:\/\/\S+\.\S{2,}$/.test(site))return showToast("Le site doit commencer par https://");
  Object.assign(S,{name,handle,site,bio:g("bio"),loc:g("loc")});identity();showToast("Profil mis à jour")}
 keep();save("jx-notifs2",N);draw()});
page.addEventListener("change",async e=>{const k=e.target.dataset.k;if(!k)return;let on=e.target.checked;
 if(k.startsWith("t-"))S.off[k.slice(2)]=!on;else{if(k==="push"&&on){on="Notification" in window&&await Notification.requestPermission()==="granted";e.target.checked=on;if(!on)showToast("Notifications refusées par le navigateur")}S[k]=on}
 keep();badge()});
/* animation J’aime */
let ac;
document.addEventListener("click",e=>{const b=e.target.closest('[data-post-action="like"]');if(!b)return;
 setTimeout(()=>{if(!b.closest(".post-card").classList.contains("is-liked"))return;
  if(S.snd)try{ac=ac||new AudioContext();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(520,t);o.frequency.exponentialRampToValueAtTime(1040,t+.1);g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);o.connect(g).connect(ac.destination);o.start();o.stop(t+.16)}catch{}
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const ic=b.querySelector("svg")||b,r=ic.getBoundingClientRect();
  ic.animate([{transform:"scale(1)"},{transform:"scale(.6) rotate(-18deg)"},{transform:"scale(1.6) rotate(-10deg)"},{transform:"scale(1)"}],{duration:520,easing:"ease-out"});
  const x=document.createElement("div");x.className="jx-burst";x.style.left=r.left+r.width/2+"px";x.style.top=r.top+r.height/2+"px";x.innerHTML="<b></b>";document.body.appendChild(x);
  x.firstChild.animate([{transform:"scale(.2)",opacity:1},{transform:"scale(1.5)",opacity:0}],{duration:450,fill:"forwards"});
  for(let i=0;i<10;i++){const d=document.createElement("i"),a=i*Math.PI/5;d.style.background=["#ef4565","#2177ed","#ffb020"][i%3];x.appendChild(d);
   d.animate([{transform:"translate(0,0) scale(1)"},{transform:`translate(${Math.cos(a)*32}px,${Math.sin(a)*32}px) scale(0)`}],{duration:600,easing:"cubic-bezier(.2,.7,.3,1)",fill:"forwards"})}
  setTimeout(()=>x.remove(),650)})},true);
identity();badge();
})();
