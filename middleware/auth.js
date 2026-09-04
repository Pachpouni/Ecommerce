const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret && process.env.NODE_ENV === 'production') {
        throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET environment variable is missing in production!');
    }
    return secret || 'fallback_development_secret_key_change_in_prod';
};

const authenticateToken = (req, res, next) => {
    const token = req.cookies ? req.cookies.get("token") : null;

    if (!token) {
        if (req.path.startsWith('/api/')) {
            return res.status(401).json({ status: "error", message: "Access denied. Please log in." });
        } else {
            return res.redirect('/login');
        }
    }

    jwt.verify(token, getJwtSecret(), (err, decodedPayload) => {
        if (err) {
            if (res.cookies) {
                res.cookies.set("token", null);
                res.cookies.set("ID", null);
                res.cookies.set("role", null);
            }
            if (req.path.startsWith('/api/')) {
                return res.status(403).json({ status: "error", message: "Session expired. Please log in again." });
            } else {
                return res.redirect('/login');
            }
        }

        req.user = decodedPayload;
        next();
    });
};

const isAdmin = (req, res, next) => {
    // Strictly require verified req.user.role === 'admin' from JWT token
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        if (req.path.startsWith('/api/')) {
            return res.status(403).json({ error: "Access denied. Admin role required." });
        } else {
            return res.redirect("/error");
        }
    }
};

const checkUserSession = (req, res, next) => {
    const token = req.cookies ? req.cookies.get("token") : null;
    if (token) {
        jwt.verify(token, getJwtSecret(), (err, decoded) => {
            if (!err) {
                req.user = decoded;
            }
        });
    }
    next();
};

module.exports = {
    authenticateToken,
    isAdmin,
    checkUserSession,
    getJwtSecret
};
