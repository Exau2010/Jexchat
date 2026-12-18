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

  function convert(img) {
    if (!(img instanceof HTMLImageElement)) return;
    const raw = img.getAttribute('src') || '';
    const inWrap = img.parentElement && img.parentElement.classList.contains('jx-av');

    if (raw.startsWith(PREFIX)) {
      const name = (decodeURIComponent(raw.slice(PREFIX.length)) || '?').trim().replace(/^@/, '');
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
})();
