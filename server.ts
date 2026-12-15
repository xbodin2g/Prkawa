import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import yts from 'yt-search';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const portArgIdx = process.argv.indexOf('--port');
const cliPort = portArgIdx !== -1 ? Number(process.argv[portArgIdx + 1]) : NaN;
const PORT =
  Number.isFinite(cliPort) && cliPort > 0
    ? cliPort
    : process.env.NODE_ENV === 'production'
      ? Number(process.env.PORT) || 3000
      : 3000;

interface YtTrackResult {
  videoId: string;
  title: string;
  author: string;
  seconds: number;
  timestamp: string;
  thumbnail: string;
  url: string;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry<YtTrackResult[]>>();
const CACHE_TTL_MS = 1000 * 60 * 60;

app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/yt/search', async (req, res) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (!rawQuery) {
    res.status(400).json({ error: 'Paramètre q manquant.' });
    return;
  }

  const cacheKey = rawQuery.toLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    res.json({ results: cached.value, cached: true });
    return;
  }

  try {
    const result = await yts(rawQuery);
    const videos: YtTrackResult[] = (result.videos || [])
      .filter((v) => v.videoId && v.seconds > 20 && v.seconds < 900)
      .slice(0, 8)
      .map((v) => ({
        videoId: v.videoId,
        title: v.title,
        author: v.author?.name || 'YouTube',
        seconds: v.seconds,
        timestamp: v.timestamp,
        thumbnail: v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`,
        url: v.url,
      }));

    searchCache.set(cacheKey, {
      value: videos,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    res.json({ results: videos, cached: false });
  } catch (err) {
    console.error('yt-search error:', err);
    res.status(502).json({ error: 'Impossible de contacter YouTube pour le moment.' });
  }
});

interface CaptionLine {
  start: number;
  duration: number;
  text: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

app.get('/api/yt/captions', async (req, res) => {
  const videoId = typeof req.query.videoId === 'string' ? req.query.videoId.trim() : '';
  if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
    res.status(400).json({ error: 'Identifiant vidéo invalide.' });
    return;
  }

  try {
    const watchRes = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
      },
    });
    const html = await watchRes.text();
    const match = html.match(/"captionTracks":(\[.*?\])/);
    if (!match) {
      res.json({ available: false, lines: [] });
      return;
    }

    const tracks = JSON.parse(match[1]) as Array<{
      baseUrl: string;
      languageCode: string;
      kind?: string;
    }>;

    const preferred =
      tracks.find((t) => t.languageCode.startsWith('fr') && t.kind !== 'asr') ||
      tracks.find((t) => t.languageCode.startsWith('fr')) ||
      tracks.find((t) => t.languageCode.startsWith('en') && t.kind !== 'asr') ||
      tracks[0];

    if (!preferred?.baseUrl) {
      res.json({ available: false, lines: [] });
      return;
    }

    const captionRes = await fetch(`${preferred.baseUrl}&fmt=json3`);
    if (!captionRes.ok) {
      res.json({ available: false, lines: [] });
      return;
    }

    const json3 = (await captionRes.json()) as {
      events?: Array<{
        tStartMs?: number;
        dDurationMs?: number;
        segs?: Array<{ utf8?: string }>;
      }>;
    };

    const lines: CaptionLine[] = [];
    for (const ev of json3.events || []) {
      if (!ev.segs || typeof ev.tStartMs !== 'number') continue;
      const text = decodeHtmlEntities(ev.segs.map((s) => s.utf8 || '').join(''));
      if (!text || /^\[.*\]$/.test(text) || text === '♪') continue;
      lines.push({
        start: Math.floor(ev.tStartMs / 1000),
        duration: Math.max(2, Math.round((ev.dDurationMs || 3000) / 1000)),
        text: text.replace(/♪/g, '').trim(),
      });
    }

    res.json({
      available: lines.length >= 4,
      language: preferred.languageCode,
      lines,
    });
  } catch (err) {
    console.error('yt captions error:', err);
    res.json({ available: false, lines: [] });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Professeur Kawa server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
