const express = require('express');
const router = express.Router();
const controller = require('../controllers/calculator.controller');

router.get('/', controller.renderCalculator);
router.post('/', controller.handleCalculate);

module.exports = router;