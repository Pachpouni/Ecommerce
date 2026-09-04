const errorHandler = (err, req, res, next) => {
    console.error('Unhandled Error:', err.stack || err.message || err);

    if (res.headersSent) {
        return next(err);
    }

    if (req.path.startsWith('/api/')) {
        res.status(err.status || 500).json({
            error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
        });
    } else {
        res.status(err.status || 500).render('error');
    }
};

module.exports = errorHandler;
