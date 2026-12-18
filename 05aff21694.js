
(()=>{
const ic=p=>'<svg viewBox="0 0 24 24">'+p+'</svg>';
const I={back:'<path d="M20 12H4m6-6-6 6 6 6"/>',home:'<path d="m4 11 8-7 8 7v9h-5v-5H9v5H4z"/>',search:'<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',plus:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/>',reel:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="m10 9 6 3.500-6 3.500zM3 8h18"/>',me:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.500 19c2-5 9-5 11 0"/>',grid:'<path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18"/>',play:'<path d="m7 4 13 8-13 8z"/>',tag:'<rect x="3" y="4" width="18" height="17" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7 21c1-7 9-7 10 0"/>',heart:'<path d="M12 20S3 15 3 8.500C3 4 9 3 12 7c3-4 9-3 9 1.500C21 15 12 20 12 20Z"/>',com:'<path d="M21 12a9 9 0 1 0-4 7.500l4 1.500-1.300-4A9 9 0 0 0 21 12Z"/>',send:'<path d="M3 4h18l-8 17-2-10zM11 11l10-7"/>',save:'<path d="M6 3h12v18l-6-5-6 5z"/>'};
const me0="/icon-192.png",pic=(k,w=300,h=300)=>"data:image/svg+xml;utf8,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 4 4%27%3E%3Crect width=%274%27 height=%274%27 fill=%27%23e5e8ef%27/%3E%3C/svg%3E";
const esc=t=>String(t).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const root=document.createElement("div");root.className="pf";root.hidden=true;document.body.appendChild(root);
let O=null,S={},view="profile",tab="g",cur=0,story=0,timer=0;
const b=(a,h,c="",v="")=>`<button type="button" data-p="${a}" data-v="${v}" class="${c}">${h}</button>`;
function draw(){P=O?O.posts:(window.jxMine||[]);
 const u=esc(S.handle||"moi");let body;
 if(view==="post")body=`<div class="pf-top">${b("profile",ic(I.back))}Publications</div><div class="pf-sc"><div class="pf-u"><img src="${(O?O.avatar:(window.jxAv||me0))}" alt="">${u}${b("more","⋮")}</div><img class="pf-photo" src="${src(cur,600,750)}" alt=""><div class="pf-act">${b("like",ic(I.heart))}${b("comment",ic(I.com))}${b("share",ic(I.send))}${b("save",ic(I.save))}</div><div class="pf-txt"><b class="pf-n">0 J’aime</b><br><b>${u}</b> Un petit moment à partager${coms()}</div></div>`;
 else body=`<div class="pf-top">${b("close",ic(I.back))}${u}${b("more","•••")}</div><div class="pf-sc"><div class="pf-head"><div class="pf-ring" data-p="story" data-v="0"><img src="${(O?O.avatar:(window.jxAv||me0))}" alt=""></div><p><b>${esc(S.name||"")}</b><br>${esc(S.bio||"Votre bio ici")}<br><a>${esc(S.site||"www.exemple.com")}</a></p><div class="pf-btns">${O?b("follow",O.following?"Abonné ⌄":"Suivre")+b("msg","Message")+b("share","Partager"):b("follow","Abonné ⌄")+b("msg","Message")+b("contact","Contact")+b("add",ic(I.me))}</div></div><div class="pf-hl">${O?"":b("new",'<span class="add">+</span>Story')}${[].map(i=>b("story",`<span><img src="${pic("hl"+i,100,100)}" alt=""></span>Story`,"",i)).join("")}</div><div class="pf-tabs">${[["g","grid"],["v","play"],["t","tag"]].map(([k,i])=>b("tab",ic(I[i]),tab===k?"on":"",k)).join("")}</div>${O&&!P.length?'<p style="text-align:center;color:#8a93a6;margin:34px 0">Aucune publication pour le moment.</p>':""}<div class="pf-grid">${Array.from({length:P.length},(_,i)=>`<img loading="lazy" data-p="post" data-v="${i}" src="${src(i)}" alt="Publication ${i+1}">`).join("")}</div></div>`;
 root.innerHTML=body;
}
function stop(){clearTimeout(timer);root.querySelector(".pf-st")?.remove()}
function show(n){stop();if(n>2)return;story=Math.max(0,n);
 const d=document.createElement("div");d.className="pf-st";d.style.backgroundImage=`url(${story===0&&St?St:pic("st"+story,600,1000)})`;
 d.innerHTML=`<div class="pf-bars">${[0,1,2].map(i=>`<i class="${i<=story?"on":""}"></i>`).join("")}</div><div class="pf-u"><img src="${(O?O.avatar:(window.jxAv||me0))}" alt="">${esc(S.handle||"moi")} <small>3 h</small>${b("more","•••")}<span data-p="stop" style="font-size:26px;cursor:pointer">×</span></div><div class="pf-tap" data-p="next"></div><form class="pf-send"><input placeholder="Envoyer un message">${b("like",ic(I.heart))}${b("share",ic(I.send))}</form>`;
 d.querySelector("form").onsubmit=e=>{e.preventDefault();e.target.reset();showToast("Message envoyé")};
 d.querySelector("input").onfocus=()=>clearTimeout(timer);
 root.appendChild(d);timer=setTimeout(()=>show(story+1),5000)}
const close=()=>{stop();root.hidden=true};
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
let P=get("pf-posts",[]),C=get("pf-com",{}),St=get("pf-story",""),mail=get("pf-mail",""),F=get("pf-follow",[]);
const src=(i,w,h)=>i<P.length?P[i]:pic(tab+(i-P.length),w,h),ck=()=>cur<P.length?"p"+(P.length-cur):tab+(cur-P.length);
const L=get("pf-likes",{}),liked=()=>{const h=root.querySelector('[data-p="like"]'),n=root.querySelector(".pf-n");if(view==="post"&&L[ck()]&&h){h.classList.add("on-like");if(n)n.textContent="132 J’aime"}};
new MutationObserver(liked).observe(root,{childList:true});
root.addEventListener("click",e=>{const h=e.target.closest('[data-p="like"]');if(h&&view==="post"&&!h.closest(".pf-st"))setTimeout(()=>{L[ck()]=h.classList.contains("on-like");put("pf-likes",L)})},true);
const coms=()=>(C[ck()]||[]).map(t=>`<br><b>${esc(S.handle||"moi")}</b> ${esc(t)}`).join("");
const sheet=h=>{clearTimeout(timer);root.querySelector(".pf-sh")?.remove();const d=document.createElement("div");d.className="pf-sh";d.innerHTML=`<div>${h}</div>`;d.onclick=e=>{if(e.target===d){e.stopPropagation();d.remove();if(root.querySelector(".pf-st"))show(story)}};root.appendChild(d);return d};
const link=()=>O?location.origin+"/lapage/"+encodeURIComponent(O.username):location.href.split("#")[0]+"#"+(S.handle||"moi");
const copy=async t=>{try{await navigator.clipboard.writeText(t);showToast("Lien copié")}catch{sheet(`<input readonly value="${esc(t)}">`)}};
function pick(kind){const i=document.createElement("input");i.type="file";i.accept="image/*";i.onchange=()=>{const file=i.files[0];if(!file)return;const img=new Image(),url=URL.createObjectURL(file);
 img.onload=()=>{const k=Math.min(1,900/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=img.width*k;c.height=img.height*k;c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);const data=c.toDataURL("image/jpeg",.8);let ok;
  if(kind==="story"){St=data;ok=put("pf-story",St)}else{P.unshift(data);ok=put("pf-posts",P);tab="g";view="profile"}draw();showToast(ok?(kind==="story"?"Story ajoutée":"Publication ajoutée"):"Ajoutée pour cette visite seulement (mémoire pleine)")};
 img.onerror=()=>showToast("Image illisible");img.src=url};i.click()}
function extra(a,el){
 if(a==="video"){root.querySelector(".pf-sh")?.remove();return jxVideo.pick()}
 const v=el.dataset.v;
 if(a==="share"){const st=!!el.closest(".pf-st");if(st)clearTimeout(timer);return jxShare({title:(O?"Profil de ":"Publication de ")+(S.handle||"moi"),text:O&&O.bio||"",image:(O?O.avatar:(window.jxAv||me0)),url:link()})}
 if(a==="shut")return root.querySelector(".pf-sh")?.remove();
 if(a==="new")return sheet(b("pick","Nouvelle publication","","post")+b("pick","Nouvelle story","","story")+b("video","Nouvelle vidéo"));
 if(a==="pick"){root.querySelector(".pf-sh").remove();return pick(v)}
 if(a==="more")return sheet(b("copy","Copier le lien")+(view==="post"&&cur<P.length?b("del","Supprimer la publication"):"")+(O?"":b("edit","Modifier le profil")));
 if(a==="copy"){root.querySelector(".pf-sh")?.remove();return copy(link())}
 if(a==="del"){P.splice(cur,1);put("pf-posts",P);view="profile";draw();return showToast("Publication supprimée")}
 if(a==="edit"){go("settings");return}
 if(a==="contact"){const d=sheet((mail?`<a href="mailto:${esc(mail)}">Envoyer un e-mail à ${esc(mail)}</a>`:"")+(S.loc?`<p>📍 ${esc(S.loc)}</p>`:"")+`<form><input type="email" required placeholder="Adresse e-mail de contact" value="${esc(mail)}"><button>Enregistrer</button></form>`);
  d.querySelector("form").onsubmit=e=>{e.preventDefault();mail=d.querySelector("input").value.trim();put("pf-mail",mail);d.remove();showToast("Contact enregistré")};return}
 if(a==="add")return sheet("<p>Suggestions</p>"+[].map(n=>b("sub",n+(F.includes(n)?" · Suivi":" · Suivre"),"",n)).join(""));
 if(a==="sub"){F=F.includes(v)?F.filter(n=>n!==v):[...F,v];put("pf-follow",F);el.textContent=v+(F.includes(v)?" · Suivi":" · Suivre");return}
 if(a==="comment"){const d=sheet('<form><input required maxlength="200" placeholder="Ajouter un commentaire"><button>Publier</button></form>');
  d.querySelector("form").onsubmit=e=>{e.preventDefault();const t=d.querySelector("input").value.trim();if(!t)return;(C[ck()]||=[]).push(t);put("pf-com",C);draw()};d.querySelector("input").focus()}
}
new MutationObserver(()=>{const on=!root.hidden;document.body.classList.toggle("jx-prof",on);document.querySelector(".m-btn.me")?.classList.toggle("on",on);document.querySelector('.m-btn[aria-label="Accueil"]')?.classList.toggle("on",!on)}).observe(root,{attributes:true,attributeFilter:["hidden"]});
addEventListener("click",e=>{if(!root.hidden&&e.target.closest(".left-sidebar")&&!e.target.closest(".m-btn.me"))close()},true);
const go=n=>{close();document.querySelector(`[data-nav="${n}"]`)?.click()};
root.onclick=e=>{const el=e.target.closest("[data-p]");if(!el)return;e.stopPropagation();const a=el.dataset.p,v=el.dataset.v;
 if(a==="close")close();else if(a==="home")go("news");else if(a==="msg"){if(O){jxApi("POST","/api/conversations/private",{userId:O.id}).then(c=>{window.jxWant=String((c&&(c.id||c._id||(c.conversation&&c.conversation.id)))||"");window.jxConvs=null;go("messages")}).catch(()=>go("messages"))}else go("messages")}else if(a==="search"){go("news");document.querySelector('.m-ico[aria-label="Rechercher"]')?.click()}
 else if(a==="profile"){stop();view="profile";draw()}else if(a==="tab"&&v==="v")jxVideo.home();else if(a==="tab"){tab=v;view="profile";draw()}else if(a==="post"){cur=+v;view="post";draw()}
 else if(a==="story")show(0);else if(a==="next")show(story+1);else if(a==="stop")stop();
 else if(a==="like"){const on=el.classList.toggle("on-like"),n=root.querySelector(".pf-n");if(n&&view==="post")n.textContent=(on?132:131)+" J’aime"}
 else if(a==="save")el.classList.toggle("saved");else if(a==="follow"){if(O){jxApi("POST","/api/follow/"+O.id).then(r=>{O.following=r.following;el.textContent=r.following?"Abonné ⌄":"Suivre"}).catch(x=>showToast((x&&x.message)||"Erreur"))}else el.textContent=el.textContent.startsWith("Abonné")?"Suivre":"Abonné ⌄"}
 else extra(a,el)};
addEventListener("click",e=>{if(!e.target.closest('.m-btn.me,.profile-copy,[data-account-action="profile"]'))return;e.stopImmediatePropagation();e.preventDefault();window.jxVideo?.close();
 O=null;try{S=JSON.parse(localStorage.getItem("jx-set"))||{}}catch{}view="profile";tab="g";draw();root.hidden=false},true);
window.jxPf={openUser(d){O=d;S={handle:d.username,name:d.name||d.username,bio:d.bio||"",loc:d.loc||"",site:""};window.jxVideo&&window.jxVideo.close&&window.jxVideo.close();view="profile";tab="g";draw();root.hidden=false}};Object.defineProperty(window,"jxPfUser",{get:()=>O&&!root.hidden?O.username:null});
})();
