import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync, constants, fstatSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, renameSync,
  unlinkSync, writeFileSync,
} from 'node:fs';
import { basename, dirname, extname, resolve, sep } from 'node:path';
import { managedUploadPath } from '../../common/services/unused-upload';

export type AuditImageSide = 'before' | 'after';
type StoredImage = { kind: 'local'; key: string; source: string }
  | { kind: 'remote'; url: string } | { kind: 'unknown' };
type ImagePreview = { kind: StoredImage['kind']; url?: string };
type SnapshotRoots = { uploads: string; privateStore: string };
const MAX_BYTES = 8 * 1024 * 1024;
const types: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp',
  bmp: 'image/bmp', ico: 'image/x-icon', avif: 'image/avif', tif: 'image/tiff', tiff: 'image/tiff',
};
const defaultRoots = () => ({
  uploads: resolve(process.cwd(), 'uploads'),
  privateStore: resolve(process.cwd(), 'database', 'vocabulary-audit-images'),
});
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const keyPattern = /^[a-f0-9]{64}\.(?:png|jpe?g|gif|webp|bmp|ico|avif|tiff?)$/;
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};

function safeRemote(value: string): string | undefined {
  if (value.length > 2048 || !value.startsWith('https://')) return;
  try {
    const url = new URL(value);
    // Do not store URL credentials or signed/expiring query parameters in account history.
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) return;
    return url.href;
  } catch { return; }
}

function receivedImage(bytes: Buffer, ext: string) {
  const text = (start: number, end: number) => bytes.toString('ascii', start, end);
  if (bytes.length < 12) return false;
  switch (ext) {
    case 'png': return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    case 'jpg': case 'jpeg': return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    case 'gif': return /^GIF8[79]a$/.test(text(0, 6));
    case 'webp': return text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP';
    case 'bmp': return text(0, 2) === 'BM';
    case 'ico': return bytes.readUInt32LE(0) === 0x00010000;
    case 'avif': return text(4, 8) === 'ftyp' && /^avi[fs]$/.test(text(8, 12));
    case 'tif': case 'tiff': return bytes.readUInt32BE(0) === 0x4d4d002a || bytes.readUInt32BE(0) === 0x49492a00;
    default: return false;
  }
}

function ownedPath(root: string, path: string) {
  const actual = realpathSync(root);
  const expected = resolve(actual, path.slice(resolve(root).length + 1));
  if (!expected.startsWith(actual + sep) || realpathSync(path) !== expected) return;
  const stat = lstatSync(path);
  if (stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size <= MAX_BYTES) return expected;
}

function readSafe(root: string, path: string, ext: string): Buffer | undefined {
  try {
    const expected = ownedPath(root, path);
    if (!expected) return;
    const fd = openSync(expected, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    try {
      const stat = fstatSync(fd);
      if (!stat.isFile() || stat.size < 1 || stat.size > MAX_BYTES) return;
      const bytes = readFileSync(fd);
      if (bytes.length <= MAX_BYTES && receivedImage(bytes, ext)) return bytes;
    } finally { closeSync(fd); }
  } catch { return; }
}

function privateStore(roots: SnapshotRoots) {
  const privateRoot = resolve(roots.privateStore);
  if (lstatSync(privateRoot, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error('Invalid audit store');
  const actual = realpathSync(privateRoot);
  let uploads = resolve(roots.uploads);
  try { uploads = realpathSync(uploads); } catch { /* The originals may all be gone. */ }
  if (actual === uploads || actual.startsWith(uploads + sep)) throw new Error('Public audit store');
  return privateRoot;
}

function capture(value: string | null | undefined, roots: SnapshotRoots): StoredImage | null {
  if (!value) return null;
  const url = safeRemote(value);
  if (url) return { kind: 'remote', url };
  const sourcePath = managedUploadPath(value, roots.uploads);
  // Vocabulary image uploads are root files, not icons/backgrounds from unrelated modules.
  if (!sourcePath || dirname(sourcePath) !== resolve(roots.uploads)) return { kind: 'unknown' };
  const ext = extname(sourcePath).slice(1).toLowerCase();
  const bytes = readSafe(roots.uploads, sourcePath, ext);
  if (!bytes) return { kind: 'unknown' };
  const key = `${sha(bytes)}.${ext}`;
  try {
    mkdirSync(roots.privateStore, { recursive: true, mode: 0o700 });
    const root = privateStore(roots);
    const dest = resolve(root, key);
    const existing = readSafe(root, dest, ext);
    if (!existing || sha(existing) !== key.slice(0, 64)) {
      const temp = resolve(root, `.${randomUUID()}.tmp`);
      try { writeFileSync(temp, bytes, { flag: 'wx', mode: 0o600 }); renameSync(temp, dest); }
      finally { try { unlinkSync(temp); } catch {} }
    }
    return { kind: 'local', key, source: '/uploads/' + basename(sourcePath) };
  } catch { return { kind: 'unknown' }; }
}

export function captureVocabularyAuditImages(before?: string | null, after?: string | null, roots = defaultRoots()) {
  if ((before || null) === (after || null)) return undefined;
  return { before: capture(before, roots), after: capture(after, roots) };
}

function readSnapshot(metadata: unknown, side: AuditImageSide): StoredImage | null {
  const image = record(record(record(metadata).imageSnapshots)[side]);
  if (image.kind === 'local' && typeof image.key === 'string' && keyPattern.test(image.key)
      && typeof image.source === 'string') return { kind: 'local', key: image.key, source: image.source };
  if (image.kind === 'remote' && typeof image.url === 'string') {
    const url = safeRemote(image.url);
    if (url) return { kind: 'remote', url };
  }
  if (image.kind === 'unknown') return { kind: 'unknown' };
  return null;
}

export function listVocabularyAuditImagePreview(metadata: unknown, historyId: string, side: AuditImageSide, present: unknown): ImagePreview | null {
  if (!present) return null;
  const stored = readSnapshot(metadata, side);
  if (stored?.kind === 'local') {
    return { kind: 'local', url: `/history/vocabulary-audit/${historyId}/image/${side}` };
  }
  if (stored?.kind === 'remote') return stored;
  return { kind: 'unknown' };
}

export function loadVocabularyAuditImage(metadata: unknown, side: AuditImageSide, roots = defaultRoots()) {
  const stored = readSnapshot(metadata, side);
  if (stored?.kind !== 'local') return;
  const ext = extname(stored.key).slice(1);
  let bytes: Buffer | undefined;
  try {
    const root = privateStore(roots);
    bytes = readSafe(root, resolve(root, stored.key), ext);
  } catch { /* A replica can still have the exact original asset. */ }
  if (bytes && sha(bytes) !== stored.key.slice(0, 64)) bytes = undefined;
  if (!bytes) {
    const path = managedUploadPath(stored.source, roots.uploads);
    if (path && dirname(path) === resolve(roots.uploads)) bytes = readSafe(roots.uploads, path, ext);
  }
  if (bytes && sha(bytes) === stored.key.slice(0, 64)) return { bytes, type: types[ext] };
}
