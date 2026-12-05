const path = require('path');

const MAX_INPUT_SIZE_BYTES = 2 * 1024 * 1024 * 1024; // 2GB
const MAX_OUTPUT_SIZE_BYTES = 1 * 1024 * 1024 * 1024; // 1GB
const ALLOWED_EXTENSIONS = ['.mp4', '.mov', '.avi'];
const ALLOWED_MIME_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/x-msvideo',
  'video/avi',
];

/**
 * Validates an uploaded video file's extension, MIME type, and size (max 2GB).
 */
function validateVideoFile(file) {
  if (!file) {
    return { valid: false, error: 'No video file provided.' };
  }

  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `Unsupported file format "${ext}". Allowed formats: mp4, mov, avi.`,
    };
  }

  if (file.mimetype && !ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return {
      valid: false,
      error: `Unsupported MIME type "${file.mimetype}". Allowed: mp4, mov, avi.`,
    };
  }

  if (file.size > MAX_INPUT_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Video too large. Maximum allowed input file size is 2GB.',
    };
  }

  return { valid: true };
}

module.exports = {
  MAX_INPUT_SIZE_BYTES,
  MAX_OUTPUT_SIZE_BYTES,
  ALLOWED_EXTENSIONS,
  validateVideoFile,
};
