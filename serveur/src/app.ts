import cookieParser from 'cookie-parser';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import { buildApiRouter } from './api/index.js';
import { buildBotiapiRouter } from './botiapi/index.js';
import { botiError, botiSend } from './botiapi/common.js';
import { getConfig } from './config.js';
import { query } from './db.js';
import { mediaFileExists, resolveSignedMedia, storagePath } from './media.js';

const EMPTY_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180" viewBox="0 0 240 180"><rect width="240" height="180" rx="18" fill="#f4f1e8"/><circle cx="120" cy="74" r="30" fill="none" stroke="#b9b2a0" stroke-width="6"/><path d="M104 74h32M120 58v32" stroke="#b9b2a0" stroke-width="6" stroke-linecap="round"/><text x="120" y="138" font-family="sans-serif" font-size="15" fill="#8a8474" text-anchor="middle">Aucune donnée</text></svg>`;

export function createApp(): express.Express {
  const config = getConfig();
  const app = express();
  app.disable('x-powered-by');

  // CORS pour l'espace web enseignant (cookie de session + bearer).
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.header('origin');
    if (origin) {
      const allowed = config.corsOrigins.includes(origin);
      if (allowed) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
      } else if (req.path.startsWith('/api') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        res.status(403).json({ error: 'forbidden_origin', message: 'Origine non autorisée' });
        return;
      }
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(cookieParser());
  app.use(express.json({ limit: '3mb' }));
  app.use(express.urlencoded({ extended: true, limit: '3mb' }));

  // Santé.
  app.get('/health', async (_req, res) => {
    try {
      await query('SELECT 1');
      res.status(200).json({ status: 'ok', db: 'ok', time: new Date().toISOString() });
    } catch (error) {
      res.status(503).json({ status: 'error', db: 'unavailable', message: (error as Error).message });
    }
  });
  app.get('/healthz', (_req, res) => res.redirect(307, '/health'));

  // Ressources publiques minimales (icônes d'état vide).
  app.get('/assets/empty.svg', (_req, res) => {
    res.type('image/svg+xml').setHeader('Cache-Control', 'public, max-age=3600');
    res.send(EMPTY_SVG);
  });

  // Médias signés : {PUBLIC_URL}/view/<jeton>.<expiration>/<taille>/<storage_key>
  app.use('/view', (req: Request, res: Response) => {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.status(405).json({ error: 'method_not_allowed', message: 'Méthode non autorisée' });
      return;
    }
    resolveSignedMedia(req.path)
      .then((resolved) => {
        if (!resolved.ok) {
          res
            .status(403)
            .json({ error: resolved.reason === 'expired' ? 'media_expired' : 'media_invalid', message: 'Lien média expiré ou invalide' });
          return;
        }
        const media = resolved.media;
        if (!mediaFileExists(media.storage_key)) {
          res.status(404).json({ error: 'not_found', message: 'Média introuvable' });
          return;
        }
        res.setHeader('Content-Type', media.mime_type || 'application/octet-stream');
        res.setHeader('Content-Length', String(media.size_bytes));
        res.setHeader('Cache-Control', 'private, max-age=300');
        const inline = /^(image\/|audio\/|video\/|application\/pdf|text\/)/.test(media.mime_type || '');
        res.setHeader(
          'Content-Disposition',
          `${inline ? 'inline' : 'attachment'}; filename="${media.original_name.replace(/["\\\r\n]/g, '_')}"`,
        );
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        const stream = fs.createReadStream(storagePath(media.storage_key));
        stream.on('error', () => {
          if (!res.headersSent) res.status(500).json({ error: 'server_error', message: 'Lecture impossible' });
          else res.end();
        });
        stream.pipe(res);
      })
      .catch(() => {
        res.status(500).json({ error: 'server_error', message: 'Erreur serveur' });
      });
  });

  // Façade compatible Boti (enveloppe HTTP 200).
  app.use(buildBotiapiRouter());

  // API REST propre.
  app.use('/api', buildApiRouter());

  // 404.
  app.use((req: Request, res: Response) => {
    if (req.path.includes('/botiapi')) {
      botiSend(res, botiError(`Endpoint inconnu (${req.method})`));
      return;
    }
    res.status(404).json({ error: 'not_found', message: 'Route inconnue' });
  });

  // Erreurs (JSON, multipart, base).
  app.use((error: Error & { name?: string; code?: string }, req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return;
    const isBoti = req.path.includes('/botiapi');
    if (isBoti) {
      botiSend(res, botiError('Requête invalide'));
      return;
    }
    if (error.name === 'MulterError' || error.name === 'SyntaxError') {
      res.status(400).json({ error: 'bad_request', message: 'Requête invalide' });
      return;
    }
    console.error(`request ${req.method} ${req.path}:`, error.message);
    res.status(500).json({ error: 'server_error', message: 'Erreur serveur' });
  });

  return app;
}
