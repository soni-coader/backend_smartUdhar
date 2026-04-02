const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const jwt_secret = process.env.JWT_TOKEN_SECRET;
const Store = require("../models/store/auth/store");
const StoreProfile = require("../models/store/profile/profile");
const logger = require("../logger");

/** Validate MongoDB ObjectId; use before findById/findByIdAndUpdate etc. */
exports.isValidObjectId = (id) =>
  id != null && String(id).length > 0 && mongoose.Types.ObjectId.isValid(id);

/** Vendor / store app JWT + device binding. Admin panel uses middleware/admin/adminAuthMiddleware. */
exports.tokenmiddleware = async (req, res, next) => {
  try {
    if (!req.headers.authorization) {
      return res.status(401).send("unauthorized - missing token");
    }

    let token = req.headers.authorization;

    if (token.startsWith("Bearer ")) {
      token = token.split(" ")[1];
    }

    const decoded = jwt.verify(token, jwt_secret);

    if (!decoded || !decoded._id) {
      return res.status(401).send("unauthorized - invalid token");
    }

    const store = await Store.findById(decoded._id);
    if (!store) {
      return res.status(401).send("unauthorized - user not found");
    }
    let storeProfile_id = null;
    if(store.storeProfile_id) {
      storeProfile_id = store.storeProfile_id;
    }else{
      storeProfile_id = await StoreProfile.find({store_id: store._id});      
      if(storeProfile_id.length === 1){
        storeProfile_id = storeProfile_id[0]._id;
      }else if(storeProfile_id.length > 1){
        return res.status(401).send("unauthorized - activate profile first");
      }else{
        return res.status(400).send("unauthorized - no store profile found");
      }
    }

    // const fingerprint = req.headers["x-device-fingerprint"];
    // if (!fingerprint) {
    //   return res.status(401).send("unauthorized - missing device fingerprint");
    // }

    // const xdevicemid = req.headers["x-device-mid"];
    // if (!xdevicemid) {
    //   return res.status(401).send("unauthorized - missing device mid");
    // }

    // if (String(decoded._id) !== String(xdevicemid)) {
    //   return res.status(401).send("unauthorized - device mid not recognized");
    // }

    req.store_id = decoded._id;
    req.storeProfile_id = storeProfile_id;
    next();
  } catch (err) {
    logger.error("Unable to verify token", err.message);

    if (err.name === "TokenExpiredError") {
      return res.status(401).send("token expired");
    }

    return res.status(401).send("unauthorized - invalid token");
  }
};
