const mongoose = require('mongoose');
const env = require('../config/env');
const User = require('../models/User');
const Customer = require('../models/Customer');
const Salesman = require('../models/Salesman');
const Route = require('../models/Route');
const Category = require('../models/Category');
const Product = require('../models/Product');
const { ROLES } = require('../constants/roles');

const seedData = async (shouldDisconnect = true) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      console.log('[Seed] Connecting to Database...');
      try {
        await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
      } catch (err) {
        console.warn(`[Seed Warning] Remote DB connection failed (${err.message}). Using MongoMemoryServer...`);
        const { MongoMemoryServer } = require('mongodb-memory-server');
        const mongod = await MongoMemoryServer.create();
        await mongoose.connect(mongod.getUri());
      }
    }

    console.log('[Seed] Clearing existing collection data...');

    await User.deleteMany({});
    await Customer.deleteMany({});
    await Salesman.deleteMany({});
    await Route.deleteMany({});
    await Category.deleteMany({});
    await Product.deleteMany({});

    console.log('[Seed] Creating Admin User...');
    const adminUser = await User.create({
      name: 'System Admin',
      email: 'admin@ravisales.com',
      mobile: '9898000000',
      password: 'AdminPassword123!',
      role: ROLES.ADMIN
    });

    console.log('[Seed] Creating Salesman Users & Profiles...');
    const salesmanUser1 = await User.create({
      name: 'Rahul Sharma',
      email: 'rahul.salesman@ravisales.com',
      mobile: '9898111111',
      password: 'SalesmanPassword123!',
      role: ROLES.SALESMAN
    });

    const salesmanProfile1 = await Salesman.create({
      userId: salesmanUser1._id,
      employeeId: 'EMP-001',
      name: salesmanUser1.name,
      mobile: salesmanUser1.mobile,
      joiningDate: new Date('2024-01-15')
    });

    console.log('[Seed] Creating Categories & Products...');
    const categoryGrocery = await Category.create({
      name: 'Grocery & Staples',
      description: 'Daily staple products and cooking essentials'
    });

    const categoryBeverages = await Category.create({
      name: 'Beverages',
      description: 'Soft drinks, juices, tea and coffee'
    });

    const product1 = await Product.create({
      name: 'Basmati Rice 5kg Pack',
      sku: 'PRD-RICE-001',
      category: categoryGrocery._id,
      description: 'Premium long grain basmati rice',
      unit: 'PACK',
      purchasePrice: 400,
      sellingPrice: 520,
      mrp: 600,
      minimumOrderQuantity: 1,
      stock: 100,
      lowStockThreshold: 15
    });

    const product2 = await Product.create({
      name: 'Sunflower Cooking Oil 1L',
      sku: 'PRD-OIL-002',
      category: categoryGrocery._id,
      description: 'Refined sunflower edible oil',
      unit: 'BOTTLE',
      purchasePrice: 110,
      sellingPrice: 145,
      mrp: 170,
      minimumOrderQuantity: 2,
      stock: 200,
      lowStockThreshold: 20
    });

    const product3 = await Product.create({
      name: 'Energy Drink 250ml Can',
      sku: 'PRD-BEV-003',
      category: categoryBeverages._id,
      description: 'Refreshing carbonated energy drink',
      unit: 'CAN',
      purchasePrice: 45,
      sellingPrice: 65,
      mrp: 75,
      minimumOrderQuantity: 5,
      stock: 300,
      lowStockThreshold: 50
    });

    console.log('[Seed] Creating Geographical Routes...');
    const routeNaranpura = await Route.create({
      name: 'Naranpura Commercial Route',
      code: 'RTE-NAR-01',
      description: 'Covers Naranpura cross roads and vegetable market area',
      areas: ['Naranpura', 'Ankur Cross Roads', 'Sola Road'],
      assignedSalesman: salesmanProfile1._id
    });

    salesmanProfile1.assignedRoutes.push(routeNaranpura._id);
    await salesmanProfile1.save();

    console.log('[Seed] Creating Shopkeepers & Customer Accounts...');
    const shopkeeperUser1 = await User.create({
      name: 'Patel Store Owner',
      email: 'patelstore@gmail.com',
      mobile: '9898222222',
      password: 'ShopkeeperPassword123!',
      role: ROLES.SHOPKEEPER
    });

    const customer1 = await Customer.create({
      userId: shopkeeperUser1._id,
      shopName: 'Patel General Store',
      ownerName: 'Jayesh Patel',
      mobile: '9898222222',
      email: 'patelstore@gmail.com',
      businessType: 'RETAIL',
      gstNumber: '24AAAAA0000A1Z5',
      address: 'Shop 4, Ankur Complex, Naranpura',
      area: 'Naranpura',
      city: 'Ahmedabad',
      state: 'Gujarat',
      pincode: '380013',
      assignedSalesman: salesmanProfile1._id,
      assignedRoute: routeNaranpura._id,
      creditLimit: 50000,
      outstandingAmount: 0
    });

    const customer2 = await Customer.create({
      shopName: 'Shreeji Super Mart',
      ownerName: 'Ramesh Shah',
      mobile: '9898333333',
      email: 'shreejimart@gmail.com',
      businessType: 'SUPERMARKET',
      address: '12, Sola Road Plaza',
      area: 'Sola Road',
      city: 'Ahmedabad',
      state: 'Gujarat',
      pincode: '380061',
      assignedSalesman: salesmanProfile1._id,
      assignedRoute: routeNaranpura._id,
      creditLimit: 100000,
      outstandingAmount: 0
    });

    routeNaranpura.customerIds.push(customer1._id, customer2._id);
    await routeNaranpura.save();

    console.log('\n=================================================');
    console.log(' SEED DATA GENERATED SUCCESSFULLY');
    console.log('=================================================');
    console.log(' ADMIN Credentials:     admin@ravisales.com / AdminPassword123!');
    console.log(' SALESMAN Credentials:  rahul.salesman@ravisales.com / SalesmanPassword123!');
    console.log(' SHOPKEEPER Credentials: patelstore@gmail.com / ShopkeeperPassword123!');
    console.log('=================================================\n');

    if (shouldDisconnect) {
      await mongoose.disconnect();
      process.exit(0);
    }
  } catch (error) {
    console.error('[Seed Error]', error);
    if (shouldDisconnect) {
      process.exit(1);
    } else {
      throw error;
    }
  }
};

if (require.main === module) {
  seedData(true);
}

module.exports = { seedData };
