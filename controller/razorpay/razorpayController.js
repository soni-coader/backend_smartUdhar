const logger = require('../../logger');
const razorpayService = require('./razorpay');

/**
 * POST /create-order - Create Razorpay order and save to orders.json
 */
async function createOrder(req, res) {
  try {
    const { amount, currency, receipt, notes } = req.body;

    const options = {
      amount,
      currency,
      receipt,
      notes,
    };

    const order = await razorpayService.createOrder(options);

    const orders = razorpayService.readData();
    orders.push({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      status: 'created',
    });
    razorpayService.writeData(orders);

    res.json(order);
  } catch (error) {
    logger.error("Unable to create order", error);
    res.status(500).send('Error creating order');
  }
}

/**
 * POST /verify-payment - Verify payment signature and update order status
 */
function verifyPayment(req, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  try {
    const isValidSignature = razorpayService.verifyPaymentSignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (isValidSignature) {
      const orders = razorpayService.readData();
      const order = orders.find((o) => o.order_id === razorpay_order_id);
      if (order) {
        order.status = 'paid';
        order.payment_id = razorpay_payment_id;
        razorpayService.writeData(orders);
      }
      res.status(200).json({ status: 'ok' });
      logger.info('Payment verification successful');
    } else {
      res.status(400).json({ status: 'verification_failed' });
      logger.error('Payment verification failed');
    }
  } catch (error) {
    logger.error("Unable to verify payment", error);
    res.status(500).json({ status: 'error', message: 'Error verifying payment' });
  }
}

module.exports = {
  createOrder,
  verifyPayment,
};
