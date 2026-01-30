/**
 * Jest + Supertest tests for POST /store-invoice/create
 * Uses LOCAL MongoDB (from .env MONGODB_URL)
 * Test data is cleaned up after tests complete
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const request = require('supertest');

// Mock auth middleware before app is loaded
global.testStoreId = null;
jest.mock('../helper/common', () => {
  const mongoose = require('mongoose');
  return {
    tokenmiddleware: (req, res, next) => {
      req.store_id = global.testStoreId || new mongoose.Types.ObjectId();
      next();
    },
  };
});

let app;
let Store, Profile, Customer, Product, Invoice, InvoiceCounter;
let ProductHistory, LowStockAlert, InvoiceFrequency, UdharMonthly, MilestoneBucketB;
let testStoreId, testProfileId, testCustomerId, testProductId;

const seedTestData = async () => {
  // Load models
  Store = require('../models/store/auth/store');
  Profile = require('../models/store/profile/profile');
  Customer = require('../models/store/customer/customer');
  Product = require('../models/store/product/product');
  Invoice = require('../models/store/invoice/invoice');
  InvoiceCounter = require('../models/store/invoice/invoicecnt');
  ProductHistory = require('../models/store/product/ProductHistory');
  LowStockAlert = require('../models/store/product/lowStockAlert');
  InvoiceFrequency = require('../models/store/invoice/frequency');
  UdharMonthly = require('../models/store/invoice/udharMonthly');
  MilestoneBucketB = require('../models/store/invoice/milestoneB');

  const store = await Store.create({
    mobile: '9999999999',
    is_verified: true,
    storeProfile_id: null,
  });
  testStoreId = store._id;
  global.testStoreId = store._id;

  const profile = await Profile.create({
    businessName: 'Test Store',
    store_id: store._id,
    industry: 'Retail',
    pincode: '110001',
    mobile: '9999999999',
    email: 'store@test.com',
    today_collection: 0,
    total_collection: 0,
  });
  testProfileId = profile._id;

  await Store.findByIdAndUpdate(store._id, { storeProfile_id: profile._id });

  const customer = await Customer.create({
    name: 'Test Customer',
    mobile: '8888888888',
    store_id: store._id,
    storeProfile_id: profile._id,
  });
  testCustomerId = customer._id;

  const product = await Product.create({
    name: 'Test Product',
    quantity: 100,
    min_quantity: 5,
    unit: 'kg',
    sales_price: 50,
    purchase_price: 30,
    category: 'General',
    price_type: 'fixed',
    product_type: 'taxable',
    store_id: store._id,
    storeProfile_id: profile._id,
  });
  testProductId = product._id;

  return { store, profile, customer, product };
};

const cleanupTestData = async () => {
  // Delete all test-related data by store_id
  if (testStoreId) {
    await Invoice.deleteMany({ store_id: testStoreId });
    await InvoiceCounter.deleteMany({ storeProfile_id: testProfileId });
    await ProductHistory.deleteMany({ store_id: testStoreId });
    await LowStockAlert.deleteMany({ store_id: testStoreId });
    await InvoiceFrequency.deleteMany({ store_id: testStoreId });
    await UdharMonthly.deleteMany({ store_id: testStoreId });
    await MilestoneBucketB.deleteMany({ store_id: testStoreId });
    await Product.deleteMany({ store_id: testStoreId });
    await Customer.deleteMany({ store_id: testStoreId });
    await Profile.deleteMany({ store_id: testStoreId });
    await Store.findByIdAndDelete(testStoreId);
  }
};

const authHeaders = () => ({
  Authorization: 'Bearer test-token',
  'x-device-fingerprint': 'test-fingerprint',
  'x-device-mid': String(global.testStoreId),
});

describe('POST /store-invoice/create', () => {
  let seed;

  beforeAll(async () => {
    process.env.JWT_TOKEN_SECRET = process.env.JWT_TOKEN_SECRET || 'test-secret';
    
    // Load app (connects to local MongoDB via MONGODB_URL from .env)
    app = require('../index');
    
    // Wait for DB connection
    await new Promise((resolve) => {
      if (mongoose.connection.readyState === 1) resolve();
      else mongoose.connection.once('connected', resolve);
    });
    
    seed = await seedTestData();
  }, 30000);

  afterAll(async () => {
    await cleanupTestData();
    await mongoose.disconnect();
  });

  describe('Success cases', () => {
    test('TC: Cash invoice - valid payload creates invoice (201)', async () => {
      const payload = {
        customerId: seed.customer._id,
        store_id: seed.store._id,
        storeProfile_id: seed.profile._id,
        name: seed.customer.name,
        phone: seed.customer.mobile,
        balance: 0,
        creditScore: 100,
        paymentMode: 'cash',
        paymentMethod: 'Cash',
        deliveryFee: 0,
        packingCharges: 0,
        discount: 0,
        other: 0,
        subtotal: 100,
        tax: 0,
        total: 100,
        totalReceived: 100,
        dueBalance: 0,
        paymentStatus: 'Paid',
        products: [
          {
            productId: seed.product._id,
            name: seed.product.name,
            qty: 2,
            unit: 'kg',
            price: 50,
            tax: 0,
            total: 100,
          },
        ],
        productType: 'non-taxable',
      };

      const res = await request(app)
        .post('/store-invoice/create')
        .set(authHeaders())
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.message).toMatch(/created successfully/i);
      expect(res.body.data).toBeDefined();
      expect(res.body.data.paymentMode).toBe('cash');
      expect(res.body.data.paymentStatus).toBe('Paid');
      expect(res.body.data.total).toBe(100);
    });

    test('TC: Debt invoice with milestones - valid payload creates invoice (201)', async () => {
      const payload = {
        customerId: seed.customer._id,
        store_id: seed.store._id,
        storeProfile_id: seed.profile._id,
        name: seed.customer.name,
        phone: seed.customer.mobile,
        balance: 0,
        creditScore: 100,
        paymentMode: 'debt',
        subtotal: 300,
        tax: 0,
        total: 300,
        totalReceived: 100,
        dueBalance: 200,
        paymentStatus: 'Partial',
        products: [
          {
            productId: seed.product._id,
            name: seed.product.name,
            qty: 2,
            unit: 'kg',
            price: 100,
            tax: 0,
            total: 200,
          },
        ],
        productType: 'non-taxable',
        milestones: [
          { milestoneName: 'M1', amount: 100, dueDate: '2030-02-15', status: 'Pending' },
          { milestoneName: 'M2', amount: 100, dueDate: '2030-02-25', status: 'Pending' },
        ],
      };

      const res = await request(app)
        .post('/store-invoice/create')
        .set(authHeaders())
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.data.paymentMode).toBe('debt');
      expect(res.body.data.milestones).toHaveLength(2);
    });
  });

  describe('Validation / error cases', () => {
    test('TC-101: Invalid customerId returns 400 - Customer does not exist', async () => {
      const fakeCustomerId = new mongoose.Types.ObjectId();
      const payload = {
        customerId: fakeCustomerId,
        store_id: seed.store._id,
        storeProfile_id: seed.profile._id,
        name: 'Fake',
        phone: '0000000000',
        paymentMode: 'cash',
        total: 50,
        totalReceived: 50,
        dueBalance: 0,
        paymentStatus: 'Paid',
        products: [
          { productId: seed.product._id, name: 'P', qty: 1, unit: 'kg', price: 50, tax: 0, total: 50 },
        ],
        subtotal: 50,
        tax: 0,
      };

      const res = await request(app)
        .post('/store-invoice/create')
        .set(authHeaders())
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');
      expect(res.body.message).toMatch(/customer does not exist/i);
    });

    test('TC: Invalid productId returns 400 - Product does not exist', async () => {
      const fakeProductId = new mongoose.Types.ObjectId();
      const payload = {
        customerId: seed.customer._id,
        store_id: seed.store._id,
        storeProfile_id: seed.profile._id,
        name: seed.customer.name,
        phone: seed.customer.mobile,
        paymentMode: 'cash',
        total: 50,
        totalReceived: 50,
        dueBalance: 0,
        paymentStatus: 'Paid',
        products: [
          { productId: fakeProductId, name: 'Fake', qty: 1, unit: 'kg', price: 50, tax: 0, total: 50 },
        ],
        subtotal: 50,
        tax: 0,
      };

      const res = await request(app)
        .post('/store-invoice/create')
        .set(authHeaders())
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');
      expect(res.body.message).toMatch(/does not exist/i);
    });

    test('TC-103: Insufficient stock returns 400 - Insufficient stock', async () => {
      const payload = {
        customerId: seed.customer._id,
        store_id: seed.store._id,
        storeProfile_id: seed.profile._id,
        name: seed.customer.name,
        phone: seed.customer.mobile,
        paymentMode: 'cash',
        total: 99999,
        totalReceived: 99999,
        dueBalance: 0,
        paymentStatus: 'Paid',
        products: [
          {
            productId: seed.product._id,
            name: seed.product.name,
            qty: 9999,
            unit: 'kg',
            price: 10,
            tax: 0,
            total: 99990,
          },
        ],
        subtotal: 99990,
        tax: 0,
      };

      const res = await request(app)
        .post('/store-invoice/create')
        .set(authHeaders())
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');
      expect(res.body.message).toMatch(/Insufficient stock/i);
    });

    test('TC: Cash + milestones returns 400 - Milestones are not allowed for cash', async () => {
      const payload = {
        customerId: seed.customer._id,
        store_id: seed.store._id,
        storeProfile_id: seed.profile._id,
        name: seed.customer.name,
        phone: seed.customer.mobile,
        paymentMode: 'cash',
        total: 100,
        totalReceived: 100,
        dueBalance: 0,
        paymentStatus: 'Paid',
        products: [
          { productId: seed.product._id, name: 'P', qty: 1, unit: 'kg', price: 100, tax: 0, total: 100 },
        ],
        subtotal: 100,
        tax: 0,
        milestones: [{ milestoneName: 'M1', amount: 100, dueDate: '2030-02-15', status: 'Pending' }],
      };

      const res = await request(app)
        .post('/store-invoice/create')
        .set(authHeaders())
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');
      expect(res.body.message).toMatch(/Milestones are not allowed for cash/i);
    });

    test('TC: Debt without milestones returns 400 - Milestones are required for debt', async () => {
      const payload = {
        customerId: seed.customer._id,
        store_id: seed.store._id,
        storeProfile_id: seed.profile._id,
        name: seed.customer.name,
        phone: seed.customer.mobile,
        paymentMode: 'debt',
        total: 200,
        totalReceived: 0,
        dueBalance: 200,
        paymentStatus: 'Unpaid',
        products: [
          { productId: seed.product._id, name: 'P', qty: 2, unit: 'kg', price: 100, tax: 0, total: 200 },
        ],
        subtotal: 200,
        tax: 0,
        milestones: [],
      };

      const res = await request(app)
        .post('/store-invoice/create')
        .set(authHeaders())
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.status).toBe('error');
      expect(res.body.message).toMatch(/Milestones are required for debt/i);
    });
  });
});
