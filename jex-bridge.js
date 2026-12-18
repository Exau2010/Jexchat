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
const av = (u) => u?.avatarUrl || svg((u?.username || '?')[0].toUpperCase());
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
    } else { sessionStorage.jx_ok = '1'; location.reload(); }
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
addEventListener('click', (e) => {
  const b = e.target.closest('[data-post-action="like"]'), id = b?.closest('.post-card')?.dataset.id;
  if (id) api('POST', `/api/posts/${id}/like`).catch(say);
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
  const list = groups.flatMap((g) => g.stories.map((s) => ({ id: s.id, name: g.author?.username, avatar: av(g.author), image: s.mediaType === 'image' && s.mediaUrl ? s.mediaUrl : svg(s.content || s.mediaUrl) })));
  stories.splice(0, stories.length, ...list); renderStories();
}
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
 const mine=m=>String(m.senderId)===String(me.id)||(m.sender&&m.sender.username===me.username),map=m=>({id:m.id,sender:mine(m)?'You':m.sender?.username||'',own:mine(m),text:m.content||m.url||'',time:parent.jxHm(m.createdAt)});
 const paint=renderConversation,send=sendMessage,done=new Set();const sty=document.createElement('style');sty.textContent='@keyframes jxsh{to{background-position:-200% 0}}.jx-sk-msgs{padding:18px}.jx-b{display:block;height:38px;margin:14px 0;border-radius:18px;background:linear-gradient(90deg,#e8ecf5 25%,#f4f6fb 50%,#e8ecf5 75%) 0 0/200% 100%;animation:jxsh 1.2s linear infinite}.jx-b.r{margin-left:auto}';document.head.appendChild(sty);const FK=/randomuser|unsplash|pexels|picsum/,bl=()=>document.querySelectorAll('img').forEach(i=>{if(FK.test(i.src))i.src='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='});new MutationObserver(bl).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});bl();
 const stream=()=>document.querySelector('.message-stream'),SK='<div class=jx-sk-msgs>'+[0,1,0,1,0].map((r,n)=>'<i class="jx-b '+(r?'r':'')+'" style="width:'+(40+n*9)+'%"></i>').join('')+'</div>';
 async function load(id){if(id==='none')return;const st=stream();if(st)st.innerHTML=SK;let l;try{l=await api('GET','/api/conversations/'+id+'/messages?limit=50')}catch(e){const s2=stream();if(s2)s2.innerHTML='<p style="text-align:center;color:#888;margin:30px">Impossible de charger les messages : '+(e.message||'erreur')+'</p>';throw e}const c=chats.find(x=>x.id===id);if(!c)return;c.messages=(Array.isArray(l)?l:l.messages||[]).map(map);done.add(id);paint();api('POST','/api/conversations/'+id+'/seen').catch(()=>{})}
 renderConversation=function(k){paint(k);const c=currentChat();if(c&&!done.has(c.id))load(c.id).catch(()=>{done.delete(c.id)})};
 sendMessage=function(t){t=t.trim();if(!t)return;const c=currentChat();if(c.id==='none'){send(t);const h=c.messages.filter(m=>m.text).slice(-20).map(m=>({role:m.own?'user':'assistant',content:m.text.slice(0,4000)}));api('POST','/api/jexai',{messages:h}).then(r=>r.reply).catch(e=>e.message).then(x=>{c.messages.push({sender:'JexAi',own:false,text:x,time:parent.jxHm(Date.now())});paint()});return}api('POST','/api/conversations/'+c.id+'/messages',{content:t,type:'text',clientId:'n'+Date.now()+Math.random().toString(36).slice(2,8)}).then(()=>send(t)).catch(e=>showToast(e.message,'info'))};
 window.jxIncoming=m=>{const id=String(m.conversationId),c=chats.find(x=>x.id===id);if(!c)return sync();if(m.sender?.username===me.username)return;c.messages.push(map(m));c.preview=m.content||'';renderChats();if(c===currentChat())paint()};
 async function sync(){const l=await(parent.jxConvs||api('GET','/api/conversations'));parent.jxConvs=null;
  if(!l.length)return;chats.splice(0,chats.length,...l.map(c=>{c.name=c.name||c.otherUser?.username||((c.members||[]).find(m=>String(m.id)!==String(me.id))||{}).username||'Discussion';return c}).map(c=>({id:String(c.id||c._id),name:c.name,status:c.type==='group'?(c.members||[]).length+' membres':'',initials:c.name.slice(0,2).toUpperCase(),isGroup:c.type==='group',time:c.lastMessage?.createdAt?parent.jxHm(c.lastMessage.createdAt):'',preview:c.lastMessage?.content||'',unread:c.unreadCount>0,messages:[]})));
  done.clear();activeChatId=chats[0].id;renderChats();renderConversation()}
 sync()})()`;
function inject(f, code) { const s = f.contentDocument.createElement('script'); s.textContent = code; f.contentDocument.body.appendChild(s); }

/* ---- News (YouTube) ---- */
const newsCode = `(async()=>{const list=await parent.jxApi('GET','/api/news');if(!list.length)return;
 const nf=n=>new Intl.NumberFormat('fr',{notation:'compact'}).format(n),dur=s=>s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
 const map=v=>({...v,avatar:v.image,views:nf(v.views),age:new Date(v.date).toLocaleDateString('fr-FR'),duration:v.live?'DIRECT':dur(v.seconds),durationSec:v.seconds});
 const short=v=>v.seconds>0&&v.seconds<=90;
 videos.splice(0,videos.length,...list.filter(v=>!short(v)).map(map));shorts.splice(0,shorts.length,...list.filter(short).map(map));renderFeed();
 const embed=(box,id)=>{if(!box)return;const f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1&rel=0';f.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';f.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;z-index:5';box.style.position='relative';box.innerHTML='';box.style.aspectRatio='16/9';box.appendChild(f)};
 const op=openPlayer,sv=renderShortsViewer;
 openPlayer=function(id){op(id);if(typeof playerTimer!=='undefined')clearInterval(playerTimer);embed(document.querySelector('.player-stage'),id)};
 renderShortsViewer=function(){sv();const s=shorts[state.shortsIndex];embed(document.querySelector('.short-video-wrap, .short-video'),s.id)};
})().catch(()=>{})`;
new MutationObserver(() => {
  document.querySelectorAll('iframe').forEach((f) => {
    const code = f.title === 'Messages' ? inFrame : f.title === 'News' ? newsCode : null;
    if (!code || f.dataset.jx) return;
    f.dataset.jx = '1'; if (f.title === 'Messages') frame = f;
    f.addEventListener('load', () => inject(f, code));
  });
}).observe(document.body, { childList: true, subtree: true });

/* ---- notifications (mêmes classes que le design) ---- */
const LABEL = { message: 'vous a envoyé un message', like: 'a aimé votre publication', post: 'a publié', follow: 'vous suit', group: 'vous a ajouté à un groupe' };
let busy = false;
async function notifs(page) {
  if (busy) return; busy = true;
  const l = await api('GET', '/api/notifs').catch(() => []);
  const list = l.notifications || l;
  page.querySelectorAll('.jn-row,.jn-empty,.jn-tabs').forEach((x) => x.remove());
  const foot = page.querySelector('.jn-foot');
  list.forEach((n) => { const from = n.from || n.sender || n.fromUser || {}; foot?.insertAdjacentHTML('beforebegin', `<div class="jn-row"><span class="jn-av"><img src="${esc(av(from))}" alt=""></span><div class="jn-body">${n.read ? '' : '<em class="jn-dot"></em>'}<p><b>${esc(from.username)}</b> ${esc(LABEL[n.type] || n.content || n.type)}</p><div class="jn-time"><span>${new Date(n.createdAt).toLocaleString('fr-FR')}</span></div></div></div>`); });
  setTimeout(() => { busy = false; }, 0);
}
let shown = null;
new MutationObserver(() => { const p = q('.jx-on>.jx-page.jx-n'); if (!p) { shown = null; return; } const head = p.querySelector('header'); if (head && head !== shown) { shown = head; notifs(p); } }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
addEventListener('click', (e) => { if (e.target.closest('[data-j="all"]')) api('POST', '/api/notifs/state', { all: true, read: true }).catch(say); }, true);

/* ---- profil, réglages, déconnexion ---- */
function paintMe(p) {
  window.jxAv = me.avatarUrl || p.avatarUrl || window.jxAv;
  const name = p.name || me.username;
  localStorage.setItem('jx-set', JSON.stringify({ ...JSON.parse(localStorage.getItem('jx-set') || '{}'), name, handle: me.username, bio: p.bio || '', loc: p.loc || '', site: p.site || '' }));
  window.jxSet?.({ name, handle: me.username, bio: p.bio || '', loc: p.loc || '', site: p.site || '' });
  document.querySelectorAll('.profile-copy strong,.account-menu-heading strong').forEach((x) => { x.textContent = name; });
  document.querySelectorAll('.profile-copy span,.account-menu-heading span').forEach((x) => { x.textContent = '@' + me.username; });
}
function watchSettings() {
  const set = localStorage.setItem.bind(localStorage); let t;
  Storage.prototype.setItem = new Proxy(Storage.prototype.setItem, { apply(fn, self, [k, v]) {
    Reflect.apply(fn, self, [k, v]);
    if (k === 'jx-set') { clearTimeout(t); t = setTimeout(() => { const s = JSON.parse(v); api('PUT', '/api/me/profile', { name: s.name, bio: s.bio, loc: s.loc, site: s.site }).catch(say); }, 800); }
  } });
}
addEventListener('click', async (e) => {
  if (!e.target.closest('[data-account-action="logout"]')) return;
  e.stopImmediatePropagation();
  await api('POST', '/api/auth/logout').catch(() => {});
  sessionStorage.removeItem('jx_ok'); localStorage.removeItem('jx-set'); location.reload();
}, true);

/* ---- IA (avatar), animations de chargement, photos de démonstration ---- */
const hist = [];
window.jexAsk = async (t) => { hist.push({ role: 'user', content: t.slice(0, 4000) }); try { const r = await api('POST', '/api/jexai', { messages: hist.slice(-20) }); hist.push({ role: 'assistant', content: r.reply }); return r.reply; } catch (e) { return e.message; } };
const st = document.createElement('style');
st.textContent = '@keyframes jxsh{to{background-position:-200% 0}}.jx-sk i,.jx-sk b,.jx-sk u,.jx-b{background:linear-gradient(90deg,#e8ecf5 25%,#f4f6fb 50%,#e8ecf5 75%) 0 0/200% 100%;animation:jxsh 1.2s linear infinite}.jx-sk{position:relative;padding:14px;margin:12px 0;border-radius:18px;background:#fff}.jx-sk i.c{display:block;width:42px;height:42px;border-radius:50%}.jx-sk b{display:block;height:12px;width:55%;margin:-30px 0 18px 54px;border-radius:6px}.jx-sk b.s{width:30%;margin-top:-4px;margin-bottom:22px}.jx-sk u{display:block;height:150px;border-radius:14px}';
document.head.appendChild(st);
const FAKE = /randomuser\.me|images\.unsplash|pexels\.com|picsum\.photos/;
const blank = svg('');
const clean = (root) => root.querySelectorAll('img[class*="avatar"],.avatar img,.profile-copy img,.account-avatar img').forEach((i) => { if (FAKE.test(i.src)) i.src = window.jxAv || blank; });
let cq = 0; clean(document); new MutationObserver(() => { if (!cq) cq = requestAnimationFrame(() => { cq = 0; clean(document); }); }).observe(document.body, { childList: true, subtree: true });
/* ---- démarrage ---- */
window.jxApi = api; window.jxMe = () => me; window.jxHm = hm;
(async () => {
  let r;
  try { r = await api('GET', '/api/auth/me'); }
  catch (e) { if (e.status === 401 && sessionStorage.jx_ok) { sessionStorage.removeItem('jx_ok'); location.reload(); } return; }
  me = r.user || r;
  if (!sessionStorage.jx_ok) { sessionStorage.jx_ok = '1'; if (q('#jx')) return location.reload(); }
  window.jxConvs = api('GET', '/api/conversations').catch(() => []);
  const prof = api('GET', '/api/me/profile').catch(() => ({}));
  watchSettings();
  
  api('GET', '/api/posts?limit=50').then((l) => { window.jxMine = l.filter((p) => p.author?.username === me.username && p.mediaType === 'image').map((p) => p.mediaUrl); }).catch(() => {});
  q('#feedContent')?.insertAdjacentHTML('afterbegin', '<div class="jx-skel jx-sk"><i class="c"></i><b></b><b class="s"></b><u></u></div><div class="jx-skel jx-sk"><i class="c"></i><b></b><b class="s"></b><u></u></div>');
  await Promise.allSettled([feed(), loadStories(), prof.then(paintMe)]); document.querySelectorAll('.jx-skel').forEach((x) => x.remove());
  if (window.io) {
    const s = window.io({ withCredentials: true });
    s.on('new_message', (m) => frame?.contentWindow.jxIncoming?.(m.message || m));
    s.on('post_created', () => feed().catch(() => {}));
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
