const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../src/app');
const { ROLES } = require('../../src/constants/roles');

let mongoServer;
let adminToken;
let salesmanToken;
let shopkeeperToken;
let salesmanId;
let customerId;
let routeId;
let categoryId;
let productId;
let orderId;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Full Business Flow Integration Test', () => {
  step1RegisterUsers();
  step2CreateCategoryProductRouteCustomer();
  step3SalesmanVisitAndOrderCreation();
  step4AdminOrderProcessingDeliveryPayment();
});

function step1RegisterUsers() {
  it('1. Should register Admin, Salesman, and Shopkeeper', async () => {
    // Register Admin
    const adminRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Admin User',
        email: 'admin.test@example.com',
        mobile: '9000000001',
        password: 'AdminPassword123!',
        role: ROLES.ADMIN
      });
    expect(adminRes.status).toBe(201);
    adminToken = adminRes.body.data.accessToken;

    // Login Admin
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ emailOrMobile: 'admin.test@example.com', password: 'AdminPassword123!' });
    expect(loginRes.status).toBe(200);

    // Admin creates Salesman (User + Profile)
    const salesmanRes = await request(app)
      .post('/api/v1/salesmen')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Vikram Salesman',
        email: 'vikram.salesman@example.com',
        mobile: '9000000002',
        password: 'SalesmanPassword123!',
        employeeId: 'EMP-101'
      });
    expect(salesmanRes.status).toBe(201);
    salesmanId = salesmanRes.body.data._id;

    // Login Salesman
    const salesmanLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ emailOrMobile: 'vikram.salesman@example.com', password: 'SalesmanPassword123!' });
    expect(salesmanLogin.status).toBe(200);
    salesmanToken = salesmanLogin.body.data.accessToken;

    // Register Shopkeeper
    const shopkeeperRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Patel Shop Owner',
        email: 'patel.shopkeeper@example.com',
        mobile: '9000000003',
        password: 'ShopkeeperPassword123!',
        role: ROLES.SHOPKEEPER
      });
    expect(shopkeeperRes.status).toBe(201);
    shopkeeperToken = shopkeeperRes.body.data.accessToken;
  });
}

function step2CreateCategoryProductRouteCustomer() {
  it('2. Should create Category, Product, Route, and Customer', async () => {
    // Admin creates Category
    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Snacks & Biscuits', description: 'Packaged snacks' });
    expect(catRes.status).toBe(201);
    categoryId = catRes.body.data._id;

    // Admin creates Product
    const prodRes = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Butter Cookies 200g',
        sku: 'COOK-001',
        category: categoryId,
        purchasePrice: 30,
        sellingPrice: 45,
        mrp: 50,
        stock: 500,
        minimumOrderQuantity: 2
      });
    expect(prodRes.status).toBe(201);
    productId = prodRes.body.data._id;

    // Admin creates Route
    const routeRes = await request(app)
      .post('/api/v1/routes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'CG Road Route',
        code: 'RTE-CGR-01',
        areas: ['CG Road', 'Ellisbridge'],
        assignedSalesman: salesmanId
      });
    expect(routeRes.status).toBe(201);
    routeId = routeRes.body.data._id;

    // Admin creates Customer
    const custRes = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        shopName: 'Metro Provision Store',
        ownerName: 'Metro Owner',
        mobile: '9000000004',
        email: 'metro@example.com',
        address: '10, CG Road',
        area: 'CG Road',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380009',
        assignedSalesman: salesmanId,
        assignedRoute: routeId,
        creditLimit: 20000
      });
    expect(custRes.status).toBe(201);
    customerId = custRes.body.data._id;
  });
}

function step3SalesmanVisitAndOrderCreation() {
  it('3. Salesman visits customer and creates an order', async () => {
    // Salesman starts visit
    const visitRes = await request(app)
      .post('/api/v1/visits/start')
      .set('Authorization', `Bearer ${salesmanToken}`)
      .send({
        customerId,
        routeId,
        startLatitude: 23.0225,
        startLongitude: 72.5714,
        notes: 'Monthly order collection visit'
      });
    expect(visitRes.status).toBe(201);
    const visitId = visitRes.body.data._id;

    // Salesman creates order for customer
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${salesmanToken}`)
      .set('Idempotency-Key', 'unique-idempotent-key-101')
      .send({
        customerId,
        routeId,
        items: [{ productId, quantity: 10 }],
        discount: 50,
        tax: 25,
        notes: 'Deliver before 5 PM'
      });
    expect(orderRes.status).toBe(201);
    orderId = orderRes.body.data._id;
    // Subtotal: 10 * 45 = 450. Grand Total: 450 - 50 + 25 = 425
    expect(orderRes.body.data.grandTotal).toBe(425);

    // Salesman completes visit
    const completeVisitRes = await request(app)
      .patch(`/api/v1/visits/${visitId}/complete`)
      .set('Authorization', `Bearer ${salesmanToken}`)
      .send({ status: 'COMPLETED', notes: 'Order placed successfully' });
    expect(completeVisitRes.status).toBe(200);
  });
}

function step4AdminOrderProcessingDeliveryPayment() {
  it('4. Admin confirms order, processes, delivers, and records payment', async () => {
    // Admin confirms order
    const confirmRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'CONFIRMED' });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.data.orderStatus).toBe('CONFIRMED');

    // Admin updates order to PROCESSING
    const processRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'PROCESSING' });
    expect(processRes.status).toBe(200);

    // Admin updates order to READY_FOR_DELIVERY
    const readyRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'READY_FOR_DELIVERY' });
    expect(readyRes.status).toBe(200);

    // Admin starts delivery
    const startDeliveryRes = await request(app)
      .post(`/api/v1/deliveries/${orderId}/start`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ deliveryNotes: 'Dispatched in van 1' });
    expect(startDeliveryRes.status).toBe(200);

    // Admin completes delivery
    const completeDeliveryRes = await request(app)
      .post(`/api/v1/deliveries/${orderId}/complete`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ deliveryNotes: 'Delivered at shop counter', customerConfirmation: 'Received by Owner' });
    expect(completeDeliveryRes.status).toBe(200);

    // Admin records payment of ₹425
    const paymentRes = await request(app)
      .post('/api/v1/payments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        customerId,
        orderId,
        amount: 425,
        method: 'UPI',
        transactionReference: 'UPI/20260816/998811'
      });
    expect(paymentRes.status).toBe(201);

    // Verify order completed status after full payment
    const finalOrderRes = await request(app)
      .get(`/api/v1/orders/${orderId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(finalOrderRes.status).toBe(200);
    expect(finalOrderRes.body.data.paymentStatus).toBe('PAID');
    expect(finalOrderRes.body.data.orderStatus).toBe('COMPLETED');

    // Verify customer ledger and outstanding balance is zero
    const ledgerRes = await request(app)
      .get(`/api/v1/customers/${customerId}/ledger`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ledgerRes.status).toBe(200);
    expect(ledgerRes.body.data.length).toBeGreaterThanOrEqual(2); // Order + Payment entries
    expect(ledgerRes.body.pagination.total).toBeGreaterThanOrEqual(2);
  });
}
