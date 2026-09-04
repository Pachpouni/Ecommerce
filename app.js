require('dotenv').config();
const express = require("express");
const Cookies = require('cookies');
const helmet = require('helmet');
const morgan = require('morgan');

const { checkUserSession } = require('./middleware/auth');
const { apiLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');

const viewRoutes = require('./routes/viewRoutes');
const apiRoutes = require('./routes/apiRoutes');

const app = express();

// Security headers configured for EJS and external CDN resources
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));

if (process.env.NODE_ENV === 'production') {
    app.use(morgan('combined'));
} else {
    app.use(morgan('dev'));
}

app.use(Cookies.express());
app.set("view engine", "ejs");
app.set("views", "./views");

app.use(express.json());
app.use(express.static("assets"));
app.use(express.urlencoded({ extended: false }));

// Apply session checker globally
app.use(checkUserSession);

// Apply rate limiting to API routes
app.use('/api', apiLimiter);

// Mount routes
app.use('/', viewRoutes);
app.use('/api', apiRoutes);

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT} → http://localhost:${PORT}/`);
});

module.exports = app;