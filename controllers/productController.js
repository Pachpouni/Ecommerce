const db = require('../config/db');

const getProducts = async (req, res, next) => {
    const cat = req.body.Cat;
    const search = req.body.Search || "";
    try {
        let sqlCmd = "SELECT * FROM plants WHERE 1=1";
        let params = [];

        if (cat && cat !== "") {
            sqlCmd += " AND cat = ?";
            params.push(cat);
        }

        if (search !== "") {
            sqlCmd += " AND (name LIKE ? OR label LIKE ?)";
            params.push(`%${search}%`, `%${search}%`);
        }

        const [result] = await db.query(sqlCmd, params);
        res.json({ "list": result });
    } catch (err) {
        next(err);
    }
};

const getProductById = async (req, res, next) => {
    const id = req.params.id;
    try {
        const [result] = await db.query("SELECT * FROM plants WHERE id = ?", [id]);
        if (result.length === 1) {
            res.json({ "product": result[0] });
        } else {
            res.status(404).json({ "error": "Product not found" });
        }
    } catch (err) {
        next(err);
    }
};

const addProduct = async (req, res, next) => {
    const { pn, cat, p, qte, desc, url } = req.body;
    try {
        const [result] = await db.query(
            "INSERT INTO plants (name, cat, price, qte, label, img) VALUES (?, ?, ?, ?, ?, ?)",
            [pn, cat, p, qte, desc, url]
        );
        res.json({ "stat": result.affectedRows === 1 ? "okk" : "" });
    } catch (err) {
        next(err);
    }
};

const editProduct = async (req, res, next) => {
    const { id, pn, cat, p, qte, desc, url } = req.body;
    try {
        await db.query(
            "UPDATE plants SET name = ?, cat = ?, price = ?, qte = ?, label = ?, img = ? WHERE id = ?",
            [pn, cat, p, qte, desc, url, id]
        );
        res.json({ stat: "okk" });
    } catch (err) {
        next(err);
    }
};

const deleteProduct = async (req, res, next) => {
    const { id } = req.body;
    try {
        await db.query("DELETE FROM plants WHERE id = ?", [id]);
        res.json({ stat: "okk" });
    } catch (err) {
        next(err);
    }
};

const getAdminProducts = async (req, res, next) => {
    try {
        const [result] = await db.query("SELECT * FROM plants ORDER BY id DESC");
        res.json({ products: result });
    } catch (err) {
        next(err);
    }
};

module.exports = {
    getProducts,
    getProductById,
    addProduct,
    editProduct,
    deleteProduct,
    getAdminProducts
};
