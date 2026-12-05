const express = require('express');
const { applyCaptionStyle } = require('../controllers/captionController');

const router = express.Router();

router.post('/apply-style', applyCaptionStyle);

module.exports = router;
