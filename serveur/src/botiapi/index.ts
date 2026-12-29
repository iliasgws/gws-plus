import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { getConfig } from '../config.js';
import { buildActualitesRouter } from './actualites.js';
import { buildAuthRouter } from './auth.js';
import { botiError, botiSend } from './common.js';
import { buildDocumentsRouter } from './documents.js';
import { buildMessagesRouter } from './messages.js';
import { buildScolariteRouter } from './scolarite.js';
import { buildShopRouter } from './shop.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 10, fields: 100 },
});

export function buildBotiapiRouter(): Router {
  const router = Router();
  const config = getConfig();

  router.use(
    '/p/:slug/botiapi',
    (req: Request, res: Response, next: NextFunction) => {
      if (req.params.slug !== config.schoolSlug) {
        botiSend(res, botiError('École introuvable'));
        return;
      }
      next();
    },
    upload.any(),
    buildAuthRouter(),
    buildScolariteRouter(),
    buildActualitesRouter(),
    buildMessagesRouter(),
    buildDocumentsRouter(),
    buildShopRouter(),
    (req: Request, res: Response) => {
      botiSend(res, botiError(`Endpoint inconnu (${req.method})`));
    },
  );

  // Alias pratique sans slug pour les configurations locales simples.
  router.use(
    '/botiapi',
    upload.any(),
    buildAuthRouter(),
    buildScolariteRouter(),
    buildActualitesRouter(),
    buildMessagesRouter(),
    buildDocumentsRouter(),
    buildShopRouter(),
    (req: Request, res: Response) => {
      botiSend(res, botiError(`Endpoint inconnu (${req.method})`));
    },
  );

  return router;
}
