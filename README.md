# Sales, Order, Route, Delivery & Payment Management System Backend

Production-Ready Node.js + Express.js + MongoDB + Mongoose REST API backend for a multi-role Sales, Order, Route, Delivery & Payment Management System.

---

## 🚀 Features

- **3 User Roles**: Admin, Salesman, Shopkeeper.
- **JWT Authentication & Authorization**: Access tokens, refresh tokens, role-based access control (RBAC).
- **Customer Management**: Shopkeeper profiles, salesman & route assignment, credit limits, outstanding balances, ledger.
- **Salesman & Visit Management**: Route-wise visits, live geotagging (lat/lng), visit status tracking.
- **Route Management**: Geographical routes, customer grouping, performance metrics.
- **Product & Category Catalog**: Unique SKUs, low-stock alerts, active dependency validation.
- **Order Engine**:
  - Item price snapshotting.
  - Strict server-side total/tax/discount calculations.
  - Credit limit checking (`outstandingAmount + orderAmount <= creditLimit`).
  - Idempotency key support (`Idempotency-Key` header) to prevent duplicate orders.
  - Strict order lifecycle state machine:
    `DRAFT` → `PLACED` → `CONFIRMED` → `PROCESSING` → `READY_FOR_DELIVERY` → `OUT_FOR_DELIVERY` → `DELIVERED` → `COMPLETED`.
- **Stock Management**: Mongoose transactions tracking `StockTransaction` (STOCK_IN, RESERVED, RELEASED, SOLD, ADJUSTMENT).
- **Delivery System**: Admin-driven delivery dispatch and completion.
- **Payment & Ledger System**: Cash/UPI/Bank Transfer/Cheque payments with automatic customer ledger updates (debit/credit) and order status synchronization.
- **Notifications**: Internal notification service for key events.
- **Reports & Analytics**: High-performance MongoDB aggregation pipelines for daily/monthly sales, by-salesman, by-route, and by-product analysis.
- **Audit Logging**: Full audit trail recording user, action, module, old/new values, IP, user-agent.
- **Swagger Documentation**: Interactive OpenAPI documentation available at `/api-docs`.
- **Comprehensive Testing**: Unit, Integration (full business flow), and Negative tests using Jest and Supertest.

---

## 🛠️ Technology Stack

- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ORM
- **Security**: Helmet, CORS, Express-Rate-Limit, Bcrypt.js, JsonWebToken
- **Validation**: Joi
- **Documentation**: Swagger UI Express, Swagger JSDoc
- **Testing**: Jest, Supertest, MongoDB Memory Server

---

## 📁 Project Structure

```text
backend/
├── src/
│   ├── config/          # Environment, Database, Swagger configs
│   ├── constants/       # Roles, Statuses, Lifecycle maps
│   ├── controllers/     # Express route handlers
│   ├── jobs/            # Scheduled tasks
│   ├── middleware/      # Auth, Role, Validation, Rate Limiter, Idempotency, Error Handler
│   ├── models/          # Mongoose Schemas (User, Customer, Salesman, Route, Product, etc.)
│   ├── routes/          # Express Routers (v1)
│   ├── seed/            # Development data seeder
│   ├── services/        # Business logic & Database operations
│   ├── utils/           # ApiError, Response Handler, Async Wrapper, Logger
│   ├── validators/      # Joi validation schemas
│   ├── app.js           # Express app setup
│   └── server.js        # HTTP server entry point & graceful shutdown
├── tests/
│   ├── unit/            # Auth & logic unit tests
│   └── integration/     # End-to-end business flow & negative tests
├── .env.example
├── package.json
└── README.md
```

---

## ⚙️ Installation & Setup

### 1. Prerequisites
- Node.js (v18 or higher)
- MongoDB server running locally or MongoDB Atlas connection string

### 2. Installation
```bash
npm install
```

### 3. Environment Configuration
Create a `.env` file from `.env.example`:
```bash
cp .env.example .env
```

Configure parameters in `.env`:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/sales_management_db
JWT_ACCESS_SECRET=your_access_token_secret
JWT_REFRESH_SECRET=your_refresh_token_secret
JWT_ACCESS_EXPIRES_IN=1d
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGIN=*
```

---

## 🚦 Seed Initial Data

Populate initial Admin, Salesman, Shopkeeper, Categories, Products, and Routes:
```bash
npm run seed
```

Default Seed Credentials:
- **Admin**: `admin@ravisales.com` / `AdminPassword123!`
- **Salesman**: `rahul.salesman@ravisales.com` / `SalesmanPassword123!`
- **Shopkeeper**: `patelstore@gmail.com` / `ShopkeeperPassword123!`

---

## 🏃 Running the Application

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

---

## 🧪 Running Tests

Execute unit, integration, and negative test suites:
```bash
npm test
```

---

## 📖 API Documentation

Interactive Swagger API documentation is available at:
`http://localhost:5000/api-docs`

Health check endpoint:
`GET http://localhost:5000/health`

---

## 🔄 Main Business Flow

1. **Admin** creates Categories, Products, Salesmen, Routes, and Customers.
2. **Salesman** logs in, views today's assigned route, starts a Visit to a Customer.
3. **Salesman / Shopkeeper** creates an Order. Backend validates stock, credit limit, calculates prices, and reserves stock.
4. **Admin** confirms the Order (updates Customer Ledger & Outstanding Amount).
5. **Admin** sets status to Processing → Ready For Delivery → Starts Delivery → Completes Delivery.
6. **Admin / Salesman** records Payment (updates Ledger, reduces Outstanding Amount, marks Order as COMPLETED).
