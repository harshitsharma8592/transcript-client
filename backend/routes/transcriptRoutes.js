const express = require('express');
const router = express.Router();
const { getSummaryData } = require('../controllers/videoController');

router.get('/', getSummaryData);

module.exports = router;
