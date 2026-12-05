const express = require('express');
const multer = require('multer');
const os = require('os');
const { uploadVideo } = require('../controllers/uploadController');
const { MAX_INPUT_SIZE_BYTES } = require('../utils/fileValidator');

const router = express.Router();

const upload = multer({
  dest: os.tmpdir(),
  limits: {
    fileSize: MAX_INPUT_SIZE_BYTES,
  },
});

router.post('/video', (req, res, next) => {
  upload.single('video')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error: 'Video too large. Maximum allowed input file size is 2GB.',
        });
      }
      return res.status(400).json({ error: `Upload error: ${err.message}` });
    }
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    return next();
  });
}, uploadVideo);

module.exports = router;
