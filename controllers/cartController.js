const db = require('../config/db');

const addOrder = async (req, res, next) => {
    // Rely strictly on verified user ID from JWT payload
    const userId = req.user.id;
    const { p, q } = req.body;

    const productId = parseInt(p, 10);
    const quantity = parseInt(q, 10);

    if (!productId || !quantity || quantity <= 0) {
        return res.json({ status: "err" });
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const [plantResult] = await connection.query(
            "SELECT id, qte FROM plants WHERE id = ? FOR UPDATE",
            [productId]
        );

        if (plantResult.length === 0) {
            await connection.rollback();
            return res.json({ status: "plant_not_found" });
        }

        const [existingOrder] = await connection.query(
            `SELECT id, qte FROM orders 
             WHERE productId = ? AND userId = ? AND stat IS NULL 
             ORDER BY id DESC LIMIT 1`,
            [productId, userId]
        );

        if (existingOrder.length > 0) {
            await connection.rollback();
            return res.json({ status: "ordered" });
        }

        if (plantResult[0].qte < quantity) {
            await connection.rollback();
            return res.json({ status: "insufficient_stock" });
        }

        await connection.query(
            "INSERT INTO orders (qte, productId, userId, stat) VALUES (?, ?, ?, NULL)",
            [quantity, productId, userId]
        );

        await connection.query(
            "UPDATE plants SET qte = qte - ? WHERE id = ?",
            [quantity, productId]
        );

        await connection.commit();
        res.json({ status: "okk" });
    } catch (err) {
        await connection.rollback();
        next(err);
    } finally {
        connection.release();
    }
};

const getCart = async (req, res, next) => {
    // Strictly use authenticated user ID
    const userId = req.user.id;
    try {
        const [result] = await db.query(
            `SELECT p.*, o.qte as oqte, o.id as orderId
             FROM plants p
             INNER JOIN orders o ON p.id = o.productId
             WHERE o.userId = ? AND o.stat IS NULL`,
            [userId]
        );
        res.json({ "data": result });
    } catch (err) {
        next(err);
    }
};

const updateCart = async (req, res, next) => {
    const userId = req.user.id;
    const { newQte, id } = req.body;
    const requestedQty = parseInt(newQte, 10);
    const productId = parseInt(id, 10);

    if (isNaN(requestedQty) || requestedQty <= 0 || isNaN(productId)) {
        return res.status(400).json({ stat: "invalid input" });
    }

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const [orderItem] = await connection.query(
            `SELECT o.id, o.qte, o.productId FROM orders o
             WHERE o.userId = ? AND o.productId = ? AND o.stat IS NULL FOR UPDATE`,
            [userId, productId]
        );

        if (orderItem.length === 0) {
            await connection.rollback();
            return res.status(404).json({ stat: "not found" });
        }

        const { id: oid, qte: oldQte, productId: pid } = orderItem[0];
        const diff = requestedQty - oldQte;

        if (diff > 0) {
            const [plant] = await connection.query(
                "SELECT qte FROM plants WHERE id = ? FOR UPDATE",
                [pid]
            );
            if (plant.length === 0 || plant[0].qte < diff) {
                await connection.rollback();
                return res.json({ stat: "insufficient_stock" });
            }
        }

        await connection.query("UPDATE orders SET qte = ? WHERE id = ?", [requestedQty, oid]);
        await connection.query("UPDATE plants SET qte = qte - ? WHERE id = ?", [diff, pid]);

        await connection.commit();
        res.json({ stat: "nice" });
    } catch (err) {
        await connection.rollback();
        next(err);
    } finally {
        connection.release();
    }
};

const removeFromCart = async (req, res, next) => {
    const userId = req.user.id;
    const { id } = req.body;
    const productId = parseInt(id, 10);

    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();

        const [orderItem] = await connection.query(
            `SELECT o.id, o.qte, o.productId FROM orders o
             WHERE o.userId = ? AND o.productId = ? AND o.stat IS NULL FOR UPDATE`,
            [userId, productId]
        );

        if (orderItem.length === 0) {
            await connection.rollback();
            return res.status(404).json({ error: "Item not found in cart" });
        }

        const { id: oid, qte, productId: pid } = orderItem[0];
        await connection.query("UPDATE plants SET qte = qte + ? WHERE id = ?", [qte, pid]);
        await connection.query("DELETE FROM orders WHERE id = ?", [oid]);

        await connection.commit();
        res.json({ stat: "nice" });
    } catch (err) {
        await connection.rollback();
        next(err);
    } finally {
        connection.release();
    }
};

const placeOrder = async (req, res, next) => {
    const userId = req.user.id;
    try {
        const [cartOrders] = await db.query(
            "SELECT id FROM orders WHERE userId = ? AND stat IS NULL",
            [userId]
        );

        if (cartOrders.length === 0) {
            return res.status(400).json({ "stat": "no items in cart" });
        }

        await db.query(
            "UPDATE orders SET stat = 'placed' WHERE userId = ? AND stat IS NULL",
            [userId]
        );

        res.json({ "stat": "okk" });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    addOrder,
    getCart,
    updateCart,
    removeFromCart,
    placeOrder
};
