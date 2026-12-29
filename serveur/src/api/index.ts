import { Router } from 'express';
import { buildApiAuthRouter } from './auth.js';
import { authStaff } from './helpers.js';
import { buildBoutiqueResourcesRouter } from './resources-boutique.js';
import { buildCommunicationResourcesRouter } from './resources-communication.js';
import { buildCoreResourcesRouter } from './resources-core.js';
import { buildDocumentsResourcesRouter } from './resources-documents.js';
import { buildScolariteResourcesRouter } from './resources-scolarite.js';

export function buildApiRouter(): Router {
  const router = Router();
  router.use('/auth', buildApiAuthRouter());
  router.use(authStaff);
  router.use(buildCoreResourcesRouter());
  router.use(buildScolariteResourcesRouter());
  router.use(buildCommunicationResourcesRouter());
  router.use(buildDocumentsResourcesRouter());
  router.use(buildBoutiqueResourcesRouter());
  return router;
}
