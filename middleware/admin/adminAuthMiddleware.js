/**
 * Admin panel JWT auth only — verifies token against Admin collection.
 * Does not use Store model or device fingerprint (vendor app uses helper/common.tokenmiddleware).
 */
const jwt = require("jsonwebtoken");
const jwt_secret = process.env.JWT_TOKEN_SECRET;
const Admin = require("../../models/admin/auth/admin");
const logger = require("../../logger");

async function adminAuthMiddleware(req, res, next) {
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

    const adminUser = await Admin.findById(decoded._id);
    if (!adminUser) {
      return res.status(401).send("unauthorized - admin not found");
    }

    req.admin_id = decoded._id;
    req.store_id = decoded._id;
    next();
  } catch (err) {
    logger.error("Unable to verify admin token", err.message);
    if (err.name === "TokenExpiredError") {
      return res.status(401).send("token expired");
    }
    return res.status(401).send("unauthorized - invalid token");
  }
}

module.exports = adminAuthMiddleware;
