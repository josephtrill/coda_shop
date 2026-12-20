import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { randomBytes } from 'crypto';
import { HttpError } from '../utils/http';

// Uploaded product photos live here and are served at /api/uploads/<file>.
export const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const EXT: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

export const uploadImage = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // Random names: no clashes, and nobody can overwrite a file by guessing its name.
    filename: (_req, file, cb) => cb(null, randomBytes(12).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (EXT[file.mimetype]) cb(null, true);
    else cb(new HttpError(400, 'Upload a JPG, PNG, WebP or GIF image.'));
  },
}).single('image');

// Deletes a previously uploaded file. Ignores anything that isn't one of ours.
export function removeUpload(imageUrl: string | null | undefined) {
  if (!imageUrl?.startsWith('/api/uploads/')) return;
  const file = path.join(UPLOAD_DIR, path.basename(imageUrl));
  fs.promises.unlink(file).catch(() => {});
}
