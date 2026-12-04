import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(UPLOADS_ROOT)) {
  fs.mkdirSync(UPLOADS_ROOT, { recursive: true });
}

const IMAGE_MIME_MAP: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const AUDIO_MIME_MAP: Record<string, string> = {
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
};

const maxUploadMb = Number(process.env.UPLOAD_MAX_MB || 8);

function createStorage(subFolder: string) {
  const targetDir = path.join(UPLOADS_ROOT, subFolder);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const ext =
        IMAGE_MIME_MAP[file.mimetype] ||
        AUDIO_MIME_MAP[file.mimetype] ||
        path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '') ||
        '.bin';
      const randomName = `${Date.now()}-${crypto.randomBytes(10).toString('hex')}${ext}`;
      cb(null, randomName);
    },
  });
}

export const uploadImage = multer({
  storage: createStorage('images'),
  limits: { fileSize: maxUploadMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_MIME_MAP[file.mimetype]) {
      cb(new Error('Formato de imagem não suportado. Envie JPG, PNG, WebP ou GIF.'));
      return;
    }
    cb(null, true);
  },
});

export const uploadAudio = multer({
  storage: createStorage('audio'),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!AUDIO_MIME_MAP[file.mimetype]) {
      cb(new Error('Formato de áudio não suportado. Envie MP3, WAV, OGG ou M4A.'));
      return;
    }
    cb(null, true);
  },
});

export function toPublicUploadUrl(filePath: string): string {
  const rel = path.relative(UPLOADS_ROOT, filePath).split(path.sep).join('/');
  return `/uploads/${rel}`;
}

export function safeDeleteUpload(publicUrl: string | null | undefined): void {
  if (!publicUrl || !publicUrl.startsWith('/uploads/')) return;
  const relative = publicUrl.replace(/^\/uploads\//, '');
  const resolved = path.resolve(UPLOADS_ROOT, relative);
  if (!resolved.startsWith(UPLOADS_ROOT)) return;
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
}
