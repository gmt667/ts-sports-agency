import sharp from 'sharp';
import { put, del } from '@vercel/blob';

const MAX = 4 * 1024 * 1024; // Vercel limits a request to about 4.5 MB

/** Re-encodes an uploaded image (so only pixels are stored) and saves it. Returns [url, error]. */
export async function saveImage(file, folder, maxW = 1600, keepPng = false) {
  if (!file || typeof file === 'string' || !file.size) return [null, null];
  if (file.size > MAX) return [null, 'Image is larger than 4 MB. Resize it and try again.'];
  let img, meta;
  try {
    const buf = Buffer.from(await file.arrayBuffer());
    img = sharp(buf).rotate();
    meta = await img.metadata();
  } catch { return [null, 'That image could not be read.']; }
  if (!['jpeg', 'png', 'webp'].includes(meta.format)) return [null, 'Upload a JPG, PNG or WebP image.'];
  const blobOn = !!process.env.BLOB_READ_WRITE_TOKEN;
  const width = blobOn ? maxW : Math.min(maxW, 900); // without Blob storage the image is kept inside the database, so keep it small
  img = img.resize({ width, withoutEnlargement: true });
  let out, ext, type;
  if (keepPng && meta.format === 'png') { out = await img.png({ compressionLevel: 8 }).toBuffer(); ext = 'png'; type = 'image/png'; }
  else { out = await img.flatten({ background: '#ffffff' }).jpeg({ quality: blobOn ? 84 : 72, mozjpeg: true }).toBuffer(); ext = 'jpg'; type = 'image/jpeg'; }
  if (!blobOn) return ['data:' + type + ';base64,' + out.toString('base64'), null];
  try {
    const r = await put(`${folder}/${Date.now()}.${ext}`, out, { access: 'public', contentType: type, addRandomSuffix: true });
    return [r.url, null];
  } catch (e) { return [null, 'The image could not be stored: ' + (e.message || 'storage error')]; }
}

export async function removeImage(url) {
  if (!url || !/^https:\/\/.+blob\.vercel-storage\.com\//.test(url)) return;
  try { await del(url); } catch {}
}
