'use strict';
// Relie le nouveau design aux API existantes, sans modifier son apparence.
(() => {
const q = (s) => document.querySelector(s);
const api = async (method, url, body) => {
  const r = await fetch(url, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(d?.error || 'Erreur ' + r.status), { status: r.status });
  return d;
};
const say = (e) => window.showToast?.(e.message || e);
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const svg = (t) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><rect width="100%" height="100%" fill="#2457d6"/><text x="300" y="450" fill="#fff" font-size="34" font-family="sans-serif" text-anchor="middle">${esc(String(t || '').slice(0, 40))}</text></svg>`);
const av = (u) => u?.avatarUrl || 'jxav:' + encodeURIComponent(u?.username || '?'); // sans photo : avatar animé généré (jex-extras.js)
const hm = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
let me = null;

/* ---- connexion ---- */
const form = q('#jx-form');
addEventListener('submit', async (e) => {
  if (e.target !== form) return;
  if (form.dataset.pass) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const username = q('#jx-user').value.trim(), password = q('#jx-pass').value;
  const signup = /inscri/i.test(q('#jx-go').textContent);
  try {
    if (signup && password !== q('#jx-pass2').value) throw new Error('Les mots de passe ne correspondent pas.');
    await api('POST', signup ? '/api/auth/register' : '/api/auth/login', { username, password });
    if (signup) { // le parcours d’accueil du design (choix du compagnon) continue normalement
      localStorage.removeItem('jx_users'); form.dataset.pass = '1'; await form.onsubmit({ preventDefault() {} }); delete form.dataset.pass;
      try { const l = JSON.parse(localStorage.jx_comp); if (l?.k) api('PUT', '/api/me/profile', { comp: l }).catch(() => {}); } catch {}
    } else {
      // le compagnon choisi est rattaché au COMPTE (plus au navigateur) : on le restaure avant de recharger
      const pr = await api('GET', '/api/me/profile').catch(() => null);
      let loc = null; try { loc = JSON.parse(localStorage.jx_comp); } catch {}
      const comp = pr?.comp?.k ? { k: pr.comp.k, n: pr.comp.n } : (loc?.k ? loc : { k: 'lapin', n: 'Lapin' }); // jamais de page avatar à la connexion
      localStorage.jx_comp = JSON.stringify(comp);
      if (!pr?.comp?.k) await api('PUT', '/api/me/profile', { comp }).catch(() => {});
      sessionStorage.jx_ok = '1'; location.reload();
    }
  } catch (err) { q('#jx-err').textContent = err.message; }
}, true);

/* ---- fil ---- */
function card(p) {
  const el = createPostCard({ author: p.author?.username, avatar: av(p.author), text: [p.content, p.description].filter(Boolean).join(' '), images: p.mediaType === 'image' ? [p.mediaUrl] : [], time: new Date(p.createdAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) });
  el.dataset.id = p.id; el.querySelectorAll('.like-total').forEach((x) => { x.textContent = p.likesCount || 0; }); el.querySelectorAll('.post-action[data-post-action="like"]').forEach((x) => x.classList.toggle('is-liked', !!p.likedByMe)); el.classList.toggle('is-liked', !!p.likedByMe);
  const links = `${p.mediaType !== 'image' ? p.mediaUrl || '' : ''} ${p.content || ''}`;
  const yt = /(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(links), vm = /vimeo\.com\/(\d+)/.exec(links);
  if (yt || vm) { const f = document.createElement('iframe'); f.src = yt ? 'https://www.youtube-nocookie.com/embed/' + yt[1] : 'https://player.vimeo.com/video/' + vm[1]; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.loading = 'lazy'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.style.cssText = 'display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:12px;margin:8px 0'; (el.querySelector('p') || el.firstElementChild).after(f); }
  else if (p.mediaType === 'video' && p.mediaUrl) { const v = document.createElement('video'); v.src = p.mediaUrl; v.controls = true; v.playsInline = true; v.style.width = '100%'; el.querySelector('p')?.after(v); }
  else if (p.mediaUrl && p.mediaType !== 'image') { const a = document.createElement('a'); a.href = p.mediaUrl; a.target = '_blank'; a.rel = 'noopener'; a.textContent = p.mediaUrl; el.querySelector('p')?.after(a); }
  return el;
}
let feedSkip = 0, feedBusy = false, feedEnd = false;
async function feed() {
  const list = await api('GET', '/api/posts?limit=20'), box = q('#feedContent');
  box.querySelectorAll('.post-card').forEach((c) => c.remove());
  list.forEach((p) => box.appendChild(card(p)));
  feedSkip = list.length; feedEnd = list.length < 20;
}
async function feedMore() { // défilement infini : la suite arrive avant d'atteindre le bas
  if (feedBusy || feedEnd) return; feedBusy = true;
  try { const l = await api('GET', '/api/posts?limit=20&skip=' + feedSkip), box = q('#feedContent'); l.forEach((p) => box.appendChild(card(p))); feedSkip += l.length; if (l.length < 20) feedEnd = true; } catch { /* réessai au prochain scroll */ }
  feedBusy = false;
}
addEventListener('scroll', (e) => { const t = e.target; if (t && t.id === 'feedScroll' && t.scrollTop + t.clientHeight > t.scrollHeight - 1000) feedMore(); }, true);
function setLike(card, liked, count) {
  card.classList.toggle('is-liked', !!liked);
  card.querySelectorAll('[data-post-action="like"]').forEach((x) => x.classList.toggle('is-liked', !!liked));
  if (typeof count === 'number') card.querySelectorAll('.like-total').forEach((x) => { x.textContent = count; });
}
window.jxSetLike = (id, count) => document.querySelectorAll(`.post-card[data-id="${CSS.escape(String(id))}"]`).forEach((c) => setLike(c, c.classList.contains('is-liked'), count));
addEventListener('click', (e) => {
  const b = e.target.closest('[data-post-action="like"]'), card = b?.closest('.post-card'), id = card?.dataset.id;
  if (!id) return;
  // l’affichage immédiat vient du design ; on le remplace ensuite par la vraie valeur du serveur
  api('POST', `/api/posts/${id}/like`).then((r) => { if (r) setLike(card, r.liked, r.likesCount); }).catch((err) => { say(err); feed().catch(() => {}); });
}, true);
addEventListener('submit', async (e) => {
  if (!['createPostForm', 'inlineComposer'].includes(e.target.id)) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const field = e.target.id === 'inlineComposer' ? q('#inlinePostText') : q('#modalPostText');
  const content = field.value.trim(); if (!content) return;
  try { await api('POST', '/api/posts', { content, mediaType: 'none' }); field.value = ''; if (e.target.id === 'createPostForm') closeModal(); await feed(); } catch (err) { say(err); }
}, true);

/* ---- stories (accueil et profil : le même lecteur) ---- */
async function loadStories() {
  const groups = await api('GET', '/api/stories');
  const list = groups.flatMap((g) => g.stories.map((s) => ({ id: s.id, name: g.author?.username, uid: g.author?.id, own: String(g.author?.id) === String(me.id), avatar: av(g.author), image: s.mediaType === 'image' && s.mediaUrl ? s.mediaUrl : svg(s.content || s.mediaUrl) })));
  // les 4 images Pinterest s'ouvrent comme n'importe quelle story (plus d'onglet externe)
  (window.jxBoxes || []).forEach((b) => list.push({ id: 'box-' + b.label, name: b.label, avatar: 'jxav:' + encodeURIComponent(b.label), image: b.img }));
  stories.splice(0, stories.length, ...list); renderStories();
}
{ // bouton « Supprimer » sur ses propres stories
  const del = document.createElement('button'); del.id = 'storyDelete'; del.type = 'button'; del.textContent = 'Supprimer ma story'; del.hidden = true;
  q('.story-stage').appendChild(del);
  const sync = () => { const s = stories[activeStory]; del.hidden = !(s && s.own); };
  const o = window.openStory; window.openStory = function (i) { o(i); sync(); };
  del.addEventListener('click', async (e) => {
    e.stopPropagation(); const s = stories[activeStory]; if (!s?.own || !confirm('Supprimer cette story ?')) return;
    try { await api('DELETE', '/api/stories/' + s.id); closeStory(); await loadStories(); } catch (err) { say(err); }
  });
}
/* ---- profil d'un utilisateur (clic sur un nom ou une photo) ---- */
async function openUserProfile(name) {
  name = String(name || '').trim().replace(/^@/, ''); if (!name || /^(Moi|You)$/i.test(name) || name === me.username) return name === me.username ? document.querySelector('.profile-copy,.m-btn.me')?.click() : undefined;
  try {
    const p = await api('GET', '/api/profile/u/' + encodeURIComponent(name));
    let posts = []; try { posts = await api('GET', '/api/posts/user/' + p.id + '?limit=30'); } catch {}
    if (window.jxPf) { window.jxPf.openUser({ id: p.id, username: p.username, name: p.name || p.username, bio: p.bio || '', loc: p.loc || '', avatar: av(p), posts: posts.filter((x) => x.mediaType === 'image' && x.mediaUrl).map((x) => x.mediaUrl), following: !!p.following }); return; }
    const st = p.stats || {}, esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
    const imgs = posts.filter((x) => x.mediaType === 'image' && x.mediaUrl).map((x) => '<img src="' + esc(x.mediaUrl) + '" alt="" loading="lazy">').join('');
    modalShell('Profil', '<div class="jx-up"><img class="up-av" src="' + esc(av(p)) + '" alt="' + esc(p.username) + '"><h3 style="margin:10px 0 2px">' + esc(p.name || p.username) + '</h3><div style="color:#778">@' + esc(p.username) + '</div>' + (p.bio ? '<p>' + esc(p.bio) + '</p>' : '') + (p.loc ? '<div style="color:#778;font-size:13px">' + esc(p.loc) + '</div>' : '') +
      '<div class="up-stats"><span><b>' + (st.posts ?? posts.length) + '</b>publications</span><span><b>' + (st.followers ?? 0) + '</b>abonnés</span><span><b>' + (st.following ?? 0) + '</b>abonnements</span></div>' +
      '<div class="up-btns"><button class="primary-button" type="button" id="upFollow">' + (p.following ? 'Abonné' : 'Suivre') + '</button></div>' + (imgs ? '<div class="up-grid">' + imgs + '</div>' : '<p style="color:#99a;font-size:13px">Aucune photo pour le moment.</p>') + '</div>');
    const fb = document.getElementById('upFollow');
    if (fb) fb.onclick = async () => { try { const r = await api('POST', '/api/follow/' + p.id); fb.textContent = r.following ? 'Abonné' : 'Suivre'; } catch (err) { say(err); } };
  } catch (err) { say(err); }
}
window.jxProfile = (n) => openUserProfile(n);
addEventListener('click', (e) => {
  let name = null;
  const pa = e.target.closest('.post-head .avatar, .post-head .jx-av, .post-author');
  const jn = e.target.closest('.jn-av, .jn-body b');
  const ct = e.target.closest('.contact-row .avatar, .contact-row .jx-av, .request-row .avatar, .request-row .jx-av, .request-row strong, .comment .avatar, .comment .jx-av, .comment strong');
  const sv = e.target.closest('#storyViewerAvatar, #storyViewerName');
  if (jn) name = jn.closest('.jn-row')?.querySelector('.jn-body b')?.textContent;
  else if (pa) name = pa.closest('.post-head')?.querySelector('.post-author strong')?.textContent;
  else if (ct) { const row = ct.closest('.contact-row, .request-row, .comment'); name = row?.dataset.contactName || row?.querySelector('strong')?.textContent; }
  else if (sv) { const s = stories[activeStory]; if (s?.uid) { name = s.name; closeStory(); } }
  if (!name) return;
  e.preventDefault(); e.stopPropagation(); openUserProfile(name);
}, true);
addEventListener('click', (e) => {
  if (!e.target.closest('.pf [data-p="story"]')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const i = stories.findIndex((s) => s.name === (window.jxPfUser || me.username));
  if (i < 0) return say('Aucune story pour le moment');
  q('#storyViewer').style.zIndex = '200'; openStory(i);
}, true);

/* ---- messages ---- */
let frame = null;
const inFrame = `(()=>{const api=parent.jxApi,me=parent.jxMe();
 const mine=m=>String(m.senderId)===String(me.id)||(m.sender&&m.sender.username===me.username);
 const map=m=>{const t=m.type==='deleted'?'Message supprimé':m.type==='expired'?'Message expiré':(m.content||(m.type==='image'||m.type==='sticker'?'':m.url)||'');const o={id:m.id,sender:mine(m)?'You':(m.sender&&m.sender.username)||'',own:mine(m),text:t,time:parent.jxHm(m.createdAt),at:new Date(m.createdAt).getTime()||0};if((m.type==='image'||m.type==='sticker')&&m.url)o.photos=[m.url];if(m.type==='sticker')o.sticker=true;o.reactions=(m.reactions||[]).map(r=>({me:String(r.userId&&r.userId._id||r.userId)===String(me.id),t:r.type}));return o};
 const paint=renderConversation,send=sendMessage,done=new Set();const sty=document.createElement('style');sty.textContent='@keyframes jxsh{to{background-position:-200% 0}}.jx-sk-msgs{padding:18px}.jx-b{display:block;height:38px;margin:14px 0;border-radius:18px;background:linear-gradient(90deg,#e8ecf5 25%,#f4f6fb 50%,#e8ecf5 75%) 0 0/200% 100%;animation:jxsh 1.2s linear infinite}.jx-b.r{margin-left:auto}.jx-msg-err{text-align:center;color:#888;margin:30px}.jx-msg-err button{display:block;margin:12px auto 0;padding:9px 18px;border:0;border-radius:99px;background:#2177ed;color:#fff;font-size:14px;cursor:pointer}';document.head.appendChild(sty);const FK=/randomuser|unsplash|pexels|picsum/,bl=()=>document.querySelectorAll('img').forEach(i=>{if(FK.test(i.src))i.src='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='});new MutationObserver(bl).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});bl();
 const stream=()=>document.querySelector('.message-stream'),SK='<div class=jx-sk-msgs>'+[0,1,0,1,0].map((r,n)=>'<i class="jx-b '+(r?'r':'')+'" style="width:'+(40+n*9)+'%"></i>').join('')+'</div>';
 const NONE=()=>({id:'none',name:'Aucune discussion',status:'',initials:'',isGroup:false,time:'',preview:'',unread:false,messages:[]});
 async function load(id){if(id==='none')return;const st=stream();if(st)st.innerHTML=SK;let l;try{l=await api('GET','/api/conversations/'+id+'/messages?limit=50')}catch(e){done.delete(id);const s2=stream();if(s2){s2.innerHTML='<div class="jx-msg-err">Impossible de charger les messages ('+(e.message||'erreur')+')<button type="button">Réessayer</button></div>';s2.querySelector('button').onclick=()=>load(id)}return}const c=chats.find(x=>x.id===id);if(!c)return;c.messages=(Array.isArray(l)?l:l.messages||[]).filter(m=>m.type!=='expired'&&m.type!=='deleted'&&!m.expired&&!m.deleted).map(map).sort((a,b)=>a.at-b.at);done.add(id);if(currentChat()===c)paint();api('POST','/api/conversations/'+id+'/seen').catch(()=>{});c.unread=false;renderChats()}
 renderConversation=function(k){paint(k);const c=currentChat();if(c&&!done.has(c.id))load(c.id)};
 sendMessage=function(t){t=t.trim();if(!t)return;const c=currentChat();if(c.id==='none'){showToast('Ouvrez une discussion depuis la page Personnes.','info');return}api('POST','/api/conversations/'+c.id+'/messages',{content:t,type:'text',clientId:'n'+Date.now()+Math.random().toString(36).slice(2,8)}).then(r=>{send(t);const mm=r&&(r.message||r),L=c.messages[c.messages.length-1];if(L&&mm&&mm.id){L.id=mm.id;const rows=document.querySelectorAll('.message-row');if(rows.length)rows[rows.length-1].dataset.mid=mm.id}c.preview=t;c.time=parent.jxHm(Date.now());renderChats()}).catch(e=>showToast(e.message,'info'))};
 (()=>{const e=document.getElementById('currentChatStatus'),d=document.querySelector('.status-dot');if(!e||!d)return;const f=()=>{d.style.display=/^(En ligne|Active now)$/.test(e.textContent.trim())?'':'none'};new MutationObserver(f).observe(e,{childList:true,characterData:true,subtree:true});f()})();document.addEventListener('click',e=>{const t=e.target.closest('#headerAvatar,#currentChatName,.message-row:not(.own) .avatar,.message-row:not(.own) .message-meta strong,.participant-row');if(!t)return;let n='';const row=t.closest('.message-row');if(row)n=(row.querySelector('.message-meta strong')||{}).textContent||'';else{const c=currentChat();n=t.dataset&&t.dataset.personName||(c&&!c.isGroup?c.uname:'')}if(!n||n==='You')return;e.preventDefault();e.stopPropagation();parent.jxProfile&&parent.jxProfile(n)},true);window.jxPresence=(u,on)=>{let hit=false;chats.forEach(c=>{if(!c.isGroup&&c.uname===u){c.status=on?'En ligne':'Hors ligne';hit=true}});if(!hit)return;renderChats();const c=currentChat();if(c&&c.uname===u){const e=document.getElementById('currentChatStatus');if(e)e.textContent=c.status;window.jxDot&&window.jxDot()}};window.jxIncoming=m=>{const id=String(m.conversationId),c=chats.find(x=>x.id===id);if(!c)return sync();if(m.sender&&m.sender.username===me.username)return;if(done.has(id)||c===currentChat()){c.messages.push(map(m))}c.preview=m.content||'';c.time=parent.jxHm(m.createdAt||Date.now());if(c!==currentChat())c.unread=true;renderChats();if(c===currentChat()){paint(true);api('POST','/api/conversations/'+id+'/seen').catch(()=>{})}};
 async function sync(tries){tries=tries||0;let l=null;try{l=await(parent.jxConvs||api('GET','/api/conversations'))}catch(e){}parent.jxConvs=null;
  if(!Array.isArray(l)){if(tries<3)return setTimeout(()=>sync(tries+1),1200*(tries+1));l=[]}
  const keep=activeChatId;
  if(!l.length){chats.splice(0,chats.length,NONE());activeChatId='none';renderChats();paint();window.jxSkOff&&window.jxSkOff();return}
  chats.splice(0,chats.length,...l.map(c=>{const o=c.otherUser||(c.members||[]).find(m=>String(m.id)!==String(me.id))||{};return{id:String(c.id||c._id),name:c.name||o.username||'Discussion',avatar:c.type==='group'?'':(o.avatarUrl||(o.username?'jxav:'+encodeURIComponent(o.username):'')),status:c.type==='group'?(c.members||[]).length+' membres':(o.isOnline?'En ligne':'Hors ligne'),initials:(c.name||o.username||'?').slice(0,2).toUpperCase(),uname:o.username||'',isGroup:c.type==='group',time:c.lastMessage&&c.lastMessage.createdAt?parent.jxHm(c.lastMessage.createdAt):'',preview:c.lastMessage&&c.lastMessage.content||'',unread:c.unreadCount>0,messages:[]}}));
  done.clear();const w=parent.jxWant;parent.jxWant=null;activeChatId=chats.some(c=>c.id===w)?w:(chats.some(c=>c.id===keep)?keep:chats[0].id);renderChats();renderConversation();window.jxSkOff&&window.jxSkOff()}
 (()=>{const l=document.getElementById('chatList');if(!l||!l.parentNode)return;const st=document.createElement('style');st.textContent='@keyframes jxs{to{background-position:-200% 0}}.jx-ms{display:flex;gap:10px;align-items:center;padding:10px 6px}.jx-ms i{width:40px;height:40px;border-radius:50%;flex:none}.jx-ms b{display:block;height:11px;border-radius:6px;margin:6px 0;width:70%}.jx-ms i,.jx-ms b{background:linear-gradient(90deg,#e8ecf5 25%,#f4f6fb 50%,#e8ecf5 75%) 0 0/200% 100%;animation:jxs .9s linear infinite}.jx-ms b+b{width:45%}';document.head.appendChild(st);const k=document.createElement('div');k.id='jxSk';k.innerHTML=Array(8).join('<div class="jx-ms"><i></i><div style="flex:1"><b></b><b></b></div></div>');l.parentNode.insertBefore(k,l);l.style.display='none';window.jxSkOff=()=>{const e=document.getElementById('jxSk');if(e)e.remove();l.style.display=''};setTimeout(()=>window.jxSkOff(),6000)})();

 const STK=['https://i.pinimg.com/736x/0f/09/ff/0f09ff183c99ba379f80e0acd1203064.jpg','https://i.pinimg.com/736x/cc/1f/b5/cc1fb5ab3e35af2c24f20797998b3d63.jpg','https://i.pinimg.com/736x/eb/74/55/eb74551ba45245864c91715c760f1947.jpg','https://i.pinimg.com/1200x/10/d7/7b/10d77ba986861bb4db06e2d880ffa116.jpg','https://i.pinimg.com/736x/eb/92/96/eb9296056777acd3f761911e1f909aee.jpg','https://i.pinimg.com/736x/40/ec/a3/40eca3d466642552488aba862d87aedf.jpg','https://i.pinimg.com/736x/07/96/b7/0796b728b66f3b4d6ba3a758874174f3.jpg','https://i.pinimg.com/736x/3c/83/d9/3c83d90757762062136b01956692e419.jpg','https://i.pinimg.com/1200x/1c/46/27/1c46271ee445e668d5083140bb087e3d.jpg','https://i.pinimg.com/736x/ea/8e/d0/ea8ed0f1c726f559517d3204459f5e00.jpg','https://i.pinimg.com/736x/ec/6a/e8/ec6ae857e3ebf16fd618c0d93a3ecb24.jpg','https://i.pinimg.com/736x/b3/6d/58/b36d585344e5447b539354c14d1e687e.jpg','https://i.pinimg.com/736x/f5/e9/53/f5e95356af721175ce2b400f52c52c45.jpg','https://i.pinimg.com/736x/8f/37/62/8f3762a7628589f6bed25ac988ad9d93.jpg','https://i.pinimg.com/736x/9f/cd/13/9fcd13626f39bace5fb226f3a0928a55.jpg','https://i.pinimg.com/736x/ec/4d/23/ec4d235ed3c5c29520435967e112756e.jpg','https://i.pinimg.com/736x/bc/98/0a/bc980a481be06b58cf992df8abcf03bd.jpg','https://i.pinimg.com/736x/e1/82/fe/e182fe6bc58a4d6e87959b1820830675.jpg','https://i.pinimg.com/736x/c3/64/31/c364315df829d39ef8da0604a3478c46.jpg','https://i.pinimg.com/736x/b9/15/81/b91581dafa7698da6f4ad6c293859659.jpg','https://i.pinimg.com/736x/f5/53/0a/f5530acce8c95fe8ac07417c2ec281f4.jpg','https://i.pinimg.com/736x/f5/e3/0c/f5e30c2747cc2c7343887a0525dd9e2c.jpg','https://i.pinimg.com/736x/8b/9c/62/8b9c6292ad402ec6ca7903670b53cf37.jpg','https://i.pinimg.com/736x/cc/7c/3c/cc7c3c5ce61aac200bc2868716bf4dc0.jpg','https://i.pinimg.com/736x/4f/4f/ab/4f4fab04ef810c7a8d17b6e1c8f55590.jpg','https://i.pinimg.com/736x/81/7a/a3/817aa3de4d4dc3088361669fa4cede51.jpg','https://i.pinimg.com/736x/9e/ed/3d/9eed3db3ac2a5cc0184164f0364ba882.jpg','https://i.pinimg.com/736x/32/ec/0c/32ec0c2f610650b37d7e39b8ef62c64b.jpg','https://i.pinimg.com/736x/0d/c7/cb/0dc7cbbef773271cbbab6f53a2a698a7.jpg','https://i.pinimg.com/1200x/ca/57/25/ca5725a756a46c9cdd2a004ff4cc5753.jpg','https://i.pinimg.com/736x/84/14/8e/84148ee86f4a6896ad6b2402cb2290ee.jpg','https://i.pinimg.com/736x/0a/27/47/0a2747247bb73753363f58265d0584bc.jpg','https://i.pinimg.com/736x/b4/c4/1a/b4c41a0e60b1afd0986a01a1c3b0b33e.jpg','https://i.pinimg.com/736x/ed/0b/13/ed0b134fec9c64a6a3004a79a8d0296d.jpg','https://i.pinimg.com/736x/2b/95/d3/2b95d38cc156614f07835282c7a117b6.jpg','https://i.pinimg.com/736x/91/2f/05/912f05a22ab296ab6e1fb01a006eaf3f.jpg','https://i.pinimg.com/736x/0f/77/b6/0f77b6d3cf4004af832b643471637cf6.jpg'];
 (()=>{if(window.__jxStk)return;window.__jxStk=1;const sty=document.createElement('style');sty.textContent='#jxStkBtn{flex:none;display:inline-grid;place-items:center;width:40px;height:40px;margin:0 4px;border:0;border-radius:50%;background:#eef1f7;color:#4b5563;cursor:pointer;transition:transform .2s,background .2s}#jxStkBtn:hover{transform:scale(1.1) rotate(-6deg);background:#e3e8f3}#jxStkBtn svg{width:24px;height:24px}#jxStk{position:fixed;z-index:50;max-height:46vh;overflow:auto;padding:10px;border-radius:18px;background:#fff;box-shadow:0 10px 40px rgba(15,25,45,.25);display:grid;grid-template-columns:repeat(4,1fr);gap:8px}#jxStk[hidden]{display:none}#jxStk button{border:0;background:#f4f6fb;border-radius:12px;padding:4px;cursor:pointer;aspect-ratio:1;transition:transform .15s}#jxStk button:hover{transform:scale(1.08)}#jxStk img{width:100%;height:100%;object-fit:contain;border-radius:10px;display:block}@media(min-width:700px){#jxStk{grid-template-columns:repeat(6,1fr)}}';document.head.appendChild(sty);
  const panel=document.createElement('div');panel.id='jxStk';panel.hidden=true;document.body.appendChild(panel);
  const SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12v-1a8 8 0 1 0-8 8h1l7-7z"/><path d="M20 12h-3a4 4 0 0 0-4 4v4"/><circle cx="9" cy="10" r=".8" fill="currentColor"/><circle cx="15" cy="10" r=".8" fill="currentColor"/><path d="M9 14.5c.9.8 2.1 1 3 .6"/></svg>';
  function sendSticker(u){const c=currentChat();if(!c||c.id==='none'){showToast('Ouvrez une discussion depuis la page Personnes.','info');return}panel.hidden=true;
   api('POST','/api/conversations/'+c.id+'/messages',{type:'sticker',url:u,content:'',clientId:'n'+Date.now()+Math.random().toString(36).slice(2,8)}).then(r=>{const m=r&&(r.message||r);const o=map(m||{});o.own=true;o.sender='You';o.at=Date.now();o.photos=[u];o.sticker=true;o.text='';if(!m||!m.id||!c.messages.some(x=>x.id===m.id))c.messages.push(o);c.preview='Sticker';c.time=parent.jxHm(Date.now());renderChats();paint(true)}).catch(e=>showToast((e&&e.message)||'Envoi impossible','error'))}
  /* catégories : ajoutez ici d'autres émotions, ex. ['Joie',['joie','heureux','content'],[...liens...]] */
  const CATS=[['Colère',['colère','colere','angry','énervé','enervé','fâché','rage'],['https://i.pinimg.com/736x/dd/87/1a/dd871a8005fd137c5efe61656b935996.jpg','https://i.pinimg.com/736x/72/7d/99/727d99107094f33d9f1bad8f17f84b7c.jpg','https://i.pinimg.com/736x/6c/06/48/6c064858150b4ec557fcec29911350f5.jpg','https://i.pinimg.com/736x/e2/dc/80/e2dc80eade671aa701360c831302d60d.jpg','https://i.pinimg.com/736x/0b/16/b0/0b16b0ed18823c16cc50765c90af2569.jpg','https://i.pinimg.com/1200x/de/79/89/de7989019c55cb7105906a0c7e1fff74.jpg','https://i.pinimg.com/736x/3e/4f/09/3e4f092d62002692d1f8ff8bd46edce3.jpg','https://i.pinimg.com/1200x/74/23/c7/7423c7907d6fabda159c77ac7a1f3e93.jpg','https://i.pinimg.com/736x/9c/3c/0b/9c3c0bc1c19e0798aece69c4d885b9fe.jpg','https://i.pinimg.com/736x/4b/28/7a/4b287acaf167e89106d78d6e0cd12801.jpg','https://i.pinimg.com/736x/64/83/e2/6483e202410ceff1349bb98216a9baa8.jpg']],['Divers',['divers','autres','tous','sticker'],STK.concat(['https://i.pinimg.com/736x/88/ab/44/88ab44d1bba556d583837d9eb5fd6b50.jpg','https://i.pinimg.com/736x/03/08/14/0308140452b07848d248042893eeb5e1.jpg','https://i.pinimg.com/736x/8e/c0/ec/8ec0ecaf96484fec9d71dc7210f971bb.jpg','https://i.pinimg.com/736x/cc/3a/1e/cc3a1e2e671ace83851d7469a06c2df4.jpg','https://i.pinimg.com/1200x/68/73/b9/6873b9169dbe0ffd3a96e4428309e55a.jpg','https://i.pinimg.com/736x/3d/d0/b6/3dd0b64bb498f8f4e5e5b8b9d616b441.jpg','https://i.pinimg.com/736x/3c/f8/d4/3cf8d49a2869311ab80b9bba06489e5c.jpg','https://i.pinimg.com/736x/63/d7/31/63d7311ef5f0637238e89824e3ed8be3.jpg','https://i.pinimg.com/736x/f9/15/b3/f915b34f1c04a5887689ee91b80e5c08.jpg','https://i.pinimg.com/736x/85/48/f2/8548f2d61864413f8e1a2eeaf0d66dfc.jpg','https://i.pinimg.com/736x/d4/bf/d3/d4bfd30da2ef13c86be7a39e14a43ffa.jpg','https://i.pinimg.com/736x/7d/1a/f1/7d1af12170eb5ed6b1aa726f2228dba9.jpg','https://i.pinimg.com/736x/93/64/2e/93642ecb2d47faafc98478b457a8b9c1.jpg','https://i.pinimg.com/1200x/20/c2/08/20c208d76567100222bc62f94196a580.jpg','https://i.pinimg.com/736x/11/fe/46/11fe469e8babcf95290bb43a471412b0.jpg','https://i.pinimg.com/736x/82/f0/3b/82f03b5d3fd26de865a8b99fe513f917.jpg','https://i.pinimg.com/736x/c1/80/33/c18033201d6685d6999493a74e46d5e4.jpg','https://i.pinimg.com/736x/12/61/28/126128c9006ce7b77339889fa7b39aee.jpg','https://i.pinimg.com/736x/ff/20/1f/ff201fd6134a1f626f010ff1392b2979.jpg','https://i.pinimg.com/1200x/7e/eb/81/7eeb81668047171310f65b9f20748f28.jpg','https://i.pinimg.com/736x/c8/8e/52/c88e52fac52e67fbe3ff89c20b74f857.jpg','https://i.pinimg.com/736x/fd/15/00/fd1500281cc8bfcfbe100f1c2ac74341.jpg','https://i.pinimg.com/736x/ea/b0/a4/eab0a4e3475099eec2faa5135236cd96.jpg','https://i.pinimg.com/736x/ff/65/44/ff654434aa7b9aa5ffcd859fe51cfae4.jpg','https://i.pinimg.com/736x/0c/66/ab/0c66ab0def4778b9614ec2c577379a33.jpg','https://i.pinimg.com/736x/0e/b1/16/0eb1161ad356a173d0d8e3f1607d7916.jpg','https://i.pinimg.com/736x/03/f0/07/03f007642d795315b7201dfda66276d8.jpg','https://i.pinimg.com/736x/ff/1e/77/ff1e77c4e6cc8ed2817d7d808c6a5076.jpg','https://i.pinimg.com/736x/26/e9/c8/26e9c8d9cd275ba5039dfbd40598b15f.jpg','https://i.pinimg.com/1200x/75/a5/8f/75a58ffd8de9881413b1c9230e993a2d.jpg','https://i.pinimg.com/736x/7d/04/3d/7d043d35b1614b94d0c3b7fb1e144e35.jpg','https://i.pinimg.com/1200x/a3/ff/cd/a3ffcdd6d5c60418bfd6b92391bf799e.jpg','https://i.pinimg.com/736x/33/e1/80/33e180d03fd2c16e47bf508fa7815b8c.jpg','https://i.pinimg.com/736x/75/66/79/756679be014d60b531ecc57c292b0726.jpg','https://i.pinimg.com/736x/ea/8d/f8/ea8df84c3b7ed594bb6eab684b45b672.jpg'])]];
  let cat='Tous',qq='';const bar=document.createElement('div');bar.className='jxs-bar';
  bar.innerHTML='<input type="search" placeholder="Rechercher : colère, joie, rire…" aria-label="Rechercher un sticker" autocomplete="off"><div class="jxs-chips">'+['Tous'].concat(CATS.map(c=>c[0])).map(n=>'<button type="button" class="jxs-chip'+(n==='Tous'?' on':'')+'" data-c="'+n+'">'+n+'</button>').join('')+'</div>';
  const gridEl=document.createElement('div');gridEl.className='jxs-grid';panel.append(bar,gridEl);
  const css2=document.createElement('style');css2.textContent='#jxStk{display:flex!important;flex-direction:column;padding:0;overflow:hidden;max-height:52vh}#jxStk[hidden]{display:none!important}.jxs-bar{padding:10px 10px 6px;background:#fff}.jxs-bar input{width:100%;box-sizing:border-box;height:40px;padding:0 16px;border:1.5px solid #e3e6ff;border-radius:99px;background:#f6f7ff;font:500 15px inherit;outline:0}.jxs-bar input:focus{border-color:#7b3dff;background:#fff}.jxs-chips{display:flex;gap:6px;margin-top:8px;overflow-x:auto;scrollbar-width:none}#jxStk .jxs-chip{flex:none;aspect-ratio:auto;padding:7px 14px;border-radius:99px;background:#eef1f7;color:#3b4560;font:700 12.5px inherit}#jxStk .jxs-chip.on{background:linear-gradient(135deg,#4f7bff,#7b3dff);color:#fff}.jxs-grid{overflow:auto;padding:6px 10px 10px;display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.jxs-none{grid-column:1/-1;text-align:center;color:#8a93ad;padding:24px 0}';document.head.appendChild(css2);
  function draw(){const q=qq.trim().toLowerCase();let list=[];CATS.forEach(c=>{const hit=!q||c[0].toLowerCase().indexOf(q)>-1||c[1].some(a=>a.indexOf(q)>-1||q.indexOf(a)>-1);if(hit&&(cat==='Tous'||cat===c[0]))list=list.concat(c[2])});list=list.filter((u,i)=>list.indexOf(u)===i);
   gridEl.innerHTML=list.length?list.map(u=>'<button type="button" data-u="'+u+'"><img src="'+u+'" alt="sticker" loading="lazy" referrerpolicy="no-referrer"></button>').join(''):'<p class="jxs-none">Aucun sticker trouvé</p>'}
  bar.querySelector('input').oninput=e=>{qq=e.target.value;draw()};
  panel.onclick=e=>{const c=e.target.closest('[data-c]');if(c){cat=c.dataset.c;bar.querySelectorAll('.jxs-chip').forEach(x=>x.classList.toggle('on',x===c));draw();return}const b=e.target.closest('button[data-u]');if(b)sendSticker(b.dataset.u)};
  draw();
  document.addEventListener('click',e=>{if(!panel.hidden&&!e.target.closest('#jxStk,#jxStkBtn'))panel.hidden=true});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')panel.hidden=true});
  function place(){if(document.getElementById('jxStkBtn'))return;const st=document.querySelector('.message-stream');if(!st)return;
   const all=[...document.querySelectorAll('textarea,input')].filter(i=>!i.disabled&&!['hidden','file','checkbox','radio','search'].includes(i.type)&&(st.compareDocumentPosition(i)&4)&&i.offsetParent);
   const fm=all.filter(i=>i.closest('form'));const inp=(fm.length?fm:all).pop();if(!inp)return;
   const b=document.createElement('button');b.type='button';b.id='jxStkBtn';b.setAttribute('aria-label','Stickers');b.innerHTML=SVG;inp.parentNode.insertBefore(b,inp);
   b.onclick=e=>{e.preventDefault();e.stopPropagation();const r=(inp.closest('form')||inp.parentNode).getBoundingClientRect();panel.style.bottom=(innerHeight-r.top+8)+'px';panel.style.left=Math.max(8,r.left)+'px';panel.style.width=Math.min(Math.max(r.width,260),480,innerWidth-16)+'px';panel.hidden=!panel.hidden}}
  let t=0;new MutationObserver(()=>{if(!t)t=setTimeout(()=>{t=0;place()},150)}).observe(document.body,{childList:true,subtree:true});place()})();
 sync()})()`;
function inject(f, code) { const s = f.contentDocument.createElement('script'); s.textContent = code; f.contentDocument.body.appendChild(s); }

/* ---- Messages : le code est injecté dans l’iframe (la page News charge ses propres vidéos) ---- */
new MutationObserver(() => {
  document.querySelectorAll('iframe').forEach((f) => {
    if (f.title !== 'Messages' || f.dataset.jx) return;
    f.dataset.jx = '1'; frame = f;
    f.addEventListener('load', () => inject(f, inFrame));
  });
}).observe(document.body, { childList: true, subtree: true });

/* ---- notifications (mêmes classes que le design) ---- */
const LABEL = { message: 'vous a envoyé un message', like: 'a aimé votre publication', post: 'a publié', follow: 'vous suit', group: 'vous a ajouté à un groupe' };
let busy = false, again = null;
async function notifs(page) {
  if (busy) { again = page; return; } busy = true;
  const l = await api('GET', '/api/notifs').catch(() => []);
  const list = l.notifications || l;
  page.querySelectorAll('.jn-row,.jn-empty,.jn-tabs').forEach((x) => x.remove());
  const foot = page.querySelector('.jn-foot');
  list.forEach((n) => { const from = n.from || n.sender || n.fromUser || {}; foot?.insertAdjacentHTML('beforebegin', `<div class="jn-row"><span class="jn-av"><img src="${esc(av(from))}" alt=""></span><div class="jn-body">${n.read ? '' : '<em class="jn-dot"></em>'}<p><b>${esc(from.username)}</b> ${esc(LABEL[n.type] || n.content || n.type)}</p><div class="jn-time"><span>${new Date(n.createdAt).toLocaleString('fr-FR')}</span></div></div></div>`); });
  setTimeout(() => { busy = false; if (again) { const p = again; again = null; notifs(p); } }, 0);
}
let shown = null;
new MutationObserver(() => { const p = q('.jx-on>.jx-page.jx-n'); if (!p) { shown = null; return; } const head = p.querySelector('header'); if (head && head !== shown) { shown = head; notifs(p); } }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
addEventListener('click', (e) => { if (e.target.closest('[data-j="all"]')) api('POST', '/api/notifs/state', { all: true, read: true }).catch(say); }, true);

/* ---- profil, réglages, déconnexion ---- */
function paintMe(p) {
  window.jxAv = me.avatarUrl || p.avatarUrl || 'jxav:' + encodeURIComponent(me.username || '?');
  const name = p.name || me.username;
  rawSet.call(localStorage, 'jx-set', JSON.stringify({ ...JSON.parse(localStorage.getItem('jx-set') || '{}'), name, handle: me.username, bio: p.bio || '', loc: p.loc || '', site: p.site || '' }));
  window.jxSet?.({ name, handle: me.username, bio: p.bio || '', loc: p.loc || '', site: p.site || '' });
  document.querySelectorAll('.profile-copy strong,.account-menu-heading strong').forEach((x) => { x.textContent = name; });
  document.querySelectorAll('.profile-copy span,.account-menu-heading span').forEach((x) => { x.textContent = '@' + me.username; });
}
let setT;
const rawSet = Storage.prototype.setItem;
Storage.prototype.setItem = function (k, v) {
  rawSet.call(this, k, v);
  if (this !== localStorage) return;
  if (k === 'jx_comp') { try { api('PUT', '/api/me/profile', { comp: JSON.parse(v) }).catch(() => {}); } catch {} }
  else if (k === 'jx-set' && me) { clearTimeout(setT); setT = setTimeout(() => { try { const x = JSON.parse(v); api('PUT', '/api/me/profile', { name: x.name, bio: x.bio, loc: x.loc, site: x.site }).catch(say); } catch {} }, 800); }
};
addEventListener('click', async (e) => {
  if (!e.target.closest('[data-account-action="logout"]')) return;
  e.stopImmediatePropagation();
  await api('POST', '/api/auth/logout').catch(() => {});
  sessionStorage.removeItem('jx_ok'); localStorage.removeItem('jx-set'); localStorage.removeItem('jx_comp'); localStorage.removeItem('jx-notifs2'); location.reload();
}, true);

/* ---- IA (avatar), animations de chargement, photos de démonstration ---- */
const hist = [];
window.jexAsk = async (t) => { hist.push({ role: 'user', content: t.slice(0, 4000) }); try { const r = await api('POST', '/api/jexai', { messages: hist.slice(-20), companion: (() => { try { return JSON.parse(localStorage.jx_comp).n || ''; } catch { return ''; } })() }); hist.push({ role: 'assistant', content: r.reply }); return r.reply; } catch (e) { return e.message; } };
const st = document.createElement('style');
st.textContent = '@keyframes jxsh{to{background-position:-200% 0}}.jx-sk i,.jx-sk b,.jx-sk u,.jx-b{background:linear-gradient(90deg,#e8ecf5 25%,#f4f6fb 50%,#e8ecf5 75%) 0 0/200% 100%;animation:jxsh 1.2s linear infinite}.jx-sk{position:relative;padding:14px;margin:12px 0;border-radius:18px;background:#fff}.jx-sk i.c{display:block;width:42px;height:42px;border-radius:50%}.jx-sk b{display:block;height:12px;width:55%;margin:-30px 0 18px 54px;border-radius:6px}.jx-sk b.s{width:30%;margin-top:-4px;margin-bottom:22px}.jx-sk u{display:block;height:150px;border-radius:14px}';
document.head.appendChild(st);
const FAKE = /randomuser\.me|images\.unsplash|pexels\.com|picsum\.photos|pravatar|ui-avatars|dicebear|i\.pinimg\.com/;
const blank = svg('');
const clean = (root) => root.querySelectorAll('img[class*="avatar"],.avatar img,.profile-copy img,.account-avatar img,.story-viewer-person img,.profile-modal-head img,.jn-av img').forEach((i) => { if (FAKE.test(i.getAttribute('src') || '')) i.src = 'jxav:' + encodeURIComponent(i.alt || '?'); });
let cq = 0; clean(document); new MutationObserver(() => { if (!cq) cq = requestAnimationFrame(() => { cq = 0; clean(document); }); }).observe(document.body, { childList: true, subtree: true });
/* ---- démarrage ---- */
let newsP = null, newsAt = 0;
window.jxNewsReady = false;
window.jxNews = () => {
  if (!newsP || Date.now() - newsAt > 300000) {
    newsAt = Date.now();
    const p = api('GET', '/api/news').then((l) => { window.jxNewsReady = true; return l; });
    newsP = p; p.catch(() => { if (newsP === p) { newsP = null; window.jxNewsReady = false; } });
  }
  return newsP;
};
window.jxApi = api; window.jxMe = () => me; window.jxHm = hm;
(async () => {
  let r;
  try { r = await api('GET', '/api/auth/me'); }
  catch (e) { document.documentElement.classList.remove('jx-wait', 'jx-skip'); if (e.status === 401 && sessionStorage.jx_ok) { sessionStorage.removeItem('jx_ok'); location.reload(); } return; }
  me = r.user || r;
  if (!sessionStorage.jx_ok) { sessionStorage.jx_ok = '1'; if (q('#jx')) return location.reload(); }
  window.jxConvs = api('GET', '/api/conversations').catch(() => null);
  window.jxNews().catch(() => {}); // vidéos préchargées pour l’ouverture de News
  const prof = api('GET', '/api/me/profile').catch(() => ({}));
  prof.then((p) => { // appareil/navigateur nouveau : on reprend le compagnon du compte au lieu de redemander
    let local = null; try { local = JSON.parse(localStorage.jx_comp); } catch {}
    const clr = () => document.documentElement.classList.remove('jx-wait', 'jx-skip');
    if (p?.comp?.k && !local?.k && !sessionStorage.jx_cr) { sessionStorage.jx_cr = '1'; localStorage.jx_comp = JSON.stringify({ k: p.comp.k, n: p.comp.n }); location.reload(); }
    else if (local?.k && !p?.comp?.k) api('PUT', '/api/me/profile', { comp: local }).catch(() => {});
    else if (!local?.k && !p?.comp?.k) { const d = { k: 'lapin', n: 'Lapin' }; localStorage.jx_comp = JSON.stringify(d); if (!sessionStorage.jx_cr) { sessionStorage.jx_cr = '1'; location.reload(); } else clr(); }
  });
  
  api('GET', '/api/posts?limit=50').then((l) => { window.jxMine = l.filter((p) => p.author?.username === me.username && p.mediaType === 'image').map((p) => p.mediaUrl); }).catch(() => {});
  q('#feedContent')?.insertAdjacentHTML('afterbegin', '<div class="jx-skel jx-sk"><i class="c"></i><b></b><b class="s"></b><u></u></div><div class="jx-skel jx-sk"><i class="c"></i><b></b><b class="s"></b><u></u></div>');
  await Promise.allSettled([feed(), loadStories(), prof.then(paintMe)]); document.querySelectorAll('.jx-skel').forEach((x) => x.remove());
  if (window.io) {
    const s = window.io({ withCredentials: true });
    s.on('message_reaction', (m) => frame?.contentWindow.jxReact?.(m.message || m));
    s.on('new_message', (m) => frame?.contentWindow.jxIncoming?.(m.message || m));
    s.on('post_created', () => feed().catch(() => {}));
    s.on('post_liked', (d) => window.jxSetLike(d.postId, d.likesCount));
    s.on('user_online', (d) => frame?.contentWindow.jxPresence?.(d.username, true));
    s.on('user_offline', (d) => { if (d.username) frame?.contentWindow.jxPresence?.(d.username, false); });
    s.on('presence_snapshot', (l) => (l || []).forEach((u) => frame?.contentWindow.jxPresence?.(u, true)));
    s.on('story_created', () => loadStories().catch(() => {}));
  }
})();
})();

/* ---- suite : partage, enregistrement, signalement, stories, actions des messages ---- */
(() => {
const api = (...a) => window.jxApi(...a), say = (e) => window.showToast?.(e.message || e);
// Menu et boutons des publications
addEventListener('click', (e) => {
  const card = e.target.closest('.post-card[data-id]');
  const b = e.target.closest('button'); if (!b) return;
  if (card) window.jxPost = card.dataset.id;
  const id = window.jxPost, t = b.textContent.trim();
  if (!id) return;
  if (/^(Enregistrer|Save post)/i.test(t)) api('POST', '/api/saved/' + id).catch(say);
  if (/^(Signaler|Report)/i.test(t)) api('POST', '/api/reports', { targetType: 'post', targetId: id, reason: 'Signalée depuis le fil' }).then(() => say('Signalement envoyé')).catch(say);
  if (b.dataset.postAction === 'share') api('POST', `/api/posts/${id}/share`, {}).catch(say);
}, true);
// Stories : texte, ou lien https vers une image (le serveur n’accepte pas de fichier)
addEventListener('submit', async (e) => {
  if (e.target.id !== 'storyForm') return;
  e.preventDefault(); e.stopImmediatePropagation();
  const text = document.getElementById('storyCaption')?.value.trim() || '';
  if (document.getElementById('storyPhotoInput')?.files.length) return say('Envoi de photo non pris en charge : collez un lien https dans la légende');
  if (!text) return say('Écrivez un texte ou collez un lien');
  try { await api('POST', '/api/stories', /^https:\/\/\S+$/.test(text) ? { mediaType: 'image', mediaUrl: text } : { mediaType: 'text', content: text }); window.closeModal?.(); say('Story publiée'); } catch (err) { say(err); }
}, true);
// Messages : réactions, épingle et suppression enregistrées sur le serveur
const hook = (f) => {
  const d = f.contentDocument; let msg = null;
  const s = d.createElement('script'); s.textContent = 'window.jxAt=i=>currentChat().messages[i]'; d.body.appendChild(s);
  d.addEventListener('click', (e) => {
    const row = e.target.closest('.message-row');
    if (row) { msg = f.contentWindow.jxAt([...d.querySelectorAll('.message-row')].indexOf(row)); return; }
    const b = e.target.closest('.jm button'); if (!b || !msg?.id) return;
    const url = '/api/messages/' + msg.id;
    if (b.dataset.r) api('POST', url + '/react', { type: b.dataset.r, reaction: b.dataset.r, emoji: b.dataset.r }).catch(say);
    else if (b.dataset.a === 'pin') api('POST', url + '/pin').catch(say);
    else if (b.dataset.a === 'del') api('DELETE', url).catch(say);
  }, true);
};
new MutationObserver(() => document.querySelectorAll('iframe[title="Messages"]:not([data-jx2])').forEach((f) => { f.dataset.jx2 = '1'; f.addEventListener('load', () => hook(f)); })).observe(document.body, { childList: true, subtree: true });
})();

// Cloche et « Paramètres » ouvrent les vraies pages
addEventListener('click', (e) => {
  const b = e.target.closest('.topbar button, .account-menu button'); if (!b) return;
  const t = (b.getAttribute('aria-label') || '') + ' ' + b.textContent;
  const page = /notif/i.test(t) ? 'notifications' : /param|settings/i.test(t) ? 'settings' : null;
  const link = page && document.querySelector(`[data-nav="${page}"]`);
  if (link) { e.preventDefault(); e.stopImmediatePropagation(); link.click(); }
}, true);

/* ---- barre du haut (mobile) de la même couleur que la page ---- */
(() => {
  const m = document.querySelector('meta[name="theme-color"]');
  const f = () => {
    const k = document.querySelector('.nav-link.is-active')?.dataset.nav;
    const white = k === 'news' || k === 'messages' || document.body.classList.contains('jx-msg') || document.querySelector('iframe[title="News"]');
    const c = white ? '#ffffff' : '#f4f6fa';
    if (m && m.getAttribute('content') !== c) m.setAttribute('content', c);
    document.documentElement.style.background = c;
  };
  let q = 0; new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; f(); }); }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });
  f();
})();
