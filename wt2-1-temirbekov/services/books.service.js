const crypto = require('node:crypto');
const booksRepo = require('../models/books.repository');

const ALLOWED_GENRES = ['fiction', 'science', 'history', 'fantasy', 'biography', 'programming'];
const ALLOWED_SORT_FIELDS = ['title', 'author', 'year', 'copiesTotal', 'createdAt'];

function createDomainError(status, code, message, fieldErrors = null) {
    const err = new Error(message);
    err.status = status;
    err.code = code;
    if (fieldErrors) err.fieldErrors = fieldErrors;
    return err;
}

function normalizeIsbn(isbn) {
    return String(isbn).replace(/[^0-9]/g, '');
}

async function listBooks({ q, genre, sort = 'createdAt', order = 'desc' } = {}) {
    if (!ALLOWED_SORT_FIELDS.includes(sort)) {
        throw createDomainError(400, 'BadRequest', `Invalid sort field: ${sort}`);
    }
    if (order !== 'asc' && order !== 'desc') {
        throw createDomainError(400, 'BadRequest', `Invalid sort order: ${order}`);
    }
    if (genre && !ALLOWED_GENRES.includes(genre)) {
        throw createDomainError(400, 'BadRequest', `Invalid genre filter: ${genre}`);
    }

    let items = await booksRepo.findAll();

    if (q && String(q).trim() !== '') {
        const needle = String(q).trim().toLowerCase();
        items = items.filter(
            (b) =>
                String(b.title).toLowerCase().includes(needle) ||
                String(b.author).toLowerCase().includes(needle) ||
                String(b.isbn).toLowerCase().includes(needle)
        );
    }

    if (genre) {
        items = items.filter((b) => b.genre === genre);
    }

    const dir = order === 'asc' ? 1 : -1;
    items.sort((a, b) => {
        const av = a[sort];
        const bv = b[sort];
        if (typeof av === 'number' && typeof bv === 'number') {
            return (av - bv) * dir;
        }
        return String(av).localeCompare(String(bv)) * dir;
    });

    return items;
}

async function getBookById(id) {
    const items = await booksRepo.findAll();
    return items.find((b) => b.id === id) || null;
}

async function createBook(payload) {
    const items = await booksRepo.findAll();
    const cleanIsbn = normalizeIsbn(payload.isbn);

    const duplicate = items.find((b) => normalizeIsbn(b.isbn) === cleanIsbn);
    if (duplicate) {
        throw createDomainError(
            409,
            'Conflict',
            `A book with ISBN "${cleanIsbn}" already exists`,
            { isbn: 'ISBN must be unique' }
        );
    }

    const now = new Date().toISOString();
    const book = {
        id: crypto.randomUUID(),
        title: String(payload.title).trim(),
        author: String(payload.author).trim(),
        isbn: cleanIsbn,
        year: Number(payload.year),
        genre: payload.genre,
        copiesTotal: Number(payload.copiesTotal),
        createdAt: now,
        updatedAt: now
    };

    items.push(book);
    await booksRepo.saveAll(items);
    return book;
}

async function updateBook(id, payload) {
    const items = await booksRepo.findAll();
    const idx = items.findIndex((b) => b.id === id);
    if (idx === -1) {
        throw createDomainError(404, 'NotFound', 'Book not found');
    }

    const cleanIsbn = normalizeIsbn(payload.isbn);
    const duplicate = items.find((b) => b.id !== id && normalizeIsbn(b.isbn) === cleanIsbn);
    if (duplicate) {
        throw createDomainError(
            409,
            'Conflict',
            `A book with ISBN "${cleanIsbn}" already exists`,
            { isbn: 'ISBN must be unique' }
        );
    }

    const existing = items[idx];
    const updated = {
        ...existing,
        title: String(payload.title).trim(),
        author: String(payload.author).trim(),
        isbn: cleanIsbn,
        year: Number(payload.year),
        genre: payload.genre,
        copiesTotal: Number(payload.copiesTotal),
        updatedAt: new Date().toISOString()
    };

    items[idx] = updated;
    await booksRepo.saveAll(items);
    return updated;
}

async function deleteBook(id) {
    const items = await booksRepo.findAll();
    const idx = items.findIndex((b) => b.id === id);
    if (idx === -1) {
        throw createDomainError(404, 'NotFound', 'Book not found');
    }

    const [removed] = items.splice(idx, 1);
    await booksRepo.saveAll(items);
    return removed;
}

module.exports = {
    ALLOWED_GENRES,
    ALLOWED_SORT_FIELDS,
    listBooks,
    getBookById,
    createBook,
    updateBook,
    deleteBook
};