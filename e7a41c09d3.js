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
     5) THÈME SOMBRE (bouton rond lune/soleil, choix mémorisé)
     ============================================================ */
  const root = document.documentElement, framed = parent !== window;
  if (framed) root.classList.add('jx-framed');
  const isDark = () => { try { return localStorage.jx_dark === '1'; } catch { return false; } };
  const MEDIA = 'html.jx-dark img,html.jx-dark video,html.jx-dark canvas,html.jx-dark .jx-av,html.jx-dark .story-add,html.jx-dark iframe[src*="youtube"]{filter:invert(1) hue-rotate(180deg)}html.jx-dark .player-stage{background:#fff!important}';
  const syncFrames = () => document.querySelectorAll('iframe').forEach((f) => {
    try {
      const d = f.contentDocument; if (!d || !d.documentElement) return;
      d.documentElement.classList.add('jx-framed'); d.documentElement.classList.toggle('jx-dark', isDark());
      if (!d.getElementById('jxDarkCss') && d.head) { const st = d.createElement('style'); st.id = 'jxDarkCss'; st.textContent = MEDIA; d.head.appendChild(st); }
    } catch { /* iframe d'un autre site */ }
  });
  const apply = () => { root.classList.toggle('jx-dark', isDark()); const b = document.getElementById('jxDarkBtn'); if (b) { b.textContent = isDark() ? '☀️' : '🌙'; b.setAttribute('aria-label', isDark() ? 'Thème clair' : 'Thème sombre'); } syncFrames(); };
  window.jxToggleDark = () => { try { localStorage.jx_dark = isDark() ? '0' : '1'; } catch { /* ignore */ } apply(); };
  apply();
  if (!framed) {
    const mk = () => { if (document.getElementById('jxDarkBtn') || !document.body) return; const b = document.createElement('button'); b.id = 'jxDarkBtn'; b.type = 'button'; b.onclick = window.jxToggleDark; document.body.appendChild(b); apply(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mk); else mk();
    setInterval(syncFrames, 1000);
  } else { addEventListener('storage', apply); setInterval(() => root.classList.toggle('jx-dark', isDark()), 1000); }
})();
