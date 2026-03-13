const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const jwt_secret = process.env.JWT_TOKEN_SECRET;
const Store = require("../models/store/auth/store");
const logger = require("../logger");

/** Validate MongoDB ObjectId; use before findById/findByIdAndUpdate etc. */
exports.isValidObjectId = (id) =>
  id != null && String(id).length > 0 && mongoose.Types.ObjectId.isValid(id);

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
   
    // if (store.deviceFingerprint && store.deviceFingerprint !== fingerprint) {
    //   console.warn(`⚠️ Device fingerprint mismatch for user ${store._id} ${store.deviceFingerprint} ${fingerprint}`);
    //   return res.status(401).send("unauthorized - device not recognized");
    // }
 
    const xdevicemid = req.headers["x-device-mid"];
    if (!xdevicemid) {
      return res.status(401).send("unauthorized - missing device mid");
    }

    if(decoded._id !== xdevicemid){
      return res.status(401).send("unauthorized - device mid not recognized");
    }
    // 6️⃣ Attach store_id to req for later use
    req.store_id = decoded._id;
    req.xdevicemid = xdevicemid;

    next();
  } catch (err) {
    logger.error("Unable to verify token", err.message);

    if (err.name === "TokenExpiredError") {
      return res.status(401).send("token expired");
    }

    return res.status(401).send("unauthorized - invalid token");
  }
};


