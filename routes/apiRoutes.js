const express = require('express');
const router = express.Router();

const { authenticateToken, isAdmin } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

const authController = require('../controllers/authController');
const productController = require('../controllers/productController');
const cartController = require('../controllers/cartController');
const adminController = require('../controllers/adminController');

// Auth routes
router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, authController.login);
router.get('/connected', authController.getConnectedUser);

// Product catalog routes
router.post('/getProducts', productController.getProducts);
router.get('/products/:id', productController.getProductById);

// Cart & checkout routes (require authentication)
router.post('/addOrder', authenticateToken, cartController.addOrder);
router.get('/getcart', authenticateToken, cartController.getCart);
router.post('/updateCart', authenticateToken, cartController.updateCart);
router.post('/removeFromCart', authenticateToken, cartController.removeFromCart);
router.post('/placeOrder', authenticateToken, cartController.placeOrder);

// Admin management routes (require authentication + admin role)
router.post('/addP', authenticateToken, isAdmin, productController.addProduct);
router.post('/editP', authenticateToken, isAdmin, productController.editProduct);
router.post('/deleteP', authenticateToken, isAdmin, productController.deleteProduct);
router.get('/admin/products', authenticateToken, isAdmin, productController.getAdminProducts);
router.get('/admin/stats', authenticateToken, isAdmin, adminController.getStats);
router.get('/getOrders', authenticateToken, isAdmin, adminController.getOrders);
router.post('/updateOrderStatus', authenticateToken, isAdmin, adminController.updateOrderStatus);

module.exports = router;
