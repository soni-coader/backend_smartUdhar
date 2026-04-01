const path = require("path");

const storeModel = require(path.join(__dirname,"../../../models/admin/auth/admin"));

const jwt = require("jsonwebtoken");
const jwt_secret = process.env.JWT_TOKEN_SECRET;

const moment = require("moment-timezone");
const logger = require("../../../logger");
const sendWhatsappOtp = require("../../../utils/sendWhatsappOTP");


 
// send otp for already exist store (entity)
const adminLoginOTP = async (req, res) => {
  try {
    const { mobile, roles } = req.body;
    if (!mobile || !roles) {
      return res.status(400).json({
        status: "failed",
        message: "All fields are required",
      });
    }

    const store = await storeModel.findOne({ mobile, roles });

    if (!store) {
      return res
        .status(404)
        .json({ status: "failed", message: "Invalid Mobile and roles" });
    }
    // no need to verify if already verified because we are sending otp for login each time and generating tokens
    // if (!store.is_verified) {
    //   return res
    //     .status(401)
    //     .json({ status: "failed", message: "Your account is not verified" });
    // }

    
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // code to send mobile otp
    // sendMobiileVerification(otp,store);
    
    // OTP is valid and within time limit
    
    store.mobile_otp = otp;
    await store.save();
    // send otp to mobile
    const result = await sendWhatsappOtp(mobile, otp);
    if (!result.success) {
      return res.status(400).json({
        status: "failed",
        message: "Failed to send OTP, please try again later",
        error: result.error,
      });
    }
    return res.status(201).json({
        status: "success", 
        message: "OTP Sent to mobile number"        
    });


  } catch (error) { 
    logger.error("Unable to Verify Mobile OTP, please try again later", error);
    return res.status(500).json({
      status: "failed",
      message: "Unable to Verify Mobile OTP, please try again later",
    });
  }
};

// Store Login using mobile otp verification
const adminLoginVerified = async (req, res) => {
  try {
    const { mobile, roles, mobile_otp } = req.body;
    if (!mobile || !roles || !mobile_otp) {
      return res.status(400).json({
        status: "failed",
        message: "All fields are required",
      });
    } 
    

    const store = await storeModel.findOne({ mobile, roles, mobile_otp });
    if (!store) {
      return res
        .status(404)
        .json({ status: "failed", message: "Invalid Data" });
    }
     

    const payload = { _id: store._id };
    const token = jwt.sign(payload, jwt_secret, { expiresIn: "2h" });

    store.mobile_otp = "";
    store.is_verified = true;
    store.lastLogin = new Date().toString();
    await store.save();

    return res.status(200).json({
      status: "success",
      message: "Login successful",
      token,
      store_id: store._id,
    });
  } catch (error) {
    logger.error("Unable to login", error);
    return res
      .status(500)
      .json({ status: "failed", message: "Unable to login" });
  }
};

const adminProfile = async (req, res) => {
  try {
    const store = await storeModel.findById(req.store_id);
    return res.status(200).json({
      status: "success",
      message: "Data fetch successful",
      store,
    });
  } catch (error) {
    logger.error("Unable to get store profile", error);
    return res
      .status(500)
      .json({ status: "failed", message: "Unable to get store profile" });
  }
};

const adminUpdateProfile = async (req, res) => {
  try {
    const { name, mobile, roles } = req.body;

    if (!name && !mobile && !roles && !req.file) {
      return res.status(400).json({
        status: "failed",
        message: "At least one field (name, mobile, roles, image) is required to update",
      });
    }

    const store = await storeModel.findById(req.store_id);
    if (!store) {
      return res.status(404).json({
        status: "failed",
        message: "Store not found",
      });
    }

    if (name) store.name = name;
    if (mobile) store.mobile = mobile;
    if (roles) store.roles = roles;
    if (req.file) {
      // Save relative path
      store.img_url = `${req.file.filename}`;
    }

    await store.save();

    return res.status(200).json({
      status: "success",
      message: "Profile updated successfully",
      store,
    });
  } catch (error) {
    logger.error("Unable to update profile", error);
    return res.status(500).json({ status: "failed", message: "Unable to update profile" });
  }
};


// Store Logout, to logout clear token at client side
const adminLogout = async (req, res) => {
  try {
    return res.status(200).json({
      status: "success",
      message: "Logout successful (client should clear token)",
    });
  } catch (error) {
    logger.error("Unable to logout", error);
    return res
      .status(500)
      .json({ status: "failed", message: "Unable to logout" });
  }
};

module.exports = { 
  adminLoginOTP,
  adminLoginVerified,
  adminProfile,
  adminLogout,
  adminUpdateProfile
};
