var express = require("express");
var router = express.Router();
const asyncHandler = require("../../middleware/async");

const {
  createOrder,
  verifyPayment,
} = require("../../controller/razorpay/razorpayController");

router.get("/", function (req, res) {
  res.json({ message: "Razorpay payment API" });
});

router.post("/create-order", asyncHandler(createOrder));

router.post("/verify-payment", asyncHandler(verifyPayment));

module.exports = router;
