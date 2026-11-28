import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Directorio privado para solicitudes: backend/uploads/requests
export const REQUESTS_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/requests');

// Garantizar existencia del directorio de subida
if (!fs.existsSync(REQUESTS_UPLOAD_DIR)) {
  fs.mkdirSync(REQUESTS_UPLOAD_DIR, { recursive: true });
}

// Mapa estricto de tipos MIME permitidos y sus extensiones válidas
export const ALLOWED_MIME_EXTENSIONS = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

export const ALLOWED_MIMES = Object.keys(ALLOWED_MIME_EXTENSIONS);
export const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png', '.webp'];

/**
 * Valida que tanto el mimetype como la extensión del archivo sean legítimos y coherentes entre sí.
 */
export const isValidFileMimeAndExtension = (file) => {
  if (!file || !file.mimetype || !file.originalname) return false;
  const mime = String(file.mimetype).toLowerCase();
  const ext = path.extname(String(file.originalname)).toLowerCase();

  if (!ALLOWED_MIMES.includes(mime)) return false;
  if (!ALLOWED_EXTENSIONS.includes(ext)) return false;

  const matchingExts = ALLOWED_MIME_EXTENSIONS[mime] || [];
  return matchingExts.includes(ext);
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(REQUESTS_UPLOAD_DIR)) {
      fs.mkdirSync(REQUESTS_UPLOAD_DIR, { recursive: true });
    }
    cb(null, REQUESTS_UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    // Extensión normalizada y nombre aleatorio UUID para prevenir path traversal o sobrescrituras
    const ext = path.extname(path.basename(file.originalname)).toLowerCase();
    const uniqueFileName = `${crypto.randomUUID()}${ext}`;
    cb(null, uniqueFileName);
  },
});

export const fileFilter = (req, file, cb) => {
  if (isValidFileMimeAndExtension(file)) {
    cb(null, true);
  } else {
    const err = new Error(
      'Formato o extensión de archivo no válido. Solo se admiten documentos PDF (.pdf) e imágenes JPG (.jpg, .jpeg), PNG (.png) o WebP (.webp).'
    );
    err.code = 'INVALID_FILE_TYPE';
    cb(err, false);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter,
});

/**
 * Middleware para procesar la subida del archivo opcional 'attachment'.
 * Devuelve HTTP 400 si supera el tamaño o si el tipo MIME / extensión no están permitidos.
 */
export const uploadRequestAttachment = (req, res, next) => {
  const handler = upload.single('attachment');

  handler(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          status: 'error',
          message: 'El archivo adjunto no puede superar los 5 MB de tamaño.',
        });
      }
      if (err.code === 'INVALID_FILE_TYPE') {
        return res.status(400).json({
          status: 'error',
          message: err.message,
        });
      }
      return res.status(400).json({
        status: 'error',
        message: err.message || 'Error al procesar el archivo adjunto.',
      });
    }
    next();
  });
};

export default uploadRequestAttachment;
