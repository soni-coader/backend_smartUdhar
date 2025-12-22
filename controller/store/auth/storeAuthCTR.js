const path = require("path");

const storeModel = require(path.join(__dirname, "../../../models/store/auth/store"));

const jwt = require("jsonwebtoken");
const jwt_secret = process.env.JWT_TOKEN_SECRET;
const REFRESH_JWT_TOKEN_SECRET = process.env.REFRESH_JWT_TOKEN_SECRET;

const moment = require("moment-timezone");
const { log } = require("console");
const sendWhatsappOTP = require("../../../utils/sendWhatsappOTP");
// helper function to generate tokens
const generateTokens = (store) => {

  const accessToken = jwt.sign(
    {
      _id: store._id,
      storeProfile_id: store.storeProfile_id ?? "",
    },
    jwt_secret,
    { expiresIn: "2h" }  // short-lived
  );

  const refreshToken = jwt.sign(
    {
      _id: store._id,
      storeProfile_id: store.storeProfile_id,
    },
    REFRESH_JWT_TOKEN_SECRET,
    { expiresIn: "8d" } // long-lived
  );

  return { accessToken, refreshToken };
};


// Store Registration
const storeRegistration = async (req, res) => {
  try {
    const { mobile, roles } = req.body;

    if (!mobile || !roles) {
      return res
        .status(400)
        .json({ status: "failed", message: "All fields are required" });
    }

    const mobileStore = await storeModel.findOne({ mobile });
    if (mobileStore) {
      return res
        .status(400)
        .json({ status: "failed", message: "Mobile already exists" });
    }
    const mobile_otp = Math.floor(100000 + Math.random() * 900000).toString();

    const newStore = await new storeModel({
      mobile,
      mobile_otp,
      roles,
    }).save();

    const result = await sendWhatsappOTP(mobile, mobile_otp);
    if (!result.success) {
      return res.status(400).json({
        status: "failed",
        message: "Failed to send OTP, please try again later",
        error: result.error,
      });
    }

    return res.status(201).json({
      status: "success",
      message: "Store Registration Successful",
      mobile_otp: mobile_otp,
      store: { id: newStore._id, email: newStore.email },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: "failed",
      message: "Unable to Register, please try again later",
      error: error.message,
    });
  }
};

// Store Verification By mobile OTP
const storeVerificationByMobileOTP = async (req, res) => {
  try {
    const { mobile, mobile_otp } = req.body;

    if (!mobile || !mobile_otp) {
      return res.status(400).json({
        status: "failed",
        message: "All fields are required",
      });
    }

    const mobileStore = await storeModel.findOne({ mobile });

    if (!mobileStore) {
      return res.status(404).json({
        status: "failed",
        message: "Mobile number not registered",
      });
    }

    if (mobileStore.is_verified) {
      return res.status(400).json({
        status: "failed",
        message: "Account is already verified",
      });
    }

    // Check if OTP is expired (older than 2 minutes)
    const updated_at = moment(mobileStore.updated_at).tz("Asia/Kolkata");
    const now = moment().tz("Asia/Kolkata");
    const diffInMinutes = now.diff(updated_at, "minutes");

    if (diffInMinutes > 2) {
      return res.status(400).json({
        status: "failed",
        message: "OTP expired. Please click on resend OTP",
      });
    }


    // Below logic check otp is equal or not
    if (mobileStore.mobile_otp !== mobile_otp) {
      return res.status(400).json({
        status: "failed",
        message: "Invalid OTP",
      });
    }

    const { accessToken, refreshToken } = generateTokens(mobileStore);
    // 5️⃣ Verify fingerprint (from frontend header)
    const fingerprint = req.headers["x-device-fingerprint"]; // sent by frontend
    if (!fingerprint) {
      return res.status(401).send("unauthorized - missing device fingerprint");
    }
    // OTP is valid and within time limit
    mobileStore.is_verified = true;
    mobileStore.mobile_otp = "";
    // store refresh and fingerpirnt token in DB
    mobileStore.refreshToken = refreshToken;
    mobileStore.deviceFingerprint = fingerprint;
    await mobileStore.save();

    return res.status(200).json({
      status: "success",
      message: "Mobile number verified successfully",
      token: accessToken,
      refreshToken,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: "failed",
      message: "Unable to Verify Mobile OTP, please try again later",
    });
  }
};

// send otp for already exist store (entity)
const storeLoginOTP = async (req, res) => {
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

    const result = await sendWhatsappOTP(mobile, otp);
    if (!result.success) {
      return res.status(400).json({
        status: "failed",
        message: "Failed to send OTP, please try again later",
        error: result.error,
      });
    }

    return res.status(201).json({
      status: "success",
      mobile_otp: otp,
      message: "OTP Sent to whatsapp number"
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status: "failed",
      message: "Unable to Send Mobile OTP, please try again later",
    });
  }
};

// Store Login using mobile otp verification
const storeLoginVerified = async (req, res) => {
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

    // Check if OTP is expired (older than 2 minutes)
    const updated_at = moment(store.updated_at).tz("Asia/Kolkata");
    const now = moment().tz("Asia/Kolkata");
    const diffInMinutes = now.diff(updated_at, "minutes");

    if (diffInMinutes > 2) {
      return res.status(400).json({
        status: "failed",
        message: "OTP expired. Please click on resend OTP",
      });
    }




    const { accessToken, refreshToken } = generateTokens(store);

    // verify fingerprint (from frontend header)
    const fingerprint = req.headers["x-device-fingerprint"];
    if (!fingerprint) {
      return res.status(401).send("unauthorized - missing device fingerprint");
    }
    store.mobile_otp = "";
    store.lastLogin = new Date().toString();
    // store refresh and fingerpirnt token in DB
    store.refreshToken = refreshToken;
    store.deviceFingerprint = fingerprint;
    await store.save();

    return res.status(200).json({
      status: "success",
      message: "Login successful",
      token: accessToken,
      refreshToken,
      store_id: store._id,
      storeProfile_id: store.storeProfile_id,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ status: "failed", message: "Unable to login" });
  }
};


const refreshAccessToken = async (req, res) => {
  try {
    const { refreshToken } = req.params;
    if (!refreshToken) {
      return res.status(401).json({ message: "Refresh token missing" });
    }

    const decoded = jwt.verify(refreshToken, REFRESH_JWT_TOKEN_SECRET);
    // 👇 Convert timestamps to readable date/time
    // const issuedAt = new Date(decoded.iat * 1000);
    // const expiresAt = new Date(decoded.exp * 1000);

    // console.log("📅 Issued At:", issuedAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));
    // console.log("⏰ Expires At:", expiresAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }));
    // console.log("🆔 Store ID from Token:", decoded._id);
    const store = await storeModel.find({ _id: decoded._id, refreshToken: refreshToken });
    // console.log(store);
    // console.log("client Refresh Token coming : ",refreshToken);
    if (!store) {
      return res.status(403).json({ message: "Invalid refresh token" });
    }

    if (store.refreshToken !== refreshToken) {
      return res.status(403).json({ message: "Refresh token mismatch" });
    }

    // generate new tokens
    const { accessToken } = generateTokens(store);

    // update DB with new refresh token
    // console.log("accessToken : ",accessToken);
    // console.log("newRefreshToken : ",newRefreshToken);
    // store.accessToken = accessToken;
    // store.refreshToken = newRefreshToken;
    //verfiy fingerprint (from frontend header)
    const fingerprint = req.headers["x-device-fingerprint"];
    if (!fingerprint) {
      return res.status(401).send("unauthorized - missing device fingerprint");
    }
    store.deviceFingerprint = fingerprint;
    await store.save();

    return res.json({ accessToken, refreshToken });
  } catch (err) {
    console.error(err);
    return res.status(403).json({ message: "Invalid or expired refresh token" });
  }
};




const storeProfile = async (req, res) => {
  try {
    const store = await storeModel.findById({ id: req.store_id });
    return res.status(200).json({
      status: "success",
      message: "Data fetch successful",
      store,
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ status: "failed", message: "Unable to get store profile" });
  }
};

const storeProfileByNumber = async (req, res) => {
  try {
    const store = await storeModel.find({ mobile: req.body.mobile });

    return res.status(200).json({
      status: "success",
      message: "Data fetch successful",
      store,
    });

  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ status: "failed", message: "Unable to get store profile1 " });
  }
};

// Store Logout, to logout clear token at client side
const storeLogout = async (req, res) => {
  try {
    // or get from req.store_id
    const store = await storeModel.findById({ _id: req.store_id });
    if (!store) return res.status(404).json({ message: "User not found" });

    store.refreshToken = null; // remove stored refresh token
    await store.save();

    res.json({ message: "Logged out successfully" });
  } catch (err) {
    res.status(500).json({ message: "Logout failed" });
  }
};


const updateStore = async (req, res) => {
  try {
    const { id } = req.params; // store id from URL
    const updateData = req.body; // updated fields



    // Perform update
    const updatedStore = await storeModel.findByIdAndUpdate(id, updateData, {
      new: true, // return updated document
      runValidators: true, // validate data before saving
    });



    // If store not found
    if (!updatedStore) {
      return res.status(404).json({
        success: false,
        message: "Store not found",
      });
    }

    // Success response
    res.status(200).json({
      success: true,
      message: "Store updated successfully",
      // data: updatedStore,
    });

  } catch (error) {
    console.error("Error updating store:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};


module.exports = {
  storeRegistration,
  storeVerificationByMobileOTP,
  storeLoginOTP,
  storeLoginVerified,
  refreshAccessToken,

  storeProfile,
  storeProfileByNumber,
  storeLogout,

  updateStore,
};
