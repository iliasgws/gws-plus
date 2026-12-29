import crypto from 'node:crypto';
import { Router } from 'express';
import { one, query, withTransaction } from '../db.js';
import { parseLooseDate } from '../dates.js';
import { signedMediaUrl, type MediaRow } from '../media.js';
import {
  apiRoute,
  badRequest,
  body,
  boolValue,
  has,
  intValue,
  notFound,
  numberOrNull,
  queryStr,
  requireWrite,
  sendData,
  sendList,
  textOrNull,
  updateRow,
} from './helpers.js';

function isoTimestamp(value: unknown): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

async function mediaMap(ids: Array<string | null | undefined>): Promise<Map<string, MediaRow>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const map = new Map<string, MediaRow>();
  if (unique.length === 0) return map;
  const rows = await query<MediaRow>('SELECT * FROM medias WHERE id = ANY($1::text[])', [unique]);
  for (const m of rows.rows) map.set(m.id, m);
  return map;
}

export function buildBoutiqueResourcesRouter(): Router {
  const router = Router();

  async function listRubriques() {
    const rows = await query<Record<string, any>>(
      `SELECT r.*, COUNT(p.id) FILTER (WHERE p.active = true)::int AS produit_count
       FROM shop_rubriques r LEFT JOIN shop_produits p ON p.rubrique_id = r.id
       GROUP BY r.id ORDER BY r.ordre, r.id`,
    );
    const medias = await mediaMap(rows.rows.map((r) => r.icon_link as string | null));
    return rows.rows.map((r) => ({
      id: r.id,
      label: r.label,
      icon_media_id: r.icon_link,
      icon_url: r.icon_link && medias.get(r.icon_link) ? signedMediaUrl(medias.get(r.icon_link) as MediaRow) : null,
      icon_bg: r.icon_bg,
      ordre: r.ordre,
      produit_count: r.produit_count,
      created_at: isoTimestamp(r.created_at),
      updated_at: isoTimestamp(r.updated_at),
    }));
  }

  async function listProduits(filters?: { rubriqueId?: string | null }) {
    const rows = await query<Record<string, any>>(
      `SELECT p.*, r.label AS rubrique_label FROM shop_produits p
       LEFT JOIN shop_rubriques r ON r.id = p.rubrique_id
       WHERE ($1::text IS NULL OR p.rubrique_id = $1)
       ORDER BY p.ordre, p.id`,
      [filters?.rubriqueId ?? null],
    );
    const ids = rows.rows.map((r) => r.id as string);
    const variants = ids.length
      ? await query<Record<string, any>>(
          'SELECT * FROM shop_variantes WHERE produit_id = ANY($1::text[]) ORDER BY ordre, id',
          [ids],
        )
      : { rows: [] as Record<string, any>[] };
    const varByProduct = new Map<string, Array<Record<string, unknown>>>();
    for (const v of variants.rows) {
      const list = varByProduct.get(v.produit_id as string) ?? [];
      list.push({
        id: v.id,
        label: v.label,
        color: v.color,
        amount: numberOrNull(v.amount),
        qte: v.qte,
        ordre: v.ordre,
      });
      varByProduct.set(v.produit_id as string, list);
    }
    const medias = await mediaMap(rows.rows.map((r) => r.image_media_id as string | null));
    return rows.rows.map((p) => ({
      id: p.id,
      rubrique_id: p.rubrique_id,
      rubrique_label: p.rubrique_label ?? null,
      label: p.label,
      description: p.description,
      price: numberOrNull(p.price) ?? 0,
      barcode: p.barcode,
      image_media_id: p.image_media_id,
      image_url:
        p.image_media_id && medias.get(p.image_media_id)
          ? signedMediaUrl(medias.get(p.image_media_id) as MediaRow)
          : null,
      can_add_to_cart: Boolean(p.can_add_to_cart),
      est_cantine: Boolean(p.est_cantine),
      active: Boolean(p.active),
      ordre: p.ordre,
      variants: varByProduct.get(p.id as string) ?? [],
      created_at: isoTimestamp(p.created_at),
      updated_at: isoTimestamp(p.updated_at),
    }));
  }

  async function listCantines(produitId?: string | null) {
    const rows = await query<Record<string, any>>(
      `SELECT c.*, to_char(c.date, 'YYYY-MM-DD') AS date_text, p.label AS produit_label, p.price AS produit_price
       FROM shop_cantines c LEFT JOIN shop_produits p ON p.id = c.produit_id
       WHERE ($1::text IS NULL OR c.produit_id = $1)
       ORDER BY c.date, c.id`,
      [produitId ?? null],
    );
    return rows.rows.map((c) => ({
      id: c.id,
      produit_id: c.produit_id,
      produit_label: c.produit_label ?? null,
      date: c.date_text,
      label: c.label,
      description: c.description,
      active: Boolean(c.active),
      capacite: c.capacite,
      created_at: isoTimestamp(c.created_at),
      updated_at: isoTimestamp(c.updated_at),
    }));
  }

  async function serializeOrder(row: Record<string, any>) {
    const articles = await query<Record<string, any>>(
      'SELECT * FROM commande_articles WHERE commande_id = $1 ORDER BY created_at, id',
      [row.id],
    );
    const medias = await mediaMap(articles.rows.map((a) => a.image_media_id as string | null));
    const total = articles.rows.reduce((sum, a) => sum + Number(a.quantity) * Number(a.price), 0);
    const mappedArticles = articles.rows.map((a) => ({
      id: a.id,
      produit_id: a.produit_id,
      variante_id: a.variante_id,
      label: a.label,
      size: a.size,
      quantity: a.quantity,
      price: numberOrNull(a.price) ?? 0,
      comment: a.comment,
      image_media_id: a.image_media_id,
      image_url:
        a.image_media_id && medias.get(a.image_media_id)
          ? signedMediaUrl(medias.get(a.image_media_id) as MediaRow)
          : null,
      created_at: isoTimestamp(a.created_at),
    }));
    return {
      id: row.id,
      parent_id: row.parent_id,
      parent_nom: `${row.parent_prenom ?? ''} ${row.parent_nom ?? ''}`.trim() || null,
      eleve_id: row.student_id,
      eleve_nom: `${row.eleve_prenom ?? ''} ${row.eleve_nom ?? ''}`.trim() || null,
      statut: row.statut,
      total: Math.round(total * 100) / 100,
      articles: mappedArticles,
      created_at: isoTimestamp(row.created_at),
      updated_at: isoTimestamp(row.updated_at),
    };
  }

  const ORDER_SELECT = `SELECT c.*, p.prenom AS parent_prenom, p.nom AS parent_nom,
      s.prenom AS eleve_prenom, s.nom AS eleve_nom
    FROM commandes c
    LEFT JOIN parents p ON p.id = c.parent_id
    LEFT JOIN students s ON s.id = c.student_id`;

  async function replaceVariants(
    client: import('pg').PoolClient,
    produitId: string,
    variants: Array<Record<string, unknown>>,
  ) {
    await client.query('DELETE FROM shop_variantes WHERE produit_id = $1', [produitId]);
    for (const [index, v] of variants.entries()) {
      const label = textOrNull(v.label);
      if (!label) continue;
      await client.query(
        `INSERT INTO shop_variantes (id, produit_id, label, color, amount, qte, ordre)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          textOrNull(v.id) ?? crypto.randomUUID(),
          produitId,
          label,
          textOrNull(v.color),
          numberOrNull(v.amount),
          intValue(v.qte, 0),
          index,
        ],
      );
    }
  }

  router.get(
    '/boutique',
    apiRoute(async (req, res) => {
      const [produits, rubriques, cantines, commandesRows] = await Promise.all([
        listProduits(),
        listRubriques(),
        listCantines(),
        query<Record<string, any>>(`${ORDER_SELECT} ORDER BY c.created_at DESC, c.id DESC`),
      ]);
      const commandes = [];
      for (const row of commandesRows.rows) commandes.push(await serializeOrder(row));
      sendData(res, { produits, rubriques, cantines, commandes });
    }),
  );

  // --- Rubriques ---
  router.get(
    '/boutique/rubriques',
    apiRoute(async (req, res) => {
      sendList(res, req, await listRubriques());
    }),
  );
  router.get(
    '/boutique/rubriques/:id',
    apiRoute(async (req, res) => {
      const all = await listRubriques();
      const found = all.find((r) => r.id === req.params.id);
      if (!found) return notFound(res);
      sendData(res, found);
    }),
  );
  router.post(
    '/boutique/rubriques',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const label = textOrNull(b.label);
      if (!label) return badRequest(res, 'Le libellé est requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      await query(
        `INSERT INTO shop_rubriques (id, label, icon_link, icon_bg, ordre) VALUES ($1,$2,$3,$4,$5)`,
        [id, label, textOrNull(b.icon_media_id ?? b.icon_link), textOrNull(b.icon_bg), intValue(b.ordre, 0)],
      );
      const all = await listRubriques();
      sendData(res, all.find((r) => r.id === id), 201);
    }),
  );
  router.patch(
    '/boutique/rubriques/:id',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const fields: Record<string, unknown> = {};
      if (has(b, 'label')) fields.label = textOrNull(b.label);
      if (has(b, 'icon_media_id') || has(b, 'icon_link')) {
        fields.icon_link = textOrNull(b.icon_media_id ?? b.icon_link);
      }
      if (has(b, 'icon_bg')) fields.icon_bg = textOrNull(b.icon_bg);
      if (has(b, 'ordre')) fields.ordre = intValue(b.ordre, 0);
      if (fields.label === null) return badRequest(res, 'Le libellé est requis');
      const updated = await updateRow('shop_rubriques', String(req.params.id), fields);
      if (!updated) return notFound(res);
      const all = await listRubriques();
      sendData(res, all.find((r) => r.id === req.params.id));
    }),
  );
  router.delete(
    '/boutique/rubriques/:id',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM shop_rubriques WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Produits ---
  router.get(
    '/boutique/produits',
    apiRoute(async (req, res) => {
      const rubriqueId = queryStr(req, 'rubrique_id');
      sendList(res, req, await listProduits({ rubriqueId: rubriqueId ?? null }));
    }),
  );
  router.get(
    '/boutique/produits/:id',
    apiRoute(async (req, res) => {
      const all = await listProduits();
      const found = all.find((p) => p.id === req.params.id);
      if (!found) return notFound(res);
      sendData(res, found);
    }),
  );
  router.post(
    '/boutique/produits',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const label = textOrNull(b.label);
      const price = numberOrNull(b.price);
      if (!label || price === null || price < 0) return badRequest(res, 'label et price (positif) sont requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const variants = Array.isArray(b.variants) ? (b.variants as Array<Record<string, unknown>>) : [];
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO shop_produits (id, rubrique_id, label, description, price, barcode, image_media_id,
             can_add_to_cart, est_cantine, active, ordre)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [
            id,
            textOrNull(b.rubrique_id),
            label,
            String(b.description ?? ''),
            price,
            textOrNull(b.barcode),
            textOrNull(b.image_media_id),
            boolValue(b.can_add_to_cart, true),
            boolValue(b.est_cantine, false),
            boolValue(b.active, true),
            intValue(b.ordre, 0),
          ],
        );
        if (variants.length > 0) await replaceVariants(client, id, variants);
      });
      const all = await listProduits();
      sendData(res, all.find((p) => p.id === id), 201);
    }),
  );
  router.patch(
    '/boutique/produits/:id',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM shop_produits WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['rubrique_id', 'label', 'description', 'barcode', 'image_media_id'] as const) {
        if (has(b, key)) fields[key] = key === 'description' ? String(b[key] ?? '') : textOrNull(b[key]);
      }
      if (fields.label === null) return badRequest(res, 'Le libellé est requis');
      if (has(b, 'price')) {
        const price = numberOrNull(b.price);
        if (price === null || price < 0) return badRequest(res, 'price invalide');
        fields.price = price;
      }
      for (const key of ['can_add_to_cart', 'est_cantine', 'active'] as const) {
        if (has(b, key)) fields[key] = boolValue(b[key], false);
      }
      if (has(b, 'ordre')) fields.ordre = intValue(b.ordre, 0);
      const variants = Array.isArray(b.variants) ? (b.variants as Array<Record<string, unknown>>) : null;
      await withTransaction(async (client) => {
        if (Object.keys(fields).length > 0) {
          const keys = Object.keys(fields);
          const sets = keys.map((k, i) => `${k} = $${i + 2}`);
          sets.push('updated_at = now()');
          await client.query(`UPDATE shop_produits SET ${sets.join(', ')} WHERE id = $1`, [
            req.params.id,
            ...keys.map((k) => fields[k]),
          ]);
        }
        if (variants !== null) await replaceVariants(client, String(req.params.id), variants);
      });
      const all = await listProduits();
      sendData(res, all.find((p) => p.id === req.params.id));
    }),
  );
  router.delete(
    '/boutique/produits/:id',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM shop_produits WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Cantines ---
  router.get(
    '/boutique/cantines',
    apiRoute(async (req, res) => {
      sendList(res, req, await listCantines(queryStr(req, 'produit_id') ?? null));
    }),
  );
  router.post(
    '/boutique/cantines',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const produitId = textOrNull(b.produit_id);
      const date = parseLooseDate(b.date);
      if (!produitId || !date) return badRequest(res, 'produit_id et date sont requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      await query(
        `INSERT INTO shop_cantines (id, produit_id, date, label, description, active, capacite)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          id,
          produitId,
          date,
          textOrNull(b.label) ?? 'Repas invité',
          String(b.description ?? ''),
          boolValue(b.active, true),
          intValue(b.capacite, 20),
        ],
      );
      const all = await listCantines(produitId);
      sendData(res, all.find((c) => c.id === id), 201);
    }),
  );
  router.patch(
    '/boutique/cantines/:id',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['produit_id', 'label', 'description'] as const) {
        if (has(b, key)) fields[key] = key === 'description' ? String(b[key] ?? '') : textOrNull(b[key]);
      }
      if (has(b, 'date')) {
        const parsed = parseLooseDate(b.date);
        if (!parsed) return badRequest(res, 'Date invalide');
        fields.date = parsed;
      }
      if (has(b, 'active')) fields.active = boolValue(b.active, true);
      if (has(b, 'capacite')) fields.capacite = intValue(b.capacite, 20);
      const updated = await updateRow('shop_cantines', String(req.params.id), fields);
      if (!updated) return notFound(res);
      const all = await listCantines(updated.produit_id);
      sendData(res, all.find((c) => c.id === req.params.id));
    }),
  );
  router.delete(
    '/boutique/cantines/:id',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM shop_cantines WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Commandes ---
  router.get(
    '/boutique/commandes',
    apiRoute(async (req, res) => {
      const parentId = queryStr(req, 'parent_id');
      const eleveId = queryStr(req, 'eleve_id');
      const statut = queryStr(req, 'statut');
      const rows = await query<Record<string, any>>(
        `${ORDER_SELECT}
         WHERE ($1::text IS NULL OR c.parent_id = $1)
           AND ($2::text IS NULL OR c.student_id = $2)
           AND ($3::text IS NULL OR c.statut = $3)
         ORDER BY c.created_at DESC, c.id DESC`,
        [parentId ?? null, eleveId ?? null, statut ?? null],
      );
      const data = [];
      for (const row of rows.rows) data.push(await serializeOrder(row));
      sendList(res, req, data);
    }),
  );

  router.get(
    '/boutique/commandes/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${ORDER_SELECT} WHERE c.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      sendData(res, await serializeOrder(row));
    }),
  );

  async function setOrderStatut(req: import('express').Request, res: import('express').Response, statut: string) {
    if (!['en-cours', 'validee', 'annulee'].includes(statut)) {
      return badRequest(res, 'statut invalide (en-cours, validee, annulee)');
    }
    const updated = await updateRow('commandes', String(req.params.id), { statut });
    if (!updated) return notFound(res);
    const row = await one<Record<string, any>>(`${ORDER_SELECT} WHERE c.id = $1`, [req.params.id]);
    sendData(res, await serializeOrder(row as Record<string, any>));
  }

  router.patch(
    '/boutique/commandes/:id',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const b = body(req);
      if (!has(b, 'statut')) return badRequest(res, 'statut requis');
      await setOrderStatut(req, res, String(b.statut));
    }),
  );

  router.post(
    '/boutique/commandes/:id/annuler',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      await setOrderStatut(req, res, 'annulee');
    }),
  );

  router.delete(
    '/boutique/commandes/:id',
    requireWrite('boutique'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM commandes WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  return router;
}
