# Pépinière Maamoura — E-Commerce Plant Nursery

A full-stack plant nursery e-commerce application built with **Node.js**, **Express**, **EJS**, and **MySQL**.

## Features

- Browse and search plants by category
- User registration and JWT authentication
- Shopping cart with quantity management
- Order placement and admin order tracking
- Admin dashboard for product and inventory management
- Smooth UI animations powered by [Motion](https://motion.dev) (successor to Framer Motion)

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [MySQL](https://www.mysql.com/) 8+

## Setup

1. **Clone and install dependencies**

```bash
npm install
npm run build
```

2. **Configure environment**

```bash
cp .env.example .env
```

Edit `.env` with your database credentials and a secure `JWT_SECRET`.

3. **Create the database**

```bash
mysql -u root -p < schema.sql
```

4. **Start the server**

```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Visit [http://localhost:3000](http://localhost:3000)

## Deployment

Set these environment variables on your hosting platform (Render, Railway, VPS, etc.):

| Variable     | Description                          |
|-------------|--------------------------------------|
| `NODE_ENV`  | Set to `production`                  |
| `PORT`      | Port the server listens on           |
| `DB_HOST`   | MySQL host                           |
| `DB_USER`   | MySQL username                       |
| `DB_PASSWORD` | MySQL password                     |
| `DB_NAME`   | Database name (`store`)              |
| `DB_PORT`   | MySQL port (default `3306`)          |
| `JWT_SECRET`| Long random secret string            |

Health check endpoint: `GET /health`

## Scripts

| Command        | Description                              |
|----------------|------------------------------------------|
| `npm start`    | Run production server                    |
| `npm run dev`  | Run with nodemon (development)           |
| `npm run build`| Bundle Motion animation library          |

## Project Structure

```
├── app.js              # Express server & API routes
├── schema.sql          # Database schema + sample data
├── views/              # EJS templates
├── assets/
│   ├── css/            # Stylesheets
│   └── js/             # Client-side scripts
└── jwt/middleware.js   # Auth middleware
```

## Admin Access

The first user registered with email `fedibenali8@gmail.com` is automatically assigned the admin role. All other users receive the `user` role.

## License

ISC
