const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const { ROLES } = require('../../src/constants/roles');

let mongoServer;
let adminToken;
let shopkeeperToken;
let categoryId;
let productId;
let customerId;
let orderId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  // Setup initial users, category, product, customer
  const adminRes = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Admin Negative',
      email: 'admin.neg@example.com',
      mobile: '9111111111',
      password: 'AdminPassword123!',
      role: ROLES.ADMIN
    });
  adminToken = adminRes.body.data.accessToken;

  const shopRes = await request(app)
    .post('/api/v1/auth/register')
    .send({
      name: 'Shopkeeper Negative',
      email: 'shop.neg@example.com',
      mobile: '9222222222',
      password: 'ShopPassword123!',
      role: ROLES.SHOPKEEPER
    });
  shopkeeperToken = shopRes.body.data.accessToken;

  const catRes = await request(app)
    .post('/api/v1/categories')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Limited Stock Goods' });
  categoryId = catRes.body.data._id;

  const prodRes = await request(app)
    .post('/api/v1/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Rare Spice 50g',
      sku: 'SPICE-001',
      category: categoryId,
      purchasePrice: 100,
      sellingPrice: 150,
      mrp: 200,
      stock: 5,
      minimumOrderQuantity: 1
    });
  productId = prodRes.body.data._id;

  const custRes = await request(app)
    .post('/api/v1/customers')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      shopName: 'Small Corner Shop',
      ownerName: 'Corner Owner',
      mobile: '9333333333',
      address: 'Street 1',
      area: 'North Area',
      city: 'City A',
      state: 'State B',
      pincode: '110001',
      creditLimit: 200 // Very low credit limit for testing
    });
  customerId = custRes.body.data._id;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Negative Scenario Tests', () => {
  it('Should reject login with wrong password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ emailOrMobile: 'admin.neg@example.com', password: 'WrongPassword' });
    expect(res.status).toBe(401);
    expect(res.body.errorCode).toBe('INVALID_CREDENTIALS');
  });

  it('Should reject request with invalid JWT token', async () => {
    const res = await request(app)
      .get('/api/v1/customers')
      .set('Authorization', 'Bearer invalid_fake_jwt_token');
    expect(res.status).toBe(401);
    expect(res.body.errorCode).toBe('INVALID_TOKEN');
  });

  it('Should reject non-admin from creating products (RBAC)', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${shopkeeperToken}`)
      .send({
        name: 'Unauthorized Item',
        sku: 'UNAUTH-001',
        category: categoryId,
        purchasePrice: 10,
        sellingPrice: 20,
        mrp: 25,
        stock: 50
      });
    expect(res.status).toBe(403);
  });

  it('Should reject order creation when requested quantity exceeds stock', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        customerId,
        items: [{ productId, quantity: 100 }] // Available stock is only 5
      });
    expect(res.status).toBe(400);
    expect(res.body.errorCode).toBe('INSUFFICIENT_STOCK');
  });

  it('Should reject order creation when total exceeds customer credit limit', async () => {
    const res = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        customerId,
        items: [{ productId, quantity: 2 }] // Total: 2 * 150 = 300 > creditLimit (200)
      });
    expect(res.status).toBe(400);
    expect(res.body.errorCode).toBe('CREDIT_LIMIT_EXCEEDED');
  });

  it('Should reject invalid status transition (PLACED -> DELIVERED)', async () => {
    // Create a valid small order within credit limit (1 * 150 = 150 <= 200)
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        customerId,
        items: [{ productId, quantity: 1 }]
      });
    expect(orderRes.status).toBe(201);
    orderId = orderRes.body.data._id;

    // Attempt direct transition PLACED -> DELIVERED (invalid, must go PLACED -> CONFIRMED)
    const invalidStatusRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'DELIVERED' });

    expect(invalidStatusRes.status).toBe(400);
    expect(invalidStatusRes.body.errorCode).toBe('INVALID_STATUS_TRANSITION');
  });
});
