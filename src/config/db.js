const mongoose = require('mongoose');
const env = require('./env');

let mongod = null;

const checkAndSeedDB = async () => {
  try {
    const User = require('../models/User');
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('[Database] Empty DB detected. Auto-seeding initial dataset...');
      const { seedData } = require('../seed/seed');
      await seedData(false);
    }
  } catch (err) {
    console.warn('[Database Auto-Seed Warning]', err.message);
  }
};

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      autoIndex: true,
      serverSelectionTimeoutMS: 4000
    });
    console.log(`[MongoDB] Connected to host: ${conn.connection.host}`);
    await checkAndSeedDB();
    return conn;
  } catch (error) {
    console.warn(`[MongoDB Primary Host Error]: ${error.message}`);
    console.log('[MongoDB] Starting fallback In-Memory Mongo Database...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongod = await MongoMemoryServer.create();
      const uri = mongod.getUri();
      const conn = await mongoose.connect(uri, { autoIndex: true });
      console.log(`[MongoDB Memory Server] Connected: ${uri}`);
      await checkAndSeedDB();
      return conn;
    } catch (memErr) {
      console.error(`[MongoDB Connection Fatal] ${memErr.message}`);
      process.exit(1);
    }
  }
};

const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
    console.log('[MongoDB] Disconnected successfully');
  } catch (error) {
    console.error(`[MongoDB Disconnect Error] ${error.message}`);
  }
};

module.exports = { connectDB, disconnectDB };
