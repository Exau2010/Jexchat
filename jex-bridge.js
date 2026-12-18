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
async function feed() {
  const list = await api('GET', '/api/posts?limit=20'), box = q('#feedContent');
  box.querySelectorAll('.post-card').forEach((c) => c.remove());
  list.forEach((p) => box.appendChild(card(p)));
}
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
  name = String(name || '').trim().replace(/^@/, ''); if (!name || /^(Moi|You)$/i.test(name) || name === me.username) return typeof openProfileModal === 'function' && name === me.username ? openProfileModal() : undefined;
  try {
    const p = await api('GET', '/api/profile/u/' + encodeURIComponent(name));
    let posts = []; try { posts = await api('GET', '/api/posts/user/' + p.id + '?limit=30'); } catch {}
    const st = p.stats || {}, esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
    const imgs = posts.filter((x) => x.mediaType === 'image' && x.mediaUrl).map((x) => '<img src="' + esc(x.mediaUrl) + '" alt="" loading="lazy">').join('');
    modalShell('Profil', '<div class="jx-up"><img class="up-av" src="' + esc(av(p)) + '" alt="' + esc(p.username) + '"><h3 style="margin:10px 0 2px">' + esc(p.name || p.username) + '</h3><div style="color:#778">@' + esc(p.username) + '</div>' + (p.bio ? '<p>' + esc(p.bio) + '</p>' : '') + (p.loc ? '<div style="color:#778;font-size:13px">' + esc(p.loc) + '</div>' : '') +
      '<div class="up-stats"><span><b>' + (st.posts ?? posts.length) + '</b>publications</span><span><b>' + (st.followers ?? 0) + '</b>abonnés</span><span><b>' + (st.following ?? 0) + '</b>abonnements</span></div>' +
      '<div class="up-btns"><button class="primary-button" type="button" id="upFollow">' + (p.following ? 'Abonné' : 'Suivre') + '</button></div>' + (imgs ? '<div class="up-grid">' + imgs + '</div>' : '<p style="color:#99a;font-size:13px">Aucune photo pour le moment.</p>') + '</div>');
    const fb = document.getElementById('upFollow');
    if (fb) fb.onclick = async () => { try { const r = await api('POST', '/api/follow/' + p.id); fb.textContent = r.following ? 'Abonné' : 'Suivre'; } catch (err) { say(err); } };
  } catch (err) { say(err); }
}
addEventListener('click', (e) => {
  let name = null;
  const pa = e.target.closest('.post-head .avatar, .post-head .jx-av, .post-author');
  const ct = e.target.closest('.contact-row .avatar, .contact-row .jx-av, .request-row .avatar, .request-row .jx-av, .request-row strong, .comment .avatar, .comment .jx-av, .comment strong');
  const sv = e.target.closest('#storyViewerAvatar, #storyViewerName');
  if (pa) name = pa.closest('.post-head')?.querySelector('.post-author strong')?.textContent;
  else if (ct) { const row = ct.closest('.contact-row, .request-row, .comment'); name = row?.dataset.contactName || row?.querySelector('strong')?.textContent; }
  else if (sv) { const s = stories[activeStory]; if (s?.uid) { name = s.name; closeStory(); } }
  if (!name) return;
  e.preventDefault(); e.stopPropagation(); openUserProfile(name);
}, true);
addEventListener('click', (e) => {
  if (!e.target.closest('.pf [data-p="story"]')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const i = stories.findIndex((s) => s.name === me.username);
  if (i < 0) return say('Aucune story pour le moment');
  q('#storyViewer').style.zIndex = '200'; openStory(i);
}, true);

/* ---- messages ---- */
let frame = null;
const inFrame = `(()=>{const api=parent.jxApi,me=parent.jxMe();
 const mine=m=>String(m.senderId)===String(me.id)||(m.sender&&m.sender.username===me.username);
 const map=m=>{const t=m.type==='deleted'?'Message supprimé':m.type==='expired'?'Message expiré':(m.content||(m.type==='image'?'':m.url)||'');const o={id:m.id,sender:mine(m)?'You':(m.sender&&m.sender.username)||'',own:mine(m),text:t,time:parent.jxHm(m.createdAt),at:new Date(m.createdAt).getTime()||0};if(m.type==='image'&&m.url)o.photos=[m.url];return o};
 const paint=renderConversation,send=sendMessage,done=new Set();const sty=document.createElement('style');sty.textContent='@keyframes jxsh{to{background-position:-200% 0}}.jx-sk-msgs{padding:18px}.jx-b{display:block;height:38px;margin:14px 0;border-radius:18px;background:linear-gradient(90deg,#e8ecf5 25%,#f4f6fb 50%,#e8ecf5 75%) 0 0/200% 100%;animation:jxsh 1.2s linear infinite}.jx-b.r{margin-left:auto}.jx-msg-err{text-align:center;color:#888;margin:30px}.jx-msg-err button{display:block;margin:12px auto 0;padding:9px 18px;border:0;border-radius:99px;background:#2177ed;color:#fff;font-size:14px;cursor:pointer}';document.head.appendChild(sty);const FK=/randomuser|unsplash|pexels|picsum/,bl=()=>document.querySelectorAll('img').forEach(i=>{if(FK.test(i.src))i.src='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='});new MutationObserver(bl).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});bl();
 const stream=()=>document.querySelector('.message-stream'),SK='<div class=jx-sk-msgs>'+[0,1,0,1,0].map((r,n)=>'<i class="jx-b '+(r?'r':'')+'" style="width:'+(40+n*9)+'%"></i>').join('')+'</div>';
 const NONE=()=>({id:'none',name:'Aucune discussion',status:'',initials:'',isGroup:false,time:'',preview:'',unread:false,messages:[]});
 async function load(id){if(id==='none')return;const st=stream();if(st)st.innerHTML=SK;let l;try{l=await api('GET','/api/conversations/'+id+'/messages?limit=50')}catch(e){done.delete(id);const s2=stream();if(s2){s2.innerHTML='<div class="jx-msg-err">Impossible de charger les messages ('+(e.message||'erreur')+')<button type="button">Réessayer</button></div>';s2.querySelector('button').onclick=()=>load(id)}return}const c=chats.find(x=>x.id===id);if(!c)return;c.messages=(Array.isArray(l)?l:l.messages||[]).filter(m=>m.type!=='expired'&&m.type!=='deleted'&&!m.expired&&!m.deleted).map(map).sort((a,b)=>a.at-b.at);done.add(id);if(currentChat()===c)paint();api('POST','/api/conversations/'+id+'/seen').catch(()=>{});c.unread=false;renderChats()}
 renderConversation=function(k){paint(k);const c=currentChat();if(c&&!done.has(c.id))load(c.id)};
 sendMessage=function(t){t=t.trim();if(!t)return;const c=currentChat();if(c.id==='none'){showToast('Ouvrez une discussion depuis la page Personnes.','info');return}api('POST','/api/conversations/'+c.id+'/messages',{content:t,type:'text',clientId:'n'+Date.now()+Math.random().toString(36).slice(2,8)}).then(()=>{send(t);c.preview=t;c.time=parent.jxHm(Date.now());renderChats()}).catch(e=>showToast(e.message,'info'))};
 (()=>{const e=document.getElementById('currentChatStatus'),d=document.querySelector('.status-dot');if(!e||!d)return;const f=()=>{d.style.display=/^(En ligne|Active now)$/.test(e.textContent.trim())?'':'none'};new MutationObserver(f).observe(e,{childList:true,characterData:true,subtree:true});f()})();window.jxPresence=(u,on)=>{let hit=false;chats.forEach(c=>{if(!c.isGroup&&c.uname===u){c.status=on?'En ligne':'Hors ligne';hit=true}});if(!hit)return;renderChats();const c=currentChat();if(c&&c.uname===u){const e=document.getElementById('currentChatStatus');if(e)e.textContent=c.status;window.jxDot&&window.jxDot()}};window.jxIncoming=m=>{const id=String(m.conversationId),c=chats.find(x=>x.id===id);if(!c)return sync();if(m.sender&&m.sender.username===me.username)return;if(done.has(id)||c===currentChat()){c.messages.push(map(m))}c.preview=m.content||'';c.time=parent.jxHm(m.createdAt||Date.now());if(c!==currentChat())c.unread=true;renderChats();if(c===currentChat()){paint(true);api('POST','/api/conversations/'+id+'/seen').catch(()=>{})}};
 async function sync(tries){tries=tries||0;let l=null;try{l=await(parent.jxConvs||api('GET','/api/conversations'))}catch(e){}parent.jxConvs=null;
  if(!Array.isArray(l)){if(tries<3)return setTimeout(()=>sync(tries+1),1200*(tries+1));l=[]}
  const keep=activeChatId;
  if(!l.length){chats.splice(0,chats.length,NONE());activeChatId='none';renderChats();paint();window.jxSkOff&&window.jxSkOff();return}
  chats.splice(0,chats.length,...l.map(c=>{const o=c.otherUser||(c.members||[]).find(m=>String(m.id)!==String(me.id))||{};return{id:String(c.id||c._id),name:c.name||o.username||'Discussion',avatar:c.type==='group'?'':(o.avatarUrl||(o.username?'jxav:'+encodeURIComponent(o.username):'')),status:c.type==='group'?(c.members||[]).length+' membres':(o.isOnline?'En ligne':'Hors ligne'),initials:(c.name||o.username||'?').slice(0,2).toUpperCase(),uname:o.username||'',isGroup:c.type==='group',time:c.lastMessage&&c.lastMessage.createdAt?parent.jxHm(c.lastMessage.createdAt):'',preview:c.lastMessage&&c.lastMessage.content||'',unread:c.unreadCount>0,messages:[]}}));
  done.clear();activeChatId=chats.some(c=>c.id===keep)?keep:chats[0].id;renderChats();renderConversation();window.jxSkOff&&window.jxSkOff()}
 (()=>{const l=document.getElementById('chatList');if(!l||!l.parentNode)return;const st=document.createElement('style');st.textContent='@keyframes jxs{to{background-position:-200% 0}}.jx-ms{display:flex;gap:10px;align-items:center;padding:10px 6px}.jx-ms i{width:40px;height:40px;border-radius:50%;flex:none}.jx-ms b{display:block;height:11px;border-radius:6px;margin:6px 0;width:70%}.jx-ms i,.jx-ms b{background:linear-gradient(90deg,#e8ecf5 25%,#f4f6fb 50%,#e8ecf5 75%) 0 0/200% 100%;animation:jxs .9s linear infinite}.jx-ms b+b{width:45%}';document.head.appendChild(st);const k=document.createElement('div');k.id='jxSk';k.innerHTML=Array(8).join('<div class="jx-ms"><i></i><div style="flex:1"><b></b><b></b></div></div>');l.parentNode.insertBefore(k,l);l.style.display='none';window.jxSkOff=()=>{const e=document.getElementById('jxSk');if(e)e.remove();l.style.display=''};setTimeout(()=>window.jxSkOff(),6000)})();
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
