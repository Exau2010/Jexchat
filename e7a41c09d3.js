/* Jexchat – extras : avatars par défaut animés + 4 boîtes d'accueil */
(() => {
  'use strict';

  /* ============================================================
     1) AVATARS PAR DÉFAUT (utilisateurs sans photo de profil)
     Une image dont le src vaut "jxav:NOM" est remplacée par un avatar
     généré, unique pour chaque nom (couleurs + motif + initiales),
     animé en permanence et encore plus au survol.
     ============================================================ */
  const PREFIX = 'jxav:';

  const hashOf = (str) => {
    let h = 2166136261;
    for (const ch of String(str).trim().replace(/^@/, '').toLowerCase()) {
      h ^= ch.codePointAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  const initialsOf = (name) => {
    const words = String(name || '?').trim().split(/[\s._\-]+/).filter(Boolean);
    const take = (w) => Array.from(w)[0] || '';
    let s = words.length > 1 ? take(words[0]) + take(words[1]) : Array.from(words[0] || '?').slice(0, 2).join('');
    return (s || '?').toUpperCase();
  };

  /* 6 motifs différents : le motif dépend du nom, donc reconnaissable. */
  const patterns = [
    // anneaux concentriques
    (c) => `<circle cx="50" cy="50" r="12" fill="none" stroke="${c}" stroke-width="4"/><circle cx="50" cy="50" r="26" fill="none" stroke="${c}" stroke-width="3"/><circle cx="50" cy="50" r="40" fill="none" stroke="${c}" stroke-width="2"/>`,
    // vagues
    (c) => `<path d="M-10 30 Q 15 10 40 30 T 90 30 T 140 30" fill="none" stroke="${c}" stroke-width="5"/><path d="M-10 52 Q 15 32 40 52 T 90 52 T 140 52" fill="none" stroke="${c}" stroke-width="5"/><path d="M-10 74 Q 15 54 40 74 T 90 74 T 140 74" fill="none" stroke="${c}" stroke-width="5"/>`,
    // pois
    (c) => `<g fill="${c}"><circle cx="20" cy="22" r="7"/><circle cx="50" cy="14" r="5"/><circle cx="80" cy="26" r="8"/><circle cx="30" cy="56" r="6"/><circle cx="70" cy="60" r="7"/><circle cx="18" cy="84" r="5"/><circle cx="52" cy="86" r="8"/><circle cx="86" cy="86" r="5"/></g>`,
    // losanges
    (c) => `<g fill="none" stroke="${c}" stroke-width="3"><path d="M50 4 96 50 50 96 4 50Z"/><path d="M50 22 78 50 50 78 22 50Z"/><path d="M50 38 62 50 50 62 38 50Z" fill="${c}"/></g>`,
    // rayons
    (c) => `<g stroke="${c}" stroke-width="5" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, x1 = 50 + Math.cos(a) * 22, y1 = 50 + Math.sin(a) * 22, x2 = 50 + Math.cos(a) * 46, y2 = 50 + Math.sin(a) * 46; return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; }).join('')}</g>`,
    // triangles / chevrons
    (c) => `<g fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"><path d="M10 78 50 18 90 78Z"/><path d="M26 78 50 40 74 78Z"/></g><circle cx="50" cy="62" r="5" fill="${c}"/>`,
  ];

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

  function makeAvatar(name, img) {
    const h = hashOf(name);
    const h1 = h % 360;
    const h2 = (h1 + 50 + ((h >>> 8) % 90)) % 360;
    const h3 = (h1 + 180 + ((h >>> 16) % 60)) % 360;
    const pat = patterns[(h >>> 4) % patterns.length];
    const spin = 18 + ((h >>> 12) % 22);          // vitesse propre à chaque avatar
    const dir = (h >>> 3) % 2 ? 1 : -1;
    const ang = (h >>> 5) % 360;

    const root = document.createElement('span');
    root.className = 'jx-av' + (img.className ? ' ' + img.className : '');
    root.setAttribute('role', 'img');
    root.setAttribute('aria-label', name);
    root.style.cssText = [
      `--c1:hsl(${h1} 85% 58%)`, `--c2:hsl(${h2} 90% 55%)`, `--c3:hsl(${h3} 90% 65%)`,
      `--ang:${ang}deg`, `--spin:${spin}s`, `--dir:${dir}`,
      `--dly:${-((h >>> 9) % 9)}s`,
    ].join(';');

    // l'image d'origine reste (cachée) pour que le reste du code retrouve son "src"
    img.hidden = true;
    img.dataset.jxdone = name;
    img.dataset.ph = '1';                              // empêche le gris de secours global

    root.innerHTML =
      '<b class="jx-ring"></b>' +
      '<span class="jx-in">' +
        '<svg class="jx-pat" viewBox="0 0 100 100" aria-hidden="true">' + pat('rgba(255,255,255,.34)') + '</svg>' +
        '<i class="jx-orb o1"></i><i class="jx-orb o2"></i>' +
        '<em class="jx-ini">' + esc(initialsOf(name)) + '</em>' +
        '<u class="jx-shine"></u>' +
        '<s class="jx-sp p1"></s><s class="jx-sp p2"></s><s class="jx-sp p3"></s>' +
      '</span>';

    root.prepend(img);
    return root;
  }

  const myName = () => {
    try { const m = (typeof window.jxMe === 'function' && window.jxMe()) || (parent !== window && parent.jxMe && parent.jxMe()); return (m && m.username) || 'Moi'; } catch { return 'Moi'; }
  };
  function convert(img) {
    if (!(img instanceof HTMLImageElement)) return;
    const raw = img.getAttribute('src') || '';
    const inWrap = img.parentElement && img.parentElement.classList.contains('jx-av');

    if (raw.startsWith(PREFIX)) {
      let name = (decodeURIComponent(raw.slice(PREFIX.length)) || '?').trim();
      if (name === '@me') { img.dataset.jxme = '1'; name = myName(); } else name = name.replace(/^@/, '');
      if (inWrap) {                                   // même avatar déjà en place ?
        if (img.dataset.jxdone === name) return;
        const w = img.parentElement;                  // le nom a changé : on refait
        img.hidden = false; delete img.dataset.jxdone;
        const fresh = makeAvatar(name, img);
        fresh.className = w.className;
        w.replaceWith(fresh);
        return;
      }
      // taille / arrondi de l'image d'origine pour que l'avatar s'y glisse exactement
      const cs = getComputedStyle(img);
      const r = img.getBoundingClientRect();
      const ph = document.createComment('');
      img.replaceWith(ph);
      const box = makeAvatar(name, img);              // l'image est replacée dans l'avatar
      ph.replaceWith(box);
      if (r.width > 4) { box.style.width = r.width + 'px'; box.style.height = r.height + 'px'; }
      else if (parseFloat(cs.width) > 4) { box.style.width = cs.width; box.style.height = cs.height; }
      box.style.borderRadius = cs.borderRadius && cs.borderRadius !== '0px' ? cs.borderRadius : '';
      return;
    }

    // l'image a reçu une vraie photo plus tard : on retire l'avatar généré
    if (inWrap && !raw.startsWith(PREFIX)) {
      const w = img.parentElement;
      img.hidden = false; delete img.dataset.jxdone; delete img.dataset.ph;
      w.replaceWith(img);
    }
  }

  const scan = (root) => {
    if (root.nodeType !== 1) return;
    if (root.tagName === 'IMG') convert(root);
    root.querySelectorAll && root.querySelectorAll('img[src^="' + PREFIX + '"], .jx-av > img').forEach(convert);
  };

  let pend = [], raf = 0;
  new MutationObserver((list) => {
    pend.push(...list);
    if (raf) return;
    raf = requestAnimationFrame(() => { const l = pend; pend = []; raf = 0; for (const m of l) { if (m.type === 'attributes') convert(m.target); else m.addedNodes.forEach(scan); } });
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });

  scan(document.documentElement);
  // petit effet de "réveil" au survol des lignes cliquables qui contiennent un avatar
  window.jxAvatar = (name) => `${PREFIX}${encodeURIComponent(name || '?')}`;

  /* ============================================================
     2) 4 BOÎTES À CÔTÉ DES STORIES
     Pour changer une image : remplace "img" par le lien DIRECT de
     l'image (clic droit > Copier l'adresse de l'image, https://i.pinimg.com/…jpg).
     Les liens "pin" de Pinterest (fr.pinterest.com/pin/…) sont des pages web,
     pas des images : ils servent ici de lien au clic ("href").
     ============================================================ */
  const BOXES = [
    { label: 'Inspiration', img: 'https://i.pinimg.com/736x/e3/08/be/e308be5148e96c50fd482059740d9ab6.jpg', href: 'https://i.pinimg.com/736x/e3/08/be/e308be5148e96c50fd482059740d9ab6.jpg' },
    { label: 'Découvrir', img: 'https://i.pinimg.com/736x/78/91/92/789192d7bd722d71f9231108884d64eb.jpg', href: 'https://i.pinimg.com/736x/78/91/92/789192d7bd722d71f9231108884d64eb.jpg' },
    { label: 'Tendance', img: 'https://i.pinimg.com/736x/9a/48/46/9a4846321397c6582f7d9cd775e5937a.jpg', href: 'https://i.pinimg.com/736x/9a/48/46/9a4846321397c6582f7d9cd775e5937a.jpg' },
    { label: 'Coup de cœur', img: 'https://i.pinimg.com/1200x/78/7c/7d/787c7d31b12097226a32a82e6fd8eee0.jpg', href: 'https://i.pinimg.com/1200x/78/7c/7d/787c7d31b12097226a32a82e6fd8eee0.jpg' },
  ];

  window.jxBoxes = BOXES;
  const GRADS = [
    'linear-gradient(160deg,#ff9a9e,#fad0c4)', 'linear-gradient(160deg,#a18cd1,#fbc2eb)',
    'linear-gradient(160deg,#84fab0,#8fd3f4)', 'linear-gradient(160deg,#f6d365,#fda085)',
  ];

  function addBoxes() {
    return; // les boîtes sont maintenant de vraies stories (ajoutées par jex-bridge.js)
    const strip = document.getElementById('storiesStrip');
    if (!strip) return;
    strip.classList.add('jx-has');                    // les 4 boîtes remplacent la rangée de stories
    if (strip.querySelector('.jx-box')) return;
    BOXES.forEach((b, i) => {
      const a = document.createElement('a');
      a.className = 'story-card jx-box';
      a.href = b.href; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.setAttribute('aria-label', b.label);
      a.style.animationDelay = (strip.children.length * 55) + 'ms';
      a.style.setProperty('--jx-g', GRADS[i % GRADS.length]);
      if (b.img) {
        const im = document.createElement('img');
        im.className = 'story-image'; im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer';
        im.src = b.img;
        im.addEventListener('error', () => im.remove());   // repli : dégradé
        a.appendChild(im);
      }
      const n = document.createElement('span');
      n.className = 'story-name'; n.textContent = b.label;
      a.appendChild(n);
      strip.appendChild(a);
    });
  }

  const boot = () => {
    addBoxes();
    const strip = document.getElementById('storiesStrip');
    if (strip) new MutationObserver(addBoxes).observe(strip, { childList: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  // les stories se redessinent parfois (bridge) : on vérifie aussi un instant
  setInterval(addBoxes, 700);                         // filet de sécurité : les boîtes sont toujours là

  /* l'avatar "moi" se met à jour dès que le pseudo est connu */
  setInterval(() => document.querySelectorAll('img[data-jxme]').forEach((i) => { if (i.dataset.jxdone && i.dataset.jxdone !== myName()) convert(i); }), 1200);

  /* miniatures YouTube : si la grande n'existe pas, on prend la HD classique */
  addEventListener('error', (e) => { const t = e.target; if (t && t.tagName === 'IMG' && /maxresdefault/.test(t.src)) t.src = t.src.replace('maxresdefault', 'hqdefault'); }, true);

  /* ============================================================
     3) PARTAGE (publications, vidéos News, profils) : lien, applis du téléphone, ou envoi à un utilisateur du site
     ============================================================ */
  const esc2 = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const toast = (m) => { try { (window.showToast || parent.showToast)(m); } catch { /* ignore */ } };
  window.jxShare = function (d) {
    if (typeof d === 'string') d = { title: d, url: arguments[1] };
    d = d || {}; const url = d.url || location.href, title = d.title || '', text = d.text || '';
    const api = window.jxApi || (parent !== window && parent.jxApi);
    document.querySelector('.jx-share')?.remove();
    const wrap = document.createElement('div'); wrap.className = 'jx-share';
    wrap.innerHTML = '<div class="jx-share-box" role="dialog" aria-label="Partager"><i class="jx-grip"></i><h3>Envoyer à des utilisateurs</h3>' +
      '<input class="jx-share-q" type="search" placeholder="Rechercher un utilisateur…" autocomplete="off">' +
      '<div class="jx-share-users"><p class="jx-share-empty">Chargement…</p></div>' +
      '<button class="jx-share-send" type="button" disabled>Envoyer</button>' +
      '<div class="jx-share-top"><button data-a="copy">🔗<span>Copier le lien</span></button>' + (navigator.share ? '<button data-a="native">📤<span>Autres applis</span></button>' : '') + '</div>' +
      '<button class="jx-share-x" data-a="close">Fermer</button></div>';
    document.body.appendChild(wrap);
    const box = wrap.querySelector('.jx-share-users'), sendBtn = wrap.querySelector('.jx-share-send'), q = wrap.querySelector('.jx-share-q');
    const picked = new Map();                                           // clé -> { convId, userId, name }
    const meId = () => { try { return String(((window.jxMe || parent.jxMe)() || {}).id || ''); } catch { return ''; } };
    const paint = (items) => {
      box.innerHTML = items.length ? '' : '<p class="jx-share-empty">Aucun utilisateur trouvé</p>';
      items.forEach((it) => {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.k = it.key;
        if (picked.has(it.key)) b.classList.add('on');
        b.innerHTML = '<span class="jx-ck">✓</span><img src="jxav:' + encodeURIComponent(it.name) + '" alt=""><span>' + esc2(it.name) + '</span>';
        b.onclick = () => { if (picked.has(it.key)) { picked.delete(it.key); b.classList.remove('on'); } else { picked.set(it.key, it); b.classList.add('on'); } sendBtn.disabled = !picked.size; sendBtn.textContent = picked.size ? 'Envoyer (' + picked.size + ')' : 'Envoyer'; };
        box.appendChild(b);
      });
    };
    let convs = [];
    (async () => {
      try {
        const l = await api('GET', '/api/conversations');
        convs = (Array.isArray(l) ? l : []).filter((c) => c.type !== 'group').map((c) => {
          const o = c.otherUser || (c.members || []).find((m) => String(m.id) !== meId()) || {};
          return { key: 'c' + (c.id || c._id), convId: String(c.id || c._id), userId: o.id, name: c.name || o.username || 'Discussion', uname: o.username };
        });
      } catch { /* ignore */ }
      paint(convs);
    })();
    let timer = 0;
    q.addEventListener('input', () => {
      clearTimeout(timer); const v = q.value.trim();
      if (!v) return paint(convs);
      timer = setTimeout(async () => {
        try {
          const r = await api('GET', '/api/users/search?q=' + encodeURIComponent(v));
          paint((Array.isArray(r) ? r : []).filter((u) => String(u.id) !== meId()).map((u) => {
            const c = convs.find((x) => String(x.userId) === String(u.id));
            return { key: c ? c.key : 'u' + u.id, convId: c && c.convId, userId: u.id, name: u.username };
          }));
        } catch { /* ignore */ }
      }, 250);
    });
    const body = () => d.image
      ? { type: 'image', url: d.image, content: ((title || '') + (text ? ' — ' + text : '')).slice(0, 190) }
      : { type: 'text', content: [title, text, url].filter(Boolean).join('\n').slice(0, 900) };
    sendBtn.onclick = async () => {
      sendBtn.disabled = true; sendBtn.textContent = 'Envoi…'; let ok = 0;
      for (const it of picked.values()) {
        try {
          let id = it.convId;
          if (!id) { const c = await api('POST', '/api/conversations/private', { userId: it.userId }); id = String(c.id || c._id || (c.conversation && (c.conversation.id || c.conversation._id))); }
          await api('POST', '/api/conversations/' + id + '/messages', { ...body(), clientId: 'n' + Date.now() + Math.random().toString(36).slice(2, 8) });
          if (d.image) await api('POST', '/api/conversations/' + id + '/messages', { type: 'text', content: url, clientId: 'n' + Date.now() + Math.random().toString(36).slice(2, 8) });
          ok++;
        } catch { /* on continue avec les autres */ }
      }
      toast(ok ? 'Envoyé à ' + ok + ' personne' + (ok > 1 ? 's' : '') : 'Envoi impossible'); if (ok) wrap.remove(); else { sendBtn.disabled = false; sendBtn.textContent = 'Réessayer'; }
    };
    wrap.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (e.target === wrap || (b && b.dataset.a === 'close')) return wrap.remove();
      if (!b) return;
      if (b.dataset.a === 'copy') { try { await navigator.clipboard.writeText(url); toast('Lien copié'); } catch { toast(url); } wrap.remove(); }
      else if (b.dataset.a === 'native') { try { await navigator.share({ title: title || text, text, url }); } catch { /* annulé */ } wrap.remove(); }
    });
  };
  addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-post-action="share"]'); if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const post = b.closest('.post-card'), who = post?.querySelector('.post-author strong')?.textContent || '';
    window.jxShare({ title: 'Publication de ' + who, text: (post?.querySelector('.post-copy')?.textContent || '').trim().slice(0, 140), image: post?.querySelector('.gallery-item img')?.src || '', url: location.origin + '/lapage/' + encodeURIComponent(who) });
  }, true);

  /* ============================================================
     4) Barre du haut (mobile) : disparaît pendant le scroll, revient quand il s'arrête
     ============================================================ */
  { let t = 0, last = 0; const bar = () => document.querySelector('.topbar');
    addEventListener('scroll', (e) => {
      const b = bar(); if (!b || innerWidth > 760) return;
      const y = e.target === document ? scrollY : e.target.scrollTop || 0;
      if (Math.abs(y - last) > 2) b.classList.add('jx-hide'); last = y;
      clearTimeout(t); t = setTimeout(() => b.classList.remove('jx-hide'), 220);
    }, true); }

  /* ============================================================
     5) THÈME SOMBRE « nuit éclairée » : fond indigo lumineux, surfaces violines, bulles néon qui montent.
        Aucun filtre sur les images : on repeint seulement les fonds clairs et les textes sombres.
     ============================================================ */
  const root = document.documentElement, framed = parent !== window;
  const isDark = () => { try { return localStorage.jx_dark === '1'; } catch { return false; } };
  const DARK_CSS = [
    'html.jx-dark{color-scheme:dark;--ink:#ecebff;--muted:#aeaadf;--subtle:#8c88c4;--line:rgba(167,139,250,.22);--wash:#23265c;--blue-soft:rgba(99,102,241,.22);',
    '--color-bg:#181a3e;--color-surface:#23265c;--color-surface-2:#2b2e6a;--color-surface-3:#353979;--color-text:#ecebff;--color-text-muted:#aeaadf;--color-border:rgba(167,139,250,.22)}',
    'html.jx-dark{background:radial-gradient(900px 520px at 50% 108%,rgba(168,85,247,.42),transparent 66%),radial-gradient(700px 420px at 92% -6%,rgba(59,130,246,.22),transparent 62%),radial-gradient(600px 400px at 0% 40%,rgba(139,92,246,.14),transparent 60%),linear-gradient(180deg,#15183d 0%,#1d1b4d 58%,#2b2062 100%) fixed!important}',
    'html.jx-dark body{background:transparent!important;color:#ecebff}',
    '.jx-d-clear{background-color:transparent!important}',
    '.jx-d-surf{background-color:rgba(38,41,98,.88)!important}',
    '.jx-d-surf2{background-color:rgba(52,56,122,.78)!important}',
    '.jx-d-txt{color:#ecebff!important}.jx-d-mut{color:#aeaadf!important}',
    '.jx-d-bd{border-color:rgba(167,139,250,.24)!important}',
    'html.jx-dark ::placeholder{color:#8f8bc4!important}html.jx-dark input,html.jx-dark textarea{caret-color:#c4b5fd}',
    'html.jx-dark ::-webkit-scrollbar-thumb{background:rgba(167,139,250,.35);border-radius:8px}',
    'html.jx-dark .post-card,html.jx-dark .modal,html.jx-dark .account-menu{box-shadow:0 0 22px rgba(139,92,246,.18)!important}',
  ].join('\n');
  const num = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const spread = (o) => Math.max(o.r, o.g, o.b) - Math.min(o.r, o.g, o.b);
  const SKIP = /^(IMG|VIDEO|CANVAS|SVG|PATH|IFRAME|SCRIPT|STYLE|LINK|META|HEAD|BR|SOURCE|USE|CIRCLE|RECT|G|DEFS|LINE|POLYLINE|POLYGON)$/i;
  const paintEl = (el, win) => {
    if (el.nodeType !== 1 || SKIP.test(el.tagName) || el.id === 'jxDarkBtn' || el.closest('.jx-av,#jxBubbles')) return;
    const cs = win.getComputedStyle(el); if (cs.display === 'none') return;
    const bg = num(cs.backgroundColor), cl = el.classList;
    if (bg && bg.a > 0.5 && Math.min(bg.r, bg.g, bg.b) >= 225 && spread(bg) <= 40) {
      const r = el.getBoundingClientRect(), big = r.width > win.innerWidth * 0.6 && r.height > win.innerHeight * 0.5;
      cl.add((big && cs.position !== 'fixed' && cs.position !== 'absolute') || el === el.ownerDocument.body ? 'jx-d-clear' : (Math.min(bg.r, bg.g, bg.b) >= 248 ? 'jx-d-surf' : 'jx-d-surf2'));
    }
    const tx = num(cs.color);
    if (tx && tx.a > 0.4 && spread(tx) <= 70) {
      const mx = Math.max(tx.r, tx.g, tx.b);
      if (mx <= 100) cl.add('jx-d-txt'); else if (mx <= 175) cl.add('jx-d-mut');
    }
    if (cs.borderTopWidth !== '0px' || cs.borderBottomWidth !== '0px' || cs.borderLeftWidth !== '0px') {
      const bc = num(cs.borderTopColor) || num(cs.borderBottomColor);
      if (bc && bc.a > 0.05 && Math.min(bc.r, bc.g, bc.b) >= 190 && spread(bc) <= 50) cl.add('jx-d-bd');
    }
  };
  const docs = new WeakMap();                                           // document -> { obs, style }
  const paintTree = (n, win) => { if (n.nodeType !== 1) return; paintEl(n, win); const all = n.querySelectorAll('*'); let i = 0;
    const step = () => { const end = Math.min(i + 300, all.length); for (; i < end; i++) paintEl(all[i], win); if (i < all.length) win.requestAnimationFrame(step); }; step(); };
  const enable = (d) => {
    const win = d.defaultView; if (!win || !d.documentElement || docs.has(d)) return;
    const st = d.createElement('style'); st.id = 'jxDarkCss'; st.textContent = DARK_CSS; (d.head || d.documentElement).appendChild(st);
    d.documentElement.classList.add('jx-dark');
    const pending = new Set(); let t = 0;
    const obs = new win.MutationObserver((list) => { list.forEach((m) => m.addedNodes.forEach((n) => pending.add(n))); if (!t) t = win.setTimeout(() => { t = 0; pending.forEach((n) => paintTree(n, win)); pending.clear(); }, 60); });
    obs.observe(d.documentElement, { childList: true, subtree: true });
    docs.set(d, { obs, st });
    if (d.body) paintTree(d.body, win); else win.addEventListener('DOMContentLoaded', () => paintTree(d.body, win));
    setTimeout(() => d.body && paintTree(d.body, win), 1500);            // 2e passe : contenus chargés après coup
  };
  const disable = (d) => {
    const x = docs.get(d); d.documentElement.classList.remove('jx-dark'); if (!x) return;
    x.obs.disconnect(); x.st.remove(); docs.delete(d);
    d.querySelectorAll('.jx-d-clear,.jx-d-surf,.jx-d-surf2,.jx-d-txt,.jx-d-mut,.jx-d-bd').forEach((e) => e.classList.remove('jx-d-clear', 'jx-d-surf', 'jx-d-surf2', 'jx-d-txt', 'jx-d-mut', 'jx-d-bd'));
  };
  const syncDoc = (d) => { try { if (isDark()) enable(d); else disable(d); } catch { /* ignore */ } };
  const syncFrames = () => document.querySelectorAll('iframe').forEach((f) => { try { const d = f.contentDocument; if (d && d.documentElement && d.readyState !== 'loading') syncDoc(d); } catch { /* autre site */ } });

  /* bulles néon violettes : toutes petites, elles montent du bas vers le haut */
  let bub = null;
  const bubbles = (on) => {
    if (!on) { if (bub) { cancelAnimationFrame(bub.raf); bub.cv.remove(); bub = null; } return; }
    if (bub) return;
    const cv = document.createElement('canvas'); cv.id = 'jxBubbles';
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:900';
    document.body.appendChild(cv); const g = cv.getContext('2d'); let W = 0, H = 0;
    const size = () => { const r = devicePixelRatio || 1; W = cv.width = innerWidth * r; H = cv.height = innerHeight * r; g.setTransform(r, 0, 0, r, 0, 0); W = innerWidth; H = innerHeight; };
    size(); addEventListener('resize', size);
    const COL = ['168,85,247', '192,132,252', '217,70,239', '139,92,246', '124,58,237'];
    const mk = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: .8 + Math.random() * 2.6, v: .25 + Math.random() * .8, ph: Math.random() * 6.28, sw: .3 + Math.random() * .9, c: COL[(Math.random() * COL.length) | 0], a: .35 + Math.random() * .55 });
    const N = innerWidth < 760 ? 38 : 70, P = Array.from({ length: N }, () => mk(true)); let tt = 0;
    const loop = () => {
      g.clearRect(0, 0, W, H); tt += .016;
      P.forEach((p, i) => {
        p.y -= p.v; p.x += Math.sin(tt * p.sw + p.ph) * .35;
        if (p.y < -12) P[i] = mk(false);
        const fade = Math.min(1, p.y / (H * .35)) * p.a;                    // elles s'éteignent en montant
        const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        gr.addColorStop(0, 'rgba(' + p.c + ',' + fade + ')'); gr.addColorStop(.25, 'rgba(' + p.c + ',' + fade * .55 + ')'); gr.addColorStop(1, 'rgba(' + p.c + ',0)');
        g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * 5, 0, 6.283); g.fill();
        g.fillStyle = 'rgba(245,225,255,' + fade + ')'; g.beginPath(); g.arc(p.x, p.y, p.r * .7, 0, 6.283); g.fill();
      });
      bub.raf = requestAnimationFrame(loop);
    };
    bub = { cv, raf: requestAnimationFrame(loop) };
  };

  const apply = () => {
    syncDoc(document);
    const b = document.getElementById('jxDarkBtn'); if (b) { b.textContent = isDark() ? '☀️' : '🌙'; b.setAttribute('aria-label', isDark() ? 'Thème clair' : 'Thème sombre'); }
    if (!framed) { bubbles(isDark() && !!document.body); syncFrames(); }
  };
  window.jxToggleDark = () => { try { localStorage.jx_dark = isDark() ? '0' : '1'; } catch { /* ignore */ } apply(); };
  if (!framed) {
    const mk = () => { if (document.getElementById('jxDarkBtn') || !document.body) return; const b = document.createElement('button'); b.id = 'jxDarkBtn'; b.type = 'button'; b.onclick = window.jxToggleDark; document.body.appendChild(b); apply(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mk); else mk();
    setInterval(syncFrames, 1000);
  }                                                                       // dans une iframe : le document parent s'en charge
})();
