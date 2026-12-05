const express = require('express');
const multer = require('multer');
const os = require('os');
const { getTemplates, createTemplateFromImage } = require('../controllers/templateController');

const router = express.Router();
const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

router.get('/', getTemplates);
router.post('/from-image', upload.single('image'), createTemplateFromImage);

module.exports = router;
