const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
    res.render('home', {
        title: 'Library & Book Loans',
        description: 'Manage library books, search catalog, calculate late fees, and inspect JSON endpoints.'
    });
});

router.get('/about', (req, res) => {
    res.render('about', {
        title: 'About',
        studentName: 'Temirbekov Argyn',
        studentId: 'se-2523',
        variant: 'Variant 1 — Library and Book Loans',
        domain: 'Library catalog and late fee calculation'
    });
});

module.exports = router;