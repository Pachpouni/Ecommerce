require('dotenv').config();
const express = require("express");
const mysql = require("mysql2");
const Cookies = require('cookies');
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authenticateToken = require('./jwt/middleware');

const app = express();
const isProduction = process.env.NODE_ENV === "production";

app.use(Cookies.express());
app.set("view engine", "ejs");
app.set("views", "./views");

app.use(express.json());
app.use(express.static("assets"));
app.use(express.urlencoded({ extended: false }));

const cookieOptions = {
    maxAge: 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: isProduction ? "strict" : "lax",
    secure: isProduction,
};

const setAuthCookies = (res, token, userId, role) => {
    res.cookies.set("token", token, cookieOptions);
    res.cookies.set("ID", userId, cookieOptions);
    res.cookies.set("role", role, cookieOptions);
};

const clearAuthCookies = (res) => {
    res.cookies.set("token", null);
    res.cookies.set("ID", null);
    res.cookies.set("role", null);
};

// Initialize connection using environment variables
let con = mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "root",
    database: process.env.DB_NAME || "store",
    port: process.env.DB_PORT || 3306
});

con.connect(function (err) {
    if (err) {
        console.error("Database connection error:", err.stack);
    } else {
        console.log("Database connected successfully!");
    }
});

// Promise wrapper for async/await
const db = con.promise();

// --- Auth / Role Middlewares ---
const isAdmin = (req, res, next) => {
    const role = req.cookies.get("role");
    if (req.user && (req.user.role === 'admin' || role === 'admin')) {
        next();
    } else {
        if (req.path.startsWith('/api/')) {
            return res.status(403).json({ error: "Access denied. Admin role required." });
        } else {
            res.redirect("/error");
        }
    }
};

const checkUserSession = (req, res, next) => {
    const token = req.cookies.get("token");
    if (token) {
        jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret', (err, decoded) => {
            if (!err) {
                req.user = decoded;
            }
        });
    }
    next();
};

// Apply session checker globally
app.use(checkUserSession);

// --- View Routes ---

app.get("/", (req, res) => {
    res.render("welcome");
});

app.get("/products", (req, res) => {
    res.render("products");
});

app.get("/products/:id", async (req, res) => {
    const productId = req.params.id;
    try {
        const [result] = await db.query("SELECT * FROM plants WHERE id = ?", [productId]);
        if (result.length === 1) {
            res.render("product-details", { product: result[0] });
        } else {
            res.redirect("/error");
        }
    } catch (err) {
        console.error(err);
        res.redirect("/error");
    }
});

app.get("/login", (req, res) => {
    res.render("login");
});

app.get("/register", (req, res) => {
    res.render("register");
});

app.get("/cart", authenticateToken, (req, res) => {
    res.render("cart");
});

app.get("/admin", authenticateToken, isAdmin, (req, res) => {
    res.render("admin");
});

app.get("/admin/orders", authenticateToken, isAdmin, (req, res) => {
    res.render("orders");
});

app.get("/error", (req, res) => {
    res.render("error");
});

app.get("/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
});


// --- API Routes ---

app.post("/api/register", async (req, res) => {
    const { fn, ln, mail, pw, tel, loc, type } = req.body;
    try {
        const [result] = await db.query("SELECT * FROM users WHERE email = ?", [mail]);
        
        if (result.length === 0) {
            const hashedPassword = await bcrypt.hash(pw, 10);
            const role = (mail === "fedibenali8@gmail.com") ? "admin" : "user";
            
            const [insertResult] = await db.query(
                "INSERT INTO users (firstname, lastname, phone, email, password, loc, role, pref) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                [fn, ln, tel, mail, hashedPassword, loc, role, type]
            );
            
            const token = jwt.sign({ id: insertResult.insertId, role: role }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '1d' });
            
            setAuthCookies(res, token, insertResult.insertId, role);
            
            res.json({ "status": "okk" });
        } else {
            res.json({ "status": "email" });
        }
    } catch (err) {
        console.error("Register API error:", err);
        res.status(500).json({ error: "Database error" });
    }
});

app.post("/api/login", async (req, res) => {
    const { email, pw } = req.body;
    try {
        const [result] = await db.query("SELECT * FROM users WHERE email = ? LIMIT 1", [email]);
        
        if (result.length === 1 && await bcrypt.compare(pw, result[0].password)) {
            const token = jwt.sign({ id: result[0].id, role: result[0].role }, process.env.JWT_SECRET || 'fallback_secret', { expiresIn: '1d' });
            
            setAuthCookies(res, token, result[0].id, result[0].role);
            
            res.json({ "status": "ok" });
        } else {
            clearAuthCookies(res);
            res.json({ "status": "" });
        }
    } catch (err) {
        console.error("Login API error:", err);
        res.status(500).json({ error: "Database error" });
    }
});

app.get("/api/connected", (req, res) => {
    const id = req.cookies.get("ID");
    const role = req.cookies.get("role");
    res.json({ "id": id, "role": role });
});

app.post("/logout", (req, res) => {
    clearAuthCookies(res);
    res.json({ "stat": "nice" });
});

// Products fetch endpoint (supporting Search and Category filtering)
app.post("/api/getProducts", async (req, res) => {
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
        console.error("GetProducts API error:", err);
        res.status(500).json({ error: "Database error" });
    }
});

// Add single product details API
app.get("/api/products/:id", async (req, res) => {
    const id = req.params.id;
    try {
        const [result] = await db.query("SELECT * FROM plants WHERE id = ?", [id]);
        if (result.length === 1) {
            res.json({ "product": result[0] });
        } else {
            res.status(404).json({ "error": "Product not found" });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ "error": "Database error" });
    }
});

// Cart = orders where stat IS NULL. Placed orders have stat set on the orders row.

// Cart / Order handling APIs
app.post("/api/addOrder", authenticateToken, async (req, res) => {
    const { u, p, q } = req.body;
    let r = "";

    if (!u || !p || !q || q <= 0) {
        return res.json({ status: "err" });
    }

    try {
        const [userResult] = await db.query("SELECT id FROM users WHERE id = ?", [u]);
        if (userResult.length) {
            const [plantResult] = await db.query("SELECT id, qte FROM plants WHERE id = ?", [p]);

            if (plantResult.length) {
                const [orderResult] = await db.query(
                    `SELECT o.id, o.qte FROM orders o
                     WHERE o.productId = ? AND o.userId = ? AND o.stat IS NULL
                     ORDER BY o.id DESC LIMIT 1`,
                    [p, u]
                );

                if (orderResult.length === 0) {
                    if (plantResult[0].qte < q) {
                        return res.json({ status: "insufficient_stock" });
                    }
                    await db.query(
                        "INSERT INTO orders (qte, productId, userId, stat) VALUES (?, ?, ?, NULL)",
                        [q, p, u]
                    );
                    await db.query("UPDATE plants SET qte = qte - ? WHERE id = ?", [q, p]);
                    r = "okk";
                } else {
                    r = "ordered";
                }
            } else {
                r = "plant_not_found";
            }
        } else {
            r = "user_not_found";
        }
        res.json({ status: r });
    } catch (err) {
        console.error("AddOrder API error:", err);
        res.status(500).json({ status: "database error" });
    }
});

app.get("/api/getcart", authenticateToken, async (req, res) => {
    const id = req.cookies.get("ID");
    try {
        const [result] = await db.query(
            `SELECT p.*, o.qte as oqte, o.id as orderId
             FROM plants p
             INNER JOIN orders o ON p.id = o.productId
             WHERE o.userId = ? AND o.stat IS NULL`,
            [id]
        );
        res.json({ "data": result });
    } catch (err) {
        console.error("GetCart API error:", err);
        res.status(500).json({ error: "Database error" });
    }
});

app.post("/api/updateCart", authenticateToken, async (req, res) => {
    const { newQte, id } = req.body;
    const uid = req.cookies.get("ID");
    try {
        const [orderItem] = await db.query(
            `SELECT o.id, o.qte, o.productId FROM orders o
             WHERE o.userId = ? AND o.productId = ? AND o.stat IS NULL`,
            [uid, id]
        );

        if (orderItem.length > 0) {
            const { id: oid, qte: oldQte, productId: pid } = orderItem[0];
            const diff = newQte - oldQte;

            if (diff > 0) {
                const [plant] = await db.query("SELECT qte FROM plants WHERE id = ?", [pid]);
                if (plant[0].qte < diff) {
                    return res.json({ stat: "insufficient_stock" });
                }
            }

            await db.query("UPDATE orders SET qte = ? WHERE id = ?", [newQte, oid]);
            await db.query("UPDATE plants SET qte = qte - ? WHERE id = ?", [diff, pid]);
            res.json({ stat: "nice" });
        } else {
            res.status(404).json({ stat: "not found" });
        }
    } catch (err) {
        console.error("UpdateCart API error:", err);
        res.status(500).json({ error: "Database error" });
    }
});

app.post("/api/removeFromCart", authenticateToken, async (req, res) => {
    const { id } = req.body;
    const uid = req.cookies.get("ID");
    try {
        const [orderItem] = await db.query(
            `SELECT o.id, o.qte, o.productId FROM orders o
             WHERE o.userId = ? AND o.productId = ? AND o.stat IS NULL`,
            [uid, id]
        );

        if (orderItem.length > 0) {
            const { id: oid, qte, productId } = orderItem[0];
            await db.query("UPDATE plants SET qte = qte + ? WHERE id = ?", [qte, productId]);
            await db.query("DELETE FROM orders WHERE id = ?", [oid]);
            res.json({ stat: "nice" });
        } else {
            res.status(404).json({ error: "Item not found in cart" });
        }
    } catch (err) {
        console.error("RemoveFromCart API error:", err);
        res.status(500).json({ error: "Database error" });
    }
});

app.post("/api/placeOrder", authenticateToken, async (req, res) => {
    const uid = req.cookies.get("ID");
    try {
        const [cartOrders] = await db.query(
            "SELECT id FROM orders WHERE userId = ? AND stat IS NULL",
            [uid]
        );

        if (cartOrders.length === 0) {
            return res.status(400).json({ "stat": "no items in cart" });
        }

        await db.query(
            "UPDATE orders SET stat = 'placed' WHERE userId = ? AND stat IS NULL",
            [uid]
        );

        res.json({ "stat": "okk" });
    } catch (err) {
        console.error("PlaceOrder API error:", err);
        res.status(500).json({ "stat": "database error" });
    }
});

// Admin Panel APIs
app.post("/api/addP", authenticateToken, isAdmin, async (req, res) => {
    const { pn, cat, p, qte, desc, url } = req.body;
    try {
        const [result] = await db.query(
            "INSERT INTO plants (name, cat, price, qte, label, img) VALUES (?, ?, ?, ?, ?, ?)",
            [pn, cat, p, qte, desc, url]
        );
        res.json({ "stat": result.affectedRows === 1 ? "okk" : "" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ "stat": "error" });
    }
});

app.post("/api/editP", authenticateToken, isAdmin, async (req, res) => {
    const { id, pn, cat, p, qte, desc, url } = req.body;
    try {
        await db.query(
            "UPDATE plants SET name = ?, cat = ?, price = ?, qte = ?, label = ?, img = ? WHERE id = ?",
            [pn, cat, p, qte, desc, url, id]
        );
        res.json({ stat: "okk" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ stat: "error" });
    }
});

app.post("/api/deleteP", authenticateToken, isAdmin, async (req, res) => {
    const { id } = req.body;
    try {
        await db.query("DELETE FROM plants WHERE id = ?", [id]);
        res.json({ stat: "okk" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ stat: "error" });
    }
});

app.get("/api/admin/stats", authenticateToken, isAdmin, async (req, res) => {
    try {
        const [[{ totalSales }]] = await db.query(
            "SELECT COUNT(*) as totalSales FROM orders WHERE stat IS NOT NULL"
        );
        const [[{ totalProducts }]] = await db.query("SELECT COUNT(*) as totalProducts FROM plants");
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
        console.error(err);
        res.status(500).json({ error: "Database error" });
    }
});

app.get("/api/getOrders", authenticateToken, isAdmin, async (req, res) => {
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
        console.error(err);
        res.status(500).json({ error: "Database error" });
    }
});

app.post("/api/updateOrderStatus", authenticateToken, isAdmin, async (req, res) => {
    const { orderId, stat } = req.body;
    const allowed = ["placed", "Processing", "done"];
    if (!allowed.includes(stat)) {
        return res.status(400).json({ stat: "invalid status" });
    }
    try {
        await db.query("UPDATE orders SET stat = ? WHERE id = ?", [stat, orderId]);
        res.json({ stat: "okk" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Database error" });
    }
});

// Admin: fetch all products for management
app.get("/api/admin/products", authenticateToken, isAdmin, async (req, res) => {
    try {
        const [result] = await db.query("SELECT * FROM plants ORDER BY id DESC");
        res.json({ products: result });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Database error" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} → http://localhost:${PORT}/`);
});