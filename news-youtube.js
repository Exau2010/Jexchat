'use strict';
// Page News : vidéos YouTube (la clé YOUTUBE_API_KEY reste sur le serveur) + fichier de liaison du nouveau design.
const path = require('path');
const CHANNELS = ['LaPatience','ypk_ya2ne','micloue','bloommediafr','Le_CatoMinor','Finary','cyprien','BibleProject-Français','informationia','SimplyAnimatedVisuals','tetoun','zequoiza','mae.stream','5thavenuetx','HugoDecrypte','ScienceEtonnante','Micode','Underscore_'];
const POPULAR = { Musique: 10, 'Jeux vidéo': 20, Voyages: 19, Technologie: 28, Cuisine: 26, Sport: 17, Animation: 1, Nature: 15 };
let cache = null, at = 0, pending = null;
async function yt(route, params) {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${route}?${new URLSearchParams({ ...params, key: process.env.YOUTUBE_API_KEY })}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('YouTube ' + r.status);
  return (await r.json()).items || [];
}
const secs = (d) => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || '') || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };
async function build() {
  const ids = new Map();
  await Promise.allSettled([
    ...CHANNELS.map(async (h) => {
      const [c] = await yt('channels', { part: 'contentDetails', forHandle: '@' + h });
      if (!c) return;
      (await yt('playlistItems', { part: 'contentDetails', playlistId: c.contentDetails.relatedPlaylists.uploads, maxResults: 25 })).forEach((i) => ids.set(i.contentDetails.videoId, 'Tout'));
    }),
    ...Object.entries(POPULAR).map(async ([cat, id]) => (await yt('videos', { part: 'id', chart: 'mostPopular', regionCode: 'FR', videoCategoryId: id, maxResults: 8 })).forEach((v) => ids.set(v.id, cat))),
    // La recherche coûte 100 unités de quota : seulement deux, au rythme du cache.
    ...[['Podcasts', { q: 'podcast français' }], ['En direct', { eventType: 'live', q: 'direct' }], ['Tout', { q: '#shorts', videoDuration: 'short', maxResults: 40 }], ['Tout', { q: '#shorts humour', videoDuration: 'short', maxResults: 40 }], ['Tout', { q: '#shorts musique', videoDuration: 'short', maxResults: 40 }]].map(async ([cat, p]) => (await yt('search', { part: 'id', type: 'video', relevanceLanguage: 'fr', order: 'viewCount', maxResults: 8, ...p })).forEach((v) => ids.set(v.id.videoId, cat))),
  ]);
  const all = [...ids.keys()], out = [];
  for (let i = 0; i < all.length; i += 50) out.push(...await yt('videos', { part: 'snippet,statistics,contentDetails', id: all.slice(i, i + 50).join(',') }));
  return out.sort((a, b) => b.snippet.publishedAt.localeCompare(a.snippet.publishedAt)).map((v) => ({
    id: v.id, title: v.snippet.title, channel: v.snippet.channelTitle, category: ids.get(v.id), image: (v.snippet.thumbnails.maxres || v.snippet.thumbnails.standard || v.snippet.thumbnails.high || v.snippet.thumbnails.medium).url,
    views: +v.statistics.viewCount || 0, likes: +v.statistics.likeCount || 0, date: v.snippet.publishedAt, seconds: secs(v.contentDetails.duration),
    live: v.snippet.liveBroadcastContent === 'live', description: (v.snippet.description || '').slice(0, 600),
  }));
}
const refresh = () => { if (!process.env.YOUTUBE_API_KEY || pending) return; pending = build().then((v) => { if (v.length) { cache = v; at = Date.now(); } }).catch((e) => console.warn('[News]', e.message)).finally(() => { pending = null; }); };
exports.mount = (app, sec) => {
  setTimeout(refresh, 2000); setInterval(refresh, 3 * 3600e3).unref?.(); // le cache est prêt avant la première visite
  app.get('/jex-bridge.js', (req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(__dirname, 'jex-bridge.js')); });
  app.get('/api/news', sec.requireAuth, async (req, res) => {
    if (!process.env.YOUTUBE_API_KEY) return res.status(503).json({ error: 'Clé YouTube absente.' });
    try {
      if (!cache) { refresh(); await pending; } else if (Date.now() - at > 3 * 3600e3) refresh();
      res.setHeader('Cache-Control', 'no-store'); // contenu mélangé à chaque actualisation
      const l = (cache || []).slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
      res.json(l);
    } catch (e) { console.warn('[News]', e.message); res.status(502).json({ error: 'News indisponibles.' }); }
  });
};
