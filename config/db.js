const mysql = require('mysql2');

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
    database: process.env.DB_NAME || 'store',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const promisePool = pool.promise();

// Log connection verification attempt
promisePool.getConnection()
    .then(connection => {
        console.log('Database pool connected successfully!');
        connection.release();
    })
    .catch(err => {
        console.error('Database pool connection error:', err.message);
    });

module.exports = promisePool;
