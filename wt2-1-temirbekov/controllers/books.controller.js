const booksService = require('../services/books.service');

const bookSchema = {
    title: {
        type: 'string',
        required: true,
        min: 2,
        max: 200,
        message: 'Title is required'
    },
    author: {
        type: 'string',
        required: true,
        min: 2,
        max: 120,
        message: 'Author is required'
    },
    isbn: {
        type: 'string',
        required: true,
        pattern: /^(?:\d{10}|\d{13})$/,
        patternMessage: 'ISBN must contain 10 or 13 digits',
        message: 'ISBN is required'
    },
    year: {
        type: 'integer',
        required: true,
        min: 1450,
        max: new Date().getFullYear(),
        message: 'Publication year is required'
    },
    genre: {
        type: 'enum',
        required: true,
        values: booksService.ALLOWED_GENRES,
        message: 'Genre is required'
    },
    copiesTotal: {
        type: 'integer',
        required: true,
        min: 1,
        max: 10000,
        message: 'Total copies is required'
    }
};

const MSG_MAP = {
    created: 'Book created',
    updated: 'Book updated',
    deleted: 'Book deleted'
};

async function renderList(req, res) {
    const { q = '', genre = '', sort = 'createdAt', order = 'desc', msg = '' } = req.query;
    const books = await booksService.listBooks({
        q,
        genre: genre || undefined,
        sort,
        order
    });

    res.render('books/list', {
        title: 'Books Catalog',
        books,
        genres: booksService.ALLOWED_GENRES,
        sortFields: booksService.ALLOWED_SORT_FIELDS,
        filters: { q, genre, sort, order },
        notice: MSG_MAP[msg] || ''
    });
}

function renderNewForm(req, res) {
    res.render('books/form', {
        title: 'Add New Book',
        mode: 'create',
        actionUrl: '/books',
        genres: booksService.ALLOWED_GENRES,
        book: {
            title: '',
            author: '',
            isbn: '',
            year: new Date().getFullYear(),
            genre: 'programming',
            copiesTotal: 1
        },
        fieldErrors: {}
    });
}

async function createBook(req, res, next) {
    try {
        const created = await booksService.createBook(req.body);
        res.redirect(303, `/books/${created.id}?msg=created`);
    } catch (err) {
        if (err.status === 409) {
            return res.status(409).render('books/form', {
                title: 'Add New Book',
                mode: 'create',
                actionUrl: '/books',
                genres: booksService.ALLOWED_GENRES,
                book: req.body,
                fieldErrors: err.fieldErrors || { isbn: err.message }
            });
        }
        next(err);
    }
}

function renderShow(req, res) {
    const notice = MSG_MAP[req.query.msg] || '';
    res.render('books/show', {
        title: req.item.title,
        book: req.item,
        notice
    });
}

function renderEditForm(req, res) {
    res.render('books/form', {
        title: `Edit: ${req.item.title}`,
        mode: 'edit',
        actionUrl: `/books/${req.item.id}`,
        genres: booksService.ALLOWED_GENRES,
        book: req.item,
        fieldErrors: {}
    });
}

async function updateBook(req, res, next) {
    try {
        const updated = await booksService.updateBook(req.params.id, req.body);
        res.redirect(303, `/books/${updated.id}?msg=updated`);
    } catch (err) {
        if (err.status === 409) {
            return res.status(409).render('books/form', {
                title: `Edit: ${req.item.title}`,
                mode: 'edit',
                actionUrl: `/books/${req.params.id}`,
                genres: booksService.ALLOWED_GENRES,
                book: { ...req.item, ...req.body },
                fieldErrors: err.fieldErrors || { isbn: err.message }
            });
        }
        next(err);
    }
}

async function deleteBook(req, res) {
    await booksService.deleteBook(req.params.id);
    res.redirect(303, '/books?msg=deleted');
}

async function apiListBooks(req, res) {
    const { q = '', genre = '', sort = 'createdAt', order = 'desc' } = req.query;
    const books = await booksService.listBooks({
        q,
        genre: genre || undefined,
        sort,
        order
    });
    res.status(200).json(books);
}

function apiGetBook(req, res) {
    res.status(200).json(req.item);
}

module.exports = {
    bookSchema,
    renderList,
    renderNewForm,
    createBook,
    renderShow,
    renderEditForm,
    updateBook,
    deleteBook,
    apiListBooks,
    apiGetBook
};