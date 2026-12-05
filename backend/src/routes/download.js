const express = require('express');
const { downloadVideo } = require('../controllers/downloadController');

const router = express.Router();

router.get('/:video_id', downloadVideo);

module.exports = router;
