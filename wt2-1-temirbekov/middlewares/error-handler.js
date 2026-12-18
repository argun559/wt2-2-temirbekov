function errorHandler(err, req, res, next) {
    const status = err.status || 500;
    const code = err.code || (status === 500 ? 'InternalServerError' : 'Error');
    const message = status === 500 ? 'Something went wrong on the server.' : err.message;

    if (status === 500) {
        console.error(err.stack || err);
    }

    if (req.originalUrl.startsWith('/api/')) {
        const payload = { error: code, message };
        if (err.fieldErrors) {
            payload.details = err.fieldErrors;
        }
        return res.status(status).json(payload);
    }

    res.status(status).render('error', {
        title: `Error ${status}`,
        status,
        code,
        message,
        fieldErrors: err.fieldErrors || null
    });
}

module.exports = errorHandler;