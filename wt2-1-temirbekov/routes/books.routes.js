const express = require('express');
const validate = require('../middlewares/validate');
const loadItem = require('../middlewares/load-item');
const booksController = require('../controllers/books.controller');

const router = express.Router();

router.get('/', booksController.renderList);
router.get('/new', booksController.renderNewForm);
router.post('/', validate(booksController.bookSchema), booksController.createBook);

router.get('/:id', loadItem, booksController.renderShow);
router.get('/:id/edit', loadItem, booksController.renderEditForm);
router.post('/:id', loadItem, validate(booksController.bookSchema), booksController.updateBook);
router.post('/:id/delete', loadItem, booksController.deleteBook);

module.exports = router;