const jwt = require("jsonwebtoken");
const jwt_secret = process.env.JWT_TOKEN_SECRET;
const Store = require("../models/store/auth/store");

exports.tokenmiddleware = async (req, res, next) => {
  try {
    // 1️⃣ Check for token
    if (!req.headers.authorization) {
      return res.status(401).send("unauthorized - missing token");
    }

    let token = req.headers.authorization;

    // 2️⃣ Clean token (remove "Bearer " if present)
    if (token.startsWith("Bearer ")) {
      token = token.split(" ")[1];
    }

    // 3️⃣ Decode & verify token
    const decoded = jwt.verify(token, jwt_secret);
    if (!decoded || !decoded._id) {
      return res.status(401).send("unauthorized - invalid token");
    }

    // 4️⃣ Fetch store from DB
    const store = await Store.findById(decoded._id);
    if (!store) {
      return res.status(401).send("unauthorized - user not found");
    }

    // 5️⃣ Verify fingerprint (from frontend header)
    const fingerprint = req.headers["x-device-fingerprint"]; // sent by frontend
    if (!fingerprint) {
      return res.status(401).send("unauthorized - missing device fingerprint");
    }

    // If store already has fingerprint, verify it
    if (store.deviceFingerprint && store.deviceFingerprint !== fingerprint) {
      console.warn(`⚠️ Device fingerprint mismatch for user ${store._id} ${store.deviceFingerprint} ${fingerprint}`);
      return res.status(401).send("unauthorized - device not recognized");
    }

    // Optionally store fingerprint if not yet set (first login/device)
    // if (!store.deviceFingerprint) {
    //   store.deviceFingerprint = fingerprint;
    //   await store.save();
    // }

    // 6️⃣ Attach store_id to req for later use
    req.store_id = decoded._id;

    next();
  } catch (err) {
    console.error("JWT Verification Error:", err.message);

    if (err.name === "TokenExpiredError") {
      return res.status(401).send("token expired");
    }

    return res.status(401).send("unauthorized - invalid token");
  }
};

// 🔹 If you ever need to check token manually elsewhere
exports.checktoken = (token) => {
  try {
    if (token.startsWith("Bearer ")) {
      token = token.split(" ")[1];
    }
    const decoded = jwt.verify(token, jwt_secret);
    return decoded._id;
  } catch (err) {
    console.error("JWT Verification Error:", err.message);
    return null;
  }
};
