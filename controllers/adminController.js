const db = require('../config/db');

const getStats = async (req, res, next) => {
    try {
        const [[{ totalSales }]] = await db.query(
            "SELECT COUNT(*) as totalSales FROM orders WHERE stat IS NOT NULL"
        );
        const [[{ totalProducts }]] = await db.query(
            "SELECT COUNT(*) as totalProducts FROM plants"
        );
        const [[{ totalCustomers }]] = await db.query(
            "SELECT COUNT(*) as totalCustomers FROM users WHERE role = 'user'"
        );

        const [revenueResult] = await db.query(
            `SELECT SUM(orders.qte * plants.price) as totalRevenue
             FROM orders
             INNER JOIN plants ON plants.id = orders.productId
             WHERE orders.stat IS NOT NULL`
        );
        const totalRevenue = revenueResult[0].totalRevenue || 0;

        res.json({
            totalSales: totalSales || 0,
            totalProducts: totalProducts || 0,
            totalCustomers: totalCustomers || 0,
            totalRevenue: parseFloat(totalRevenue).toFixed(2)
        });
    } catch (err) {
        next(err);
    }
};

const getOrders = async (req, res, next) => {
    try {
        const [result] = await db.query(
            `SELECT orders.id as orderId, orders.qte as oqte, orders.stat,
                    plants.name, plants.price, plants.img,
                    users.email, users.firstname, users.lastname
             FROM orders
             INNER JOIN plants ON plants.id = orders.productId
             INNER JOIN users ON users.id = orders.userId
             WHERE orders.stat IS NOT NULL
             ORDER BY orders.id DESC`
        );
        res.json({ orders: result });
    } catch (err) {
        next(err);
    }
};

const updateOrderStatus = async (req, res, next) => {
    const { orderId, stat } = req.body;
    const allowed = ["placed", "Processing", "done"];
    if (!allowed.includes(stat)) {
        return res.status(400).json({ stat: "invalid status" });
    }
    try {
        await db.query("UPDATE orders SET stat = ? WHERE id = ?", [stat, orderId]);
        res.json({ stat: "okk" });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getStats,
    getOrders,
    updateOrderStatus
};
