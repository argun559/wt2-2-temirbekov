const booksService = require('../services/books.service');

async function loadItem(req, res, next) {
    const item = await booksService.getBookById(req.params.id);

    if (!item) {
        const err = new Error('Book not found');
        err.status = 404;
        err.code = 'NotFound';
        return next(err);
    }

    req.item = item;
    res.locals.item = item;
    next();
}

module.exports = loadItem;