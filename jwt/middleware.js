const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
    // 1. Get the token from the "token" cookie
    const token = req.cookies.get("token");

    // 2. If no token is provided, reject or redirect
    if (!token) {
        if (req.path.startsWith('/api/')) {
            return res.status(401).json({ status: "error", message: "Access denied. Please log in." });
        } else {
            return res.redirect('/login');
        }
    }

    // 3. Verify the token
    jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', (err, decodedPayload) => {
        if (err) {
            res.cookies.set("token", null);
            res.cookies.set("ID", null);
            res.cookies.set("role", null);
            if (req.path.startsWith('/api/')) {
                return res.status(403).json({ status: "error", message: "Session expired. Please log in again." });
            } else {
                return res.redirect('/login');
            }
        }

        // 4. Attach the verified user ID and role to the request object
        req.user = decodedPayload; 
        
        // 5. Move to the next middleware or route handler
        next(); 
    });
};

module.exports = authenticateToken;