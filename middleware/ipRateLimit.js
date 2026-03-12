const rateLimit = require("express-rate-limit");

const makeIpLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { status: "failed", message },
  });

// OTP send endpoints (register/login-otp)
const otpSendIpLimiter = makeIpLimiter({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10,
  message: "Too many requests, try after 60 minutes",
});

// OTP verify endpoints (verification/login-verify)
const otpVerifyIpLimiter = makeIpLimiter({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 20,
  message: "Too many requests, try after 60 minutes",
});

module.exports = {
  otpSendIpLimiter,
  otpVerifyIpLimiter,
};

