const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { getJwtSecret } = require('../middleware/auth');

const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
    maxAge: 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: isProduction ? "strict" : "lax",
    secure: isProduction,
};

const setAuthCookies = (res, token, userId, role) => {
    res.cookies.set("token", token, cookieOptions);
    res.cookies.set("ID", String(userId), cookieOptions);
    res.cookies.set("role", role, cookieOptions);
};

const clearAuthCookies = (res) => {
    res.cookies.set("token", null);
    res.cookies.set("ID", null);
    res.cookies.set("role", null);
};

const register = async (req, res, next) => {
    const { fn, ln, mail, pw, tel, loc, type } = req.body;

    if (!mail || !pw) {
        return res.status(400).json({ status: "error", message: "Email and password are required" });
    }

    try {
        const [result] = await db.query("SELECT * FROM users WHERE email = ?", [mail]);

        if (result.length === 0) {
            const hashedPassword = await bcrypt.hash(pw, 10);
            
            const adminEmail = process.env.ADMIN_EMAIL || "fedibenali8@gmail.com";
            const role = (mail.toLowerCase() === adminEmail.toLowerCase()) ? "admin" : "user";

            const [insertResult] = await db.query(
                "INSERT INTO users (firstname, lastname, phone, email, password, loc, role, pref) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                [fn || "", ln || "", tel || "", mail, hashedPassword, loc || "", role, type || ""]
            );

            const userId = insertResult.insertId;
            const token = jwt.sign({ id: userId, role: role }, getJwtSecret(), { expiresIn: '1d' });

            setAuthCookies(res, token, userId, role);

            res.json({ "status": "okk" });
        } else {
            res.json({ "status": "email" });
        }
    } catch (err) {
        next(err);
    }
};

const login = async (req, res, next) => {
    const { email, pw } = req.body;

    if (!email || !pw) {
        return res.status(400).json({ status: "error", message: "Email and password are required" });
    }

    try {
        const [result] = await db.query("SELECT * FROM users WHERE email = ? LIMIT 1", [email]);

        if (result.length === 1 && await bcrypt.compare(pw, result[0].password)) {
            const user = result[0];
            const token = jwt.sign({ id: user.id, role: user.role }, getJwtSecret(), { expiresIn: '1d' });

            setAuthCookies(res, token, user.id, user.role);

            res.json({ "status": "ok" });
        } else {
            clearAuthCookies(res);
            res.json({ "status": "" });
        }
    } catch (err) {
        next(err);
    }
};

const logout = (req, res) => {
    clearAuthCookies(res);
    res.json({ "stat": "nice" });
};

const getConnectedUser = (req, res) => {
    // Rely on verified req.user from JWT payload if available
    if (req.user) {
        return res.json({ id: req.user.id, role: req.user.role });
    }
    // Fallback reading from cookies
    const id = req.cookies ? req.cookies.get("ID") : null;
    const role = req.cookies ? req.cookies.get("role") : null;
    res.json({ id: id, role: role });
};

module.exports = {
    register,
    login,
    logout,
    getConnectedUser
};
