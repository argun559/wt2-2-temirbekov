const { calculateLateFee } = require('../lib/calculator');

function renderCalculator(req, res) {
    res.render('calculator', {
        title: 'Late Fee Calculator',
        result: null,
        error: null,
        values: {
            dueDate: '',
            returnDate: '',
            bookType: 'regular',
        },
    });
}

function handleCalculate(req, res) {
    const { dueDate, returnDate, bookType } = req.body;
    const values = {
        dueDate: dueDate || '',
        returnDate: returnDate || '',
        bookType: bookType || 'regular',
    };

    try {
        const result = calculateLateFee({ dueDate, returnDate, bookType });
        res.render('calculator', {
            title: 'Late Fee Calculator',
            result,
            error: null,
            values,
        });
    } catch (err) {
        res.status(400).render('calculator', {
            title: 'Late Fee Calculator',
            result: null,
            error: err.message || 'Invalid calculator input',
            values,
        });
    }
}

function apiCalculate(req, res, next) {
    try {
        const { dueDate, returnDate, bookType } = req.query;
        const result = calculateLateFee({ dueDate, returnDate, bookType });
        res.json(result);
    } catch (err) {
        err.status = err.status || 400;
        next(err);
    }
}

module.exports = {
    renderCalculator,
    handleCalculate,
    apiCalculate,
};