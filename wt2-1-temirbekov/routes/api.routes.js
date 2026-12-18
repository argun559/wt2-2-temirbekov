const express = require('express');
const loadItem = require('../middlewares/load-item');
const booksController = require('../controllers/books.controller');
const calculatorController = require('../controllers/calculator.controller');

const router = express.Router();

router.get('/books', booksController.apiListBooks);
router.get('/books/:id', loadItem, booksController.apiGetBook);
router.get('/calculate', calculatorController.apiCalculate);

module.exports = router;