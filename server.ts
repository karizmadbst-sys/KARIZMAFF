import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  getAdminSnapshot,
  getPublicSiteConfig,
  getRateLimitMaxPerMinute,
  recordLookupOutcome,
  recordVisitorActivity,
  resetLiveStats,
  updateAdSenseConfig,
  updateSiteSettings,
  updateSocialLinks,
  updateTextOverrides,
  updateThemeConfig,
} from './server/adminStore.ts';
import { verifyBearerFirebaseToken } from './server/auth.ts';
import { getProviderStatuses, lookupFreeFireAccount } from './server/providers/adapters.ts';
import { SUPPORTED_REGIONS } from './server/providers/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Lightweight per-IP rate limiter (default 30 req/min, configurable by verified admin)
const RATE_WINDOW_MS = 60 * 1000;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

const ALLOWED_REGION_SET = new Set<string>(SUPPORTED_REGIONS);

function getClientKey(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(clientKey: string): boolean {
  const now = Date.now();
  const maxAllowed = getRateLimitMaxPerMinute();
  const bucket = rateBuckets.get(clientKey);
  if (!bucket || now >= bucket.resetAt) {
    rateBuckets.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= maxAllowed) {
    return false;
  }
  bucket.count += 1;
  return true;
}

// Periodic cleanup of expired rate limit buckets
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets.entries()) {
    if (now >= v.resetAt) rateBuckets.delete(k);
  }
}, 5 * 60 * 1000).unref();

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Basic security headers for API & HTML responses
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'karizma-ff-checker' });
  });

  // Public non-sensitive site display config (no provider names, no secrets, no admin info)
  app.get('/api/site-config', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    recordVisitorActivity(getClientKey(req), '/');
    res.json({ ok: true, ...getPublicSiteConfig() });
  });

  const requireAdmin = async (
    req: express.Request,
    res: express.Response,
  ): Promise<{ uid: string; email: string } | null> => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    const verified = await verifyBearerFirebaseToken(req);
    if (verified.status !== 'ok') {
      res.status(401).json({
        ok: false,
        code: 'UNAUTHORIZED',
        message: 'Authentication required.',
      });
      return null;
    }
    if (!verified.user.isAdmin) {
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN',
        message: 'Administrator access required.',
      });
      return null;
    }
    return { uid: verified.user.uid, email: verified.user.email };
  };

  app.get('/api/admin/session', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    res.json({ ok: true, isAdmin: true, email: admin.email });
  });

  const handleAdminProviders = async (req: express.Request, res: express.Response) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    res.json({
      ok: true,
      providers: getProviderStatuses(),
      customProviderConfigured: Boolean(process.env.FF_API_URL?.trim()),
      globInfoEnabled: process.env.ENABLE_GLOB_INFO?.trim().toLowerCase() === 'true',
    });
  };

  app.get('/api/providers/status', handleAdminProviders);
  app.get('/api/admin/providers', handleAdminProviders);

  app.get('/api/admin/overview', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    res.json({
      ok: true,
      adminEmail: admin.email,
      providers: getProviderStatuses(),
      customProviderConfigured: Boolean(process.env.FF_API_URL?.trim()),
      globInfoEnabled: process.env.ENABLE_GLOB_INFO?.trim().toLowerCase() === 'true',
      ...getAdminSnapshot(),
    });
  });

  app.put('/api/admin/adsense', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const outcome = updateAdSenseConfig(req.body);
    if (!outcome.ok) {
      res.status(400).json({ ok: false, message: outcome.message });
      return;
    }
    res.json({ ok: true, adsense: outcome.adsense });
  });

  app.put('/api/admin/settings', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const outcome = updateSiteSettings(req.body);
    if (!outcome.ok) {
      res.status(400).json({ ok: false, message: outcome.message });
      return;
    }
    res.json({ ok: true, settings: outcome.settings });
  });

  app.put('/api/admin/theme', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const outcome = updateThemeConfig(req.body);
    if (!outcome.ok) {
      res.status(400).json({ ok: false, message: outcome.message });
      return;
    }
    res.json({ ok: true, theme: outcome.theme });
  });

  app.put('/api/admin/texts', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const outcome = updateTextOverrides(req.body);
    if (!outcome.ok) {
      res.status(400).json({ ok: false, message: outcome.message });
      return;
    }
    res.json({ ok: true, texts: outcome.texts });
  });

  app.put('/api/admin/socials', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const outcome = updateSocialLinks(req.body);
    if (!outcome.ok) {
      res.status(400).json({ ok: false, message: outcome.message });
      return;
    }
    res.json({ ok: true, socials: outcome.socials });
  });

  app.post('/api/admin/stats/reset', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    resetLiveStats();
    res.json({ ok: true, ...getAdminSnapshot() });
  });

  // Raw, unmodified byte-for-byte pass-through for authentic Free Fire PNG avatars (zero re-encoding/compression)
  app.get('/api/avatar', async (req, res) => {
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!/^\d{5,13}$/.test(rawId)) {
      res.status(400).json({ ok: false, message: 'Invalid avatar ID.' });
      return;
    }
    const upstreamUrl = `https://garenaow.freefirelikes.com/GetOneDb?uid=${encodeURIComponent(rawId)}&format=png`;
    try {
      const upstream = await fetch(upstreamUrl, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'image/png',
          'User-Agent': 'KARIZMA-FF-CHECKER/1.0',
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!upstream.ok) {
        res.status(upstream.status === 404 ? 404 : 502).end();
        return;
      }
      const contentType = upstream.headers.get('content-type') || '';
      if (!contentType.toLowerCase().startsWith('image/')) {
        res.status(502).end();
        return;
      }
      const buffer = Buffer.from(await upstream.arrayBuffer());
      if (buffer.length === 0) {
        res.status(502).end();
        return;
      }
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('Cache-Control', 'public, max-age=3600, no-transform');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(buffer);
    } catch {
      res.status(502).end();
    }
  });

  app.get('/api/account', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');

    const authCheck = await verifyBearerFirebaseToken(req);
    const isAdmin = authCheck.status === 'ok' && authCheck.user.isAdmin;

    const clientKey = getClientKey(req);
    recordVisitorActivity(clientKey, '/api/account');

    if (getPublicSiteConfig().maintenanceMode && !isAdmin) {
      res.status(503).json({
        ok: false,
        code: 'PROVIDER_UNAVAILABLE',
        message: 'The website is currently undergoing scheduled maintenance. Please check back soon.',
      });
      return;
    }

    if (!checkRateLimit(clientKey)) {
      recordLookupOutcome({
        uid: typeof req.query.uid === 'string' ? req.query.uid.trim() : '',
        region: typeof req.query.region === 'string' ? req.query.region.trim().toUpperCase() : 'AUTO',
        status: 'rate_limited',
      });
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many lookups from this address. Please wait a minute and try again.',
        ...(isAdmin ? { attemptedProviders: [] } : {}),
      });
      return;
    }

    const rawUid = typeof req.query.uid === 'string' ? req.query.uid.trim() : '';
    const rawRegion = typeof req.query.region === 'string' ? req.query.region.trim().toUpperCase() : 'AUTO';

    if (!/^\d{5,15}$/.test(rawUid)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_UID',
        message: 'Please enter a valid numeric Free Fire UID (5 to 15 digits).',
        ...(isAdmin ? { attemptedProviders: [] } : {}),
      });
      return;
    }

    const region = ALLOWED_REGION_SET.has(rawRegion) ? rawRegion : 'AUTO';

    try {
      const outcome = await lookupFreeFireAccount(rawUid, region);
      if (outcome.ok && outcome.account) {
        // Double-check strict UID match before sending response
        if (outcome.account.uid !== rawUid) {
          recordLookupOutcome({
            uid: rawUid,
            region,
            status: 'error',
            attemptedProviders: outcome.attemptedProviders,
          });
          res.status(502).json({
            ok: false,
            code: 'PROVIDER_UNAVAILABLE',
            message: 'Unable to verify account data for this UID right now. Please try again later.',
            ...(isAdmin
              ? {
                  attemptedProviders: outcome.attemptedProviders,
                  diagnostics: outcome.diagnostics,
                }
              : {}),
          });
          return;
        }
        recordLookupOutcome({
          uid: rawUid,
          region: outcome.account.region || region,
          status: 'ok',
          attemptedProviders: outcome.attemptedProviders,
          succeededProvider: outcome.account.provider,
        });
        res.json({
          ok: true,
          account: isAdmin
            ? outcome.account
            : { ...outcome.account, provider: 'verified' },
          ...(isAdmin ? { attemptedProviders: outcome.attemptedProviders } : {}),
          cached: false,
        });
        return;
      }

      const status =
        outcome.code === 'RATE_LIMITED'
          ? 429
          : outcome.code === 'NOT_FOUND'
            ? 404
            : 503;

      recordLookupOutcome({
        uid: rawUid,
        region,
        status:
          outcome.code === 'RATE_LIMITED'
            ? 'rate_limited'
            : outcome.code === 'NOT_FOUND'
              ? 'not_found'
              : 'error',
        attemptedProviders: outcome.attemptedProviders,
      });

      const publicMessage =
        outcome.code === 'RATE_LIMITED'
          ? 'Too many requests right now. Please wait a moment and try again.'
          : outcome.code === 'NOT_FOUND'
            ? 'No verified Free Fire account data was found for this UID in the selected region. Try selecting the specific server region and check again.'
            : 'Live account data is currently unavailable. No fake or estimated account data was generated.';

      res.status(status).json({
        ok: false,
        code: outcome.code || 'PROVIDER_UNAVAILABLE',
        message: isAdmin ? outcome.message || publicMessage : publicMessage,
        ...(isAdmin
          ? {
              attemptedProviders: outcome.attemptedProviders,
              diagnostics: outcome.diagnostics,
            }
          : {}),
      });
    } catch {
      recordLookupOutcome({
        uid: rawUid,
        region,
        status: 'error',
      });
      res.status(502).json({
        ok: false,
        code: 'PROVIDER_UNAVAILABLE',
        message: 'Unable to complete the lookup right now. No fake data was generated.',
        ...(isAdmin ? { attemptedProviders: [] } : {}),
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KARIZMA FF CHECKER server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
