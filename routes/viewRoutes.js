const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, isAdmin } = require('../middleware/auth');
const authController = require('../controllers/authController');

router.get('/', (req, res) => {
    res.render('welcome');
});

router.get('/products', (req, res) => {
    res.render('products');
});

router.get('/products/:id', async (req, res, next) => {
    const productId = req.params.id;
    try {
        const [result] = await db.query("SELECT * FROM plants WHERE id = ?", [productId]);
        if (result.length === 1) {
            res.render("product-details", { product: result[0] });
        } else {
            res.redirect("/error");
        }
    } catch (err) {
        next(err);
    }
});

router.get('/login', (req, res) => {
    res.render('login');
});

router.get('/register', (req, res) => {
    res.render('register');
});

router.get('/cart', authenticateToken, (req, res) => {
    res.render('cart');
});

router.get('/admin', authenticateToken, isAdmin, (req, res) => {
    res.render('admin');
});

router.get('/admin/orders', authenticateToken, isAdmin, (req, res) => {
    res.render('orders');
});

router.get('/error', (req, res) => {
    res.render('error');
});

router.get('/health', (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});

router.post('/logout', authController.logout);

module.exports = router;
