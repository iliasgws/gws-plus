import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { getConfig } from './config.js';
import { one, query } from './db.js';

export type MediaRow = {
  id: string;
  storage_key: string;
  original_name: string;
  mime_type: string;
  size_bytes: number | string;
  sha256: string | null;
  created_at?: string | Date;
};

export function sanitizeFilename(name: string): string {
  const base = (name || 'fichier').split(/[\\/]/).pop() ?? 'fichier';
  const normalized = base.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const cleaned = normalized.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/,/g, '_');
  const trimmed = cleaned.replace(/^_+|_+$/g, '');
  return trimmed.length > 0 ? trimmed.slice(0, 120) : 'fichier';
}

export function ensureStorage(): void {
  fs.mkdirSync(getConfig().filesDir, { recursive: true });
}

export function storagePath(storageKey: string): string {
  const root = getConfig().filesDir;
  const resolved = path.resolve(root, storageKey);
  if (!resolved.startsWith(path.resolve(root) + path.sep) && resolved !== path.resolve(root)) {
    throw new Error('Chemin de stockage invalide');
  }
  return resolved;
}

export function writeMediaFile(storageKey: string, data: Buffer): void {
  const target = storagePath(storageKey);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temp = `${target}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(temp, data);
  fs.renameSync(temp, target);
}

export function mediaFileExists(storageKey: string): boolean {
  try {
    return fs.existsSync(storagePath(storageKey));
  } catch {
    return false;
  }
}

export function readMediaFile(storageKey: string): Buffer {
  return fs.readFileSync(storagePath(storageKey));
}

export async function getMedia(id: string): Promise<MediaRow | null> {
  return one<MediaRow>('SELECT * FROM medias WHERE id = $1', [id]);
}

export async function getMediaByStorageKey(storageKey: string): Promise<MediaRow | null> {
  return one<MediaRow>('SELECT * FROM medias WHERE storage_key = $1', [storageKey]);
}

export async function createMedia(options: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  id?: string;
  storageKey?: string;
}): Promise<MediaRow> {
  ensureStorage();
  const id = options.id ?? crypto.randomUUID();
  const safeName = sanitizeFilename(options.originalName);
  const storageKey = options.storageKey ?? `media/${id}/${safeName}`;
  writeMediaFile(storageKey, options.buffer);
  const sha256 = crypto.createHash('sha256').update(options.buffer).digest('hex');
  const inserted = await query<MediaRow>(
    `INSERT INTO medias (id, storage_key, original_name, mime_type, size_bytes, sha256)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (id) DO UPDATE SET
       storage_key = EXCLUDED.storage_key,
       original_name = EXCLUDED.original_name,
       mime_type = EXCLUDED.mime_type,
       size_bytes = EXCLUDED.size_bytes,
       sha256 = EXCLUDED.sha256
     RETURNING *`,
    [id, storageKey, options.originalName, options.mimeType, options.buffer.length, sha256],
  );
  return inserted.rows[0];
}

export async function upsertDemoMedia(
  id: string,
  originalName: string,
  mimeType: string,
  buffer: Buffer,
  filenameOverride?: string,
): Promise<MediaRow> {
  ensureStorage();
  const safeName = sanitizeFilename(filenameOverride ?? originalName);
  const storageKey = `media/${id}/${safeName}`;
  if (!mediaFileExists(storageKey)) {
    writeMediaFile(storageKey, buffer);
  }
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
  const result = await query<MediaRow>(
    `INSERT INTO medias (id, storage_key, original_name, mime_type, size_bytes, sha256)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (id) DO UPDATE SET
       storage_key = EXCLUDED.storage_key,
       original_name = EXCLUDED.original_name,
       mime_type = EXCLUDED.mime_type,
       size_bytes = EXCLUDED.size_bytes,
       sha256 = EXCLUDED.sha256
     RETURNING *`,
    [id, storageKey, originalName, mimeType, buffer.length, sha256],
  );
  return result.rows[0];
}

function hmac(storageRest: string, expires: number): string {
  return crypto
    .createHmac('sha256', getConfig().mediaSigningSecret)
    .update(`${storageRest}:${expires}`)
    .digest('base64url');
}

/**
 * URL signée compatible MediaUrls.kt / IdentiteMedias.kt :
 *   {PUBLIC_URL}/view/<jeton>.<expiration>/original/<storage_key>
 * La signature et l'expiration sont retirées par IdentiteMedias (qui garde
 * l'hôte et le chemin réel) ; le même média re-signé garde donc la même clé.
 */
export function signedMediaUrl(media: Pick<MediaRow, 'storage_key'>, nowSeconds?: number): string {
  const config = getConfig();
  const expires = Math.floor(nowSeconds ?? Date.now() / 1000) + config.mediaUrlTtlSeconds;
  const rest = `original/${media.storage_key}`;
  const token = hmac(rest, expires);
  return `${config.publicUrl}/view/${token}.${expires}/${rest}`;
}

export function signedMediaUrlForId(
  mediaId: string,
  mediaMap: Map<string, MediaRow>,
  nowSeconds?: number,
): string {
  const media = mediaMap.get(mediaId);
  return media ? signedMediaUrl(media, nowSeconds) : '';
}

export async function resolveSignedMedia(
  rawPath: string,
  nowSeconds = Math.floor(Date.now() / 1000),
): Promise<{ ok: true; media: MediaRow } | { ok: false; reason: 'expired' | 'invalid' }> {
  const normalized = rawPath.startsWith('/') ? rawPath.slice(1) : rawPath;
  const slash = normalized.indexOf('/');
  if (slash < 0) return { ok: false, reason: 'invalid' };
  const signedHead = normalized.slice(0, slash);
  const rest = normalized.slice(slash + 1);
  const dot = signedHead.lastIndexOf('.');
  if (dot <= 0) return { ok: false, reason: 'invalid' };
  const token = signedHead.slice(0, dot);
  const expiresText = signedHead.slice(dot + 1);
  if (!/^\d+$/.test(expiresText)) return { ok: false, reason: 'invalid' };
  const expires = Number(expiresText);
  if (expires <= nowSeconds) return { ok: false, reason: 'expired' };
  const expected = hmac(rest, expires);
  const providedBuf = Buffer.from(token);
  const expectedBuf = Buffer.from(expected);
  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return { ok: false, reason: 'invalid' };
  }
  const secondSlash = rest.indexOf('/');
  if (secondSlash < 0) return { ok: false, reason: 'invalid' };
  const storageKey = rest.slice(secondSlash + 1);
  const media = await getMediaByStorageKey(storageKey);
  if (!media) return { ok: false, reason: 'invalid' };
  return { ok: true, media };
}

// --- Générateurs de fichiers de démonstration (aucune dépendance externe) ---

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

export function makeDemoPng(width: number, height: number, rgb: [number, number, number]): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const row = Buffer.alloc(1 + width * 3);
  row[0] = 0;
  for (let x = 0; x < width; x++) {
    const shade = Math.max(0.65, Math.min(1, 1 - (x / width) * 0.35));
    row[1 + x * 3] = Math.round(rgb[0] * shade);
    row[2 + x * 3] = Math.round(rgb[1] * shade);
    row[3 + x * 3] = Math.round(rgb[2] * shade);
  }
  const raw = Buffer.concat(Array.from({ length: height }, () => row));
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function makeDemoPdf(title: string, lines: string[]): Buffer {
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const contentLines = [title, ...lines].map((line, i) => `BT /F1 ${i === 0 ? 18 : 12} Tf 50 ${780 - i * 24} Td (${esc(line)}) Tj ET`);
  const stream = contentLines.join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  objects.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(pdf, 'latin1'));
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}

export function makeDemoWav(seconds = 1, frequency = 440): Buffer {
  const sampleRate = 8000;
  const samples = Math.floor(sampleRate * seconds);
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) {
    const value = Math.round(Math.sin((2 * Math.PI * frequency * i) / sampleRate) * 6000);
    data.writeInt16LE(value, i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

export function makeDemoSvg(color: string, label: string): Buffer {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" rx="18" fill="${color}"/><text x="160" y="100" font-family="sans-serif" font-size="22" fill="#ffffff" text-anchor="middle">${label}</text></svg>`;
  return Buffer.from(svg, 'utf8');
}
