const path = require('path');
const fs = require('fs');
const Razorpay = require('razorpay');
const { validateWebhookSignature } = require('razorpay/dist/utils/razorpay-utils');

// Razorpay credentials - Replace with your keys
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_SKhcioPBRin2dY';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'HqntHnqezEOltOoCk9tUDFec';

const razorpay = new Razorpay({
  key_id: RAZORPAY_KEY_ID,
  key_secret: RAZORPAY_KEY_SECRET,
});

const ORDERS_FILE = path.join(__dirname, 'orders.json');

function readData() {
  if (fs.existsSync(ORDERS_FILE)) {
    const data = fs.readFileSync(ORDERS_FILE);
    return JSON.parse(data);
  }
  return [];
}

function writeData(data) {
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(data, null, 2));
}

if (!fs.existsSync(ORDERS_FILE)) {
  writeData([]);
}

async function createOrder(options) {
  const orderOptions = {
    amount: options.amount * 100,
    currency: options.currency,
    receipt: options.receipt,
    notes: options.notes || {},
  };
  return razorpay.orders.create(orderOptions);
}

function verifyPaymentSignature(orderId, paymentId, signature) {
  const body = orderId + '|' + paymentId;
  return validateWebhookSignature(body, signature, RAZORPAY_KEY_SECRET);
}

module.exports = {
  readData,
  writeData,
  createOrder,
  verifyPaymentSignature,
};
