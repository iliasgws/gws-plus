import crypto from 'node:crypto';
import { Router } from 'express';
import { getConfig } from '../config.js';
import { many, one, query } from '../db.js';
import {
  addDaysIso,
  frDateEnglishShort,
  frDateFull,
  frDateNumeric,
  frDayLabel,
  toIsoDateString,
  todayIso,
  zonedParts,
} from '../dates.js';
import { signedMediaUrl, type MediaRow } from '../media.js';
import {
  bodyField,
  botiAuth,
  botiError,
  botiOk,
  botiRoute,
  botiSend,
  getCtx,
  loadMediaMap,
  paramField,
  queryField,
  requireEleve,
} from './common.js';

function formatPrice(value: unknown): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '0';
  return String(Math.round(n * 100) / 100);
}

function orderDateLabel(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  const p = zonedParts(date);
  const iso = todayIso(date);
  return `${frDateEnglishShort(iso)} ${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
}

function cantonDateLabel(iso: string, today: string): string {
  if (iso === today) return 'Aujourd’hui';
  if (iso === addDaysIso(today, 1)) return 'Demain';
  return frDayLabel(iso);
}

function cantonDateSubLabel(iso: string): string {
  const full = frDateFull(iso); // "22 Septembre 2026"
  const [day, month] = full.split(' ');
  const weekday = frDayLabel(iso).slice(0, 3);
  return `${weekday}, ${day} ${month}`;
}

function stateLabel(statut: string): { alias: string; label: string } {
  if (statut === 'validee') return { alias: 'validée', label: 'Validée' };
  if (statut === 'annulee') return { alias: 'annulée', label: 'Annulée' };
  return { alias: 'en-cours', label: 'En cours' };
}

export function buildShopRouter(): Router {
  const router = Router();
  const config = getConfig();
  const translation = {
    title: "Boutique de l'école",
    shop_title: "Boutique de l'école",
    search: 'Rechercher',
    showCantinePlanning: false,
  };

  async function ownedOrder(orderId: string, parentId: string, studentId: string) {
    return parentId
      ? one<Record<string, any>>('SELECT * FROM commandes WHERE id = $1 AND parent_id = $2 AND student_id = $3', [
          orderId,
          parentId,
          studentId,
        ])
      : one<Record<string, any>>('SELECT * FROM commandes WHERE id = $1 AND student_id = $2', [orderId, studentId]);
  }

  router.get(
    '/shop',
    botiAuth,
    botiRoute(async (req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const ctx = getCtx(res);
      const productId = paramField(req, 'product');
      const history = paramField(req, 'new_history');
      const cart = paramField(req, 'cart');

      if (productId && productId.trim()) {
        const product = await one<Record<string, any>>(
          'SELECT * FROM shop_produits WHERE id = $1 AND active = true',
          [productId.trim()],
        );
        if (!product) {
          botiSend(res, botiError('Produit introuvable'));
          return;
        }
        const variants = await many<Record<string, any>>(
          'SELECT * FROM shop_variantes WHERE produit_id = $1 ORDER BY ordre, id',
          [product.id],
        );
        const mediaMap = await loadMediaMap([product.image_media_id as string | null]);
        const imageMedia = product.image_media_id ? mediaMap.get(product.image_media_id as string) : null;
        const commandeId = paramField(req, 'commande');
        let commande: Record<string, any> | null = null;
        if (commandeId && commandeId.trim()) {
          const order = await ownedOrder(commandeId.trim(), ctx.parentId, student.id);
          if (order) {
            const article = await one<Record<string, any>>(
              `SELECT * FROM commande_articles WHERE commande_id = $1 AND produit_id = $2 ORDER BY created_at LIMIT 1`,
              [order.id, product.id],
            );
            commande = {
              qte: article?.quantity ?? 1,
              size: article?.size ?? '',
              comment: article?.comment ?? '',
            };
          }
        }
        const payload: Record<string, unknown> = {
          product: {
            id: product.id,
            label: product.label,
            barcode: product.barcode,
            image: imageMedia ? signedMediaUrl(imageMedia) : null,
            price: formatPrice(product.price),
            desc: product.description,
            inCart: false,
            can_add_to_cart: Boolean(product.can_add_to_cart) && !commande,
          },
          sizes: variants.map((v) => ({ value: v.label, label: v.label })),
          variants: variants.map((v) => ({
            id: v.id,
            label: v.label,
            color: v.color ?? '#000000',
            amount: formatPrice(v.amount ?? product.price),
            qte: String(v.qte ?? 0),
          })),
          cart_count: '0',
        };
        if (commande) payload.commande = commande;
        botiSend(res, botiOk(payload));
        return;
      }

      if (history === 'true' || history === '1') {
        const orders = ctx.parentId
          ? await many<Record<string, any>>(
              `SELECT * FROM commandes WHERE parent_id = $1 AND student_id = $2 ORDER BY created_at DESC, id DESC`,
              [ctx.parentId, student.id],
            )
          : await many<Record<string, any>>(
              'SELECT * FROM commandes WHERE student_id = $1 ORDER BY created_at DESC, id DESC',
              [student.id],
            );
        const orderIds = orders.map((o) => o.id as string);
        const articles = orderIds.length
          ? await many<Record<string, any>>(
              'SELECT * FROM commande_articles WHERE commande_id = ANY($1::text[]) ORDER BY created_at, id',
              [orderIds],
            )
          : [];
        const mediaMap = await loadMediaMap(articles.map((a) => a.image_media_id as string | null));
        const articlesByOrder = new Map<string, Array<Record<string, any>>>();
        for (const a of articles) {
          const list = articlesByOrder.get(a.commande_id as string) ?? [];
          list.push(a);
          articlesByOrder.set(a.commande_id as string, list);
        }
        const products = orders.map((o) => {
          const arts = articlesByOrder.get(o.id as string) ?? [];
          const canDelete = o.statut === 'en-cours';
          const totalQty = arts.reduce((sum, a) => sum + Number(a.quantity ?? 0), 0);
          const total = arts.reduce((sum, a) => sum + Number(a.quantity ?? 0) * Number(a.price ?? 0), 0);
          return {
            id: o.id,
            date: orderDateLabel(o.created_at),
            price: formatPrice(total),
            articles_count: `x${totalQty} Articles`,
            articles: arts.map((a) => {
              const imageMedia = a.image_media_id ? mediaMap.get(a.image_media_id as string) : null;
              return {
                id: a.id,
                product_id: a.produit_id,
                image: imageMedia ? signedMediaUrl(imageMedia) : null,
                label: a.label,
                size: a.size ?? '',
                quantity: `x${a.quantity}`,
                price: formatPrice(a.price),
                can_edit: canDelete,
                can_delete: canDelete,
              };
            }),
            state: stateLabel(o.statut),
            can_delete: canDelete,
          };
        });
        botiSend(res, botiOk({ products, translation: { title: 'Historique des commandes' } }));
        return;
      }

      if (cart === 'true' || cart === '1') {
        botiSend(res, botiOk({ products: [], translation: { title: 'Panier' } }));
        return;
      }

      // Catalogue.
      const rubrique = (paramField(req, 'rubrique') ?? '-1').trim() || '-1';
      const search = (paramField(req, 'search') ?? '').trim();
      const productsRows = await many<Record<string, any>>(
        `SELECT p.* FROM shop_produits p
         WHERE p.active = true
           AND ($1 = '-1' OR p.rubrique_id = $1)
           AND ($2 = '' OR p.label ILIKE '%' || $2 || '%' OR p.description ILIKE '%' || $2 || '%')
         ORDER BY p.ordre, p.id`,
        [rubrique, search],
      );
      const rubriquesRows = await many<Record<string, any>>(
        `SELECT r.*, COUNT(p.id) FILTER (WHERE p.active = true)::int AS produit_count
         FROM shop_rubriques r LEFT JOIN shop_produits p ON p.rubrique_id = r.id
         GROUP BY r.id ORDER BY r.ordre, r.id`,
      );
      const counts = await many<{ rubrique_id: string | null; count: number }>(
        'SELECT rubrique_id, COUNT(*)::int AS count FROM shop_produits WHERE active = true GROUP BY rubrique_id',
      );
      const totalActive = counts.reduce((sum, c) => sum + Number(c.count), 0);
      const mediaMap = await loadMediaMap([
        ...productsRows.map((p) => p.image_media_id as string | null),
        ...rubriquesRows.map((r) => r.icon_link as string | null),
      ]);
      const products = productsRows.map((p) => {
        const imageMedia = p.image_media_id ? mediaMap.get(p.image_media_id as string) : null;
        return {
          id: p.id,
          label: p.label,
          barcode: p.barcode,
          image: imageMedia ? signedMediaUrl(imageMedia) : null,
          price: `${formatPrice(p.price)} DH`,
        };
      });
      const rubriques = rubriquesRows.map((r) => {
        const iconMedia = r.icon_link ? mediaMap.get(r.icon_link as string) : null;
        const notif =
          r.id === '-1'
            ? totalActive
            : Number(counts.find((c) => c.rubrique_id === r.id)?.count ?? r.produit_count ?? 0);
        return {
          id: r.id === '-1' ? -1 : r.id,
          label: r.label,
          icon: {
            link: iconMedia ? signedMediaUrl(iconMedia) : `${config.publicUrl}/assets/empty.svg`,
            bg: r.icon_bg ?? '#F3F3F3',
            notif,
          },
        };
      });

      let cantines: Array<Record<string, unknown>> = [];
      if (rubrique === '2') {
        const today = todayIso();
        const rows = await many<Record<string, any>>(
          `SELECT c.*, to_char(c.date, 'YYYY-MM-DD') AS date_iso,
                  p.label AS produit_label, p.description AS produit_description,
                  p.price AS produit_price, p.image_media_id AS produit_image, p.active AS produit_active
           FROM shop_cantines c JOIN shop_produits p ON p.id = c.produit_id
           WHERE c.active = true AND c.date >= $1 ORDER BY c.date, c.id`,
          [today],
        );
        const validatedArticles = await many<Record<string, any>>(
          `SELECT ca.produit_id, ca.comment
           FROM commande_articles ca JOIN commandes c ON c.id = ca.commande_id
           WHERE c.statut = 'validee'`,
        );
        const cantineMediaMap = await loadMediaMap(rows.map((r) => r.produit_image as string | null));
        cantines = rows.map((c) => {
          const iso = toIsoDateString(c.date_iso ?? c.date);
          const count = validatedArticles.filter(
            (a) => a.produit_id === c.produit_id && String(a.comment ?? '').includes(frDateNumeric(iso)),
          ).length;
          const capacity = Number(c.capacite ?? 20);
          const complete = count >= capacity || !c.produit_active;
          const imageMedia = c.produit_image ? cantineMediaMap.get(c.produit_image as string) : null;
          return {
            id: c.id,
            date: {
              label: cantonDateLabel(iso, today),
              date: cantonDateSubLabel(iso),
              value: iso,
            },
            availability: {
              label: complete ? 'Complet' : 'Disponible',
              bg: complete ? '#FFF1F1' : '#EEFFF4',
              color: complete ? '#C0392B' : '#0DB748',
            },
            img: imageMedia ? signedMediaUrl(imageMedia) : null,
            label: c.label ?? c.produit_label,
            description: c.description || c.produit_description || '',
            price: `${formatPrice(c.produit_price)} DH`,
            active: Boolean(c.active && c.produit_active),
            can_reserve: !complete,
            is_reserved: count > 0,
            reserved: count > 0 ? `Réservé ${count}/${capacity}` : 'Réserver',
          };
        });
      }

      botiSend(
        res,
        botiOk({
          products,
          rubriques,
          cart_count: 0,
          cantines,
          empty: products.length === 0 && cantines.length === 0,
          translation,
        }),
      );
    }),
  );

  router.post(
    '/shop',
    botiAuth,
    botiRoute(async (req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const ctx = getCtx(res);

      const deleteHistory = bodyField(req, 'delete_history');
      if (deleteHistory === 'true' || deleteHistory === '1') {
        const commandeId = bodyField(req, 'commande');
        if (!commandeId) {
          botiSend(res, botiError('Commande introuvable'));
          return;
        }
        const order = await ownedOrder(commandeId, ctx.parentId, student.id);
        if (!order) {
          botiSend(res, botiError('Commande introuvable'));
          return;
        }
        if (order.statut !== 'en-cours') {
          botiSend(res, botiError('Cette commande ne peut plus être supprimée'));
          return;
        }
        const detailsId = bodyField(req, 'detailsId');
        if (detailsId) {
          await query('DELETE FROM commande_articles WHERE id = $1 AND commande_id = $2', [detailsId, order.id]);
          const remaining = await one<{ count: number }>(
            'SELECT COUNT(*)::int AS count FROM commande_articles WHERE commande_id = $1',
            [order.id],
          );
          if (!remaining || remaining.count === 0) {
            await query('DELETE FROM commandes WHERE id = $1', [order.id]);
          } else {
            await query('UPDATE commandes SET updated_at = now() WHERE id = $1', [order.id]);
          }
        } else {
          await query('DELETE FROM commandes WHERE id = $1', [order.id]);
        }
        botiSend(res, botiOk({ msg: 'Commande supprimée', deleted: true }));
        return;
      }

      const productId = bodyField(req, 'product');
      if (!productId) {
        botiSend(res, botiError('Produit introuvable'));
        return;
      }
      const product = await one<Record<string, any>>(
        'SELECT * FROM shop_produits WHERE id = $1 AND active = true',
        [productId],
      );
      if (!product) {
        botiSend(res, botiError('Produit introuvable'));
        return;
      }
      const variantId = bodyField(req, 'variants') ?? bodyField(req, 'variante') ?? null;
      let variant: Record<string, any> | null = null;
      if (variantId) {
        variant = await one<Record<string, any>>(
          'SELECT * FROM shop_variantes WHERE id = $1 AND produit_id = $2',
          [variantId, product.id],
        );
        if (!variant) {
          botiSend(res, botiError('Variante introuvable'));
          return;
        }
      }
      const quantityRaw = Number(bodyField(req, 'quantity') ?? '1');
      const quantity = Number.isFinite(quantityRaw) ? Math.min(99, Math.max(1, Math.trunc(quantityRaw))) : 1;
      const size = bodyField(req, 'size') ?? variant?.label ?? '';
      const comment = bodyField(req, 'comment') ?? '';
      const unitPrice = Number(variant?.amount ?? product.price);
      const commandeId = bodyField(req, 'commande');

      let orderId: string;
      if (commandeId) {
        const order = await ownedOrder(commandeId, ctx.parentId, student.id);
        if (!order) {
          botiSend(res, botiError('Commande introuvable'));
          return;
        }
        if (order.statut !== 'en-cours') {
          botiSend(res, botiError('Cette commande ne peut plus être modifiée'));
          return;
        }
        orderId = order.id as string;
        const existingArticle = await one<Record<string, any>>(
          'SELECT * FROM commande_articles WHERE commande_id = $1 AND produit_id = $2 ORDER BY created_at LIMIT 1',
          [orderId, product.id],
        );
        if (existingArticle) {
          await query(
            `UPDATE commande_articles SET variante_id = $1, size = $2, quantity = $3, price = $4, comment = $5
             WHERE id = $6`,
            [variant?.id ?? null, size, quantity, unitPrice, comment, existingArticle.id],
          );
        } else {
          await query(
            `INSERT INTO commande_articles (id, commande_id, produit_id, variante_id, label, size, quantity, price, comment, image_media_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [
              crypto.randomUUID(),
              orderId,
              product.id,
              variant?.id ?? null,
              product.label,
              size,
              quantity,
              unitPrice,
              comment,
              product.image_media_id,
            ],
          );
        }
        await query('UPDATE commandes SET updated_at = now() WHERE id = $1', [orderId]);
      } else {
        orderId = crypto.randomUUID();
        await query(
          `INSERT INTO commandes (id, parent_id, student_id, statut, created_at, updated_at)
           VALUES ($1, $2, $3, 'en-cours', now(), now())`,
          [orderId, ctx.parentId, student.id],
        );
        await query(
          `INSERT INTO commande_articles (id, commande_id, produit_id, variante_id, label, size, quantity, price, comment, image_media_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            crypto.randomUUID(),
            orderId,
            product.id,
            variant?.id ?? null,
            product.label,
            size,
            quantity,
            unitPrice,
            comment,
            product.image_media_id,
          ],
        );
      }
      botiSend(
        res,
        botiOk({
          alert_classe: 'success_alert_boti',
          header_msg: 'Commande passée avec succès',
          message: 'Votre commande a bien été enregistrée.',
          back: true,
          commande: { id: orderId },
        }),
      );
    }),
  );

  return router;
}
