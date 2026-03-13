const path = require("path");
const common = require("../../../helper/common");
const Profile = require(path.join(__dirname, "../../../models/store/profile/profile"));

const moment = require("moment-timezone");
const logger = require("../../../logger");

// Create Profile
const createProfile = async (req, res) => {
  try {
    const {
      businessName,
      gstNumber,
      //new fields
      city,
      district,
      state,
      // end fields

      address,
      pincode,
      mobile,
      email,
      shortBio,
      industry,
      fbURL,
      twitterURL,
      linkedInURL,
      instagramURL,
      websiteURL,
      store_id,
    } = req.body;

    
    const businessLogo = req.files["businessLogo"]
      ? req.files["businessLogo"][0].filename
      : null;
    const signatureImage = req.files["signatureImage"]
      ? req.files["signatureImage"][0].filename
      : null;

    const logoImage = req.files["logoImage"]
      ? req.files["logoImage"][0].filename
      : null;

    if (
      !businessName ||
      !address ||
      !pincode ||
      !mobile ||
      !email ||
      !industry ||
      !store_id
    ) {
      return res
        .status(400)
        .json({ status: "failed", message: "Required fields (Business Name, Address, Pincode, Email, Industry type, store_id)" });
    }

    const newProfile = new Profile({
      businessLogo, // store only filename new field
      businessName,
      gstNumber,
       //new fields
      city,
      district,
      state,
      // end fields
      address,
      pincode,
      mobile,
      email,
      shortBio,
      industry,
      fbURL,
      twitterURL,
      linkedInURL,
      instagramURL,
      websiteURL,
      signatureImage, // store only filename
      logoImage, // store only filename
      store_id,
      created_at: moment().tz("Asia/Kolkata").toDate(),
      updated_at: moment().tz("Asia/Kolkata").toDate(),
    });

    await newProfile.save();

    return res.status(201).json({
      status: "success",
      message: "Profile created successfully",
      data: newProfile,
    });
  } catch (error) {
    logger.error("Unable to create profile", error);
    return res
      .status(500)
      .json({ status: "error", message: "Internal server error" });
  }
};

// Update Profile
const updateProfile = async (req, res) => {
  try {
    const profileId = req.params.id;
    if (!common.isValidObjectId(profileId)) {
      return res.status(400).json({ status: "failed", message: "Invalid ID" });
    }
    const profile = await Profile.findById(profileId);

    if (!profile) {
      return res.status(404).json({
        status: "failed",
        message: "Profile not found",
      });
    }

    // store check
    if(profile.store_id != req.store_id){
      return res.status(404).json({
        status: "failed",
        message: "not authorized user",
      });
    }
    const updateData = req.body;

    if (req.files) {
      if (req.files.signatureImage && req.files.signatureImage.length > 0) {
        updateData.signatureImage = req.files.signatureImage[0].filename;
      }
      if (req.files.logoImage && req.files.logoImage.length > 0) {
        updateData.logoImage = req.files.logoImage[0].filename;
      }
      if (req.files.businessLogo && req.files.businessLogo.length > 0) {
        updateData.businessLogo = req.files.businessLogo[0].filename;
      }
    }

    if (!req.files?.signatureImage?.[0]) {
      delete updateData.signatureImage;
    }
    if (!req.files?.logoImage?.[0]) {
      delete updateData.logoImage;
    }
    if (!req.files?.businessLogo?.[0]) {
      delete updateData.businessLogo;
    }


    updateData.updated_at = moment().tz("Asia/Kolkata").toDate();

    
    const updatedProfile = await Profile.findByIdAndUpdate(
      profileId,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedProfile) {
      return res.status(404).json({
        status: "failed",
        message: "Profile not found",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Profile updated successfully",
      data: updatedProfile,
    });
  } catch (error) {
    logger.error("Unable to update profile", error);
    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

// update total_amount in profile 0 for all user
const resetTodayCollection = async () => {
  try {
    const result = await Profile.updateMany(
      {},
      { $set: { today_collection: 0 } },
      { runValidators: true }
    );

    logger.info(`✅ Reset ${result.modifiedCount} profiles.`);
    return result;
  } catch (err) {
    logger.error("Unable to reset today collection", err);
    throw err;
  }
};

const updateTodayAmount = async (req, res) => {
  try {
    // ✅ Reset 'today_collection' for ALL rows
    const result =  await resetTodayCollection();

    if (result.modifiedCount === 0) {
      return res.status(404).json({
        status: "failed",
        message: "No profiles found or already reset.",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "All profiles reset successfully at midnight.",
      data: result,
    });
  } catch (err) {
    logger.error("Unable to reset today collection", err);
    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};




const findProfileById = async (req, res) => {
  try {
    const profileId = req.params.id;
    if (!common.isValidObjectId(profileId)) {
      return res.status(400).json({ status: "failed", message: "Invalid ID" });
    }
    const profile = await Profile.findById(profileId);

    if (!profile) {
      return res.status(404).json({
        status: "failed",
        message: "Profile not found",
      });
    }

    // store check
    if(profile.store_id != req.store_id){
      return res.status(404).json({
        status: "failed",
        message: "authorized user",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Profile retrieved successfully",
      data: profile,
    });
  } catch (error) {
    logger.error("Unable to find profile", error);
    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

// Find All Profiles
const findAllProfiles = async (req, res) => {
  try {
    const { store_id } = req.params;
    if (!common.isValidObjectId(store_id)) {
      return res.status(400).json({ status: "failed", message: "Invalid store ID" });
    }
    // store check
    if(store_id != req.store_id){
      return res.status(404).json({
        status: "failed",
        message: "authorized user",
      });
    }  
    const { page = 1, limit = 10, startDate, endDate } = req.query;

    const pageInt = parseInt(page);
    const limitInt = parseInt(limit);
    const skip = (pageInt - 1) * limitInt;

    // Build filter
    const filter = { store_id };

    // Optional created_at date range filter
    if (startDate || endDate) {
      filter.created_at = {};
      if (startDate) {
        filter.created_at.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // include entire end date
        filter.created_at.$lte = end;
      }
    }

    // Fetch profiles + total count
    const [profiles, totalCount] = await Promise.all([
      Profile.find(filter)
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limitInt),
      Profile.countDocuments(filter),
    ]);

    return res.status(200).json({
      status: "success",
      message: "All profiles retrieved successfully",
      total: totalCount,
      page: pageInt,
      totalPages: Math.ceil(totalCount / limitInt),
      data: profiles, // keep response array name as "data"
    });
  } catch (error) {
    logger.error("Unable to fetch profiles", error);
    return res.status(500).json({
      status: "error",
      message: "Internal server error",
      error: error.message,
    });
  }
};



const deleteProfileById = async (req, res) => {
  try {
    const profileId = req.params.id;
    if (!common.isValidObjectId(profileId)) {
      return res.status(400).json({ status: "failed", message: "Invalid ID" });
    }
    const profile = await Profile.findById(profileId);

    if (!profile) {
      return res.status(404).json({
        status: "failed",
        message: "Profile not found",
      });
    }

    // store check
    if(profile.store_id != req.store_id){
      return res.status(404).json({
        status: "failed",
        message: "authorized user",
      });
    }

    const deletedProfile = await Profile.findByIdAndDelete(profileId);

    if (!deletedProfile) {
      return res.status(404).json({
        status: "failed",
        message: "Profile not found",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Profile deleted successfully",
      data: deletedProfile,
    });
  } catch (error) {
    logger.error("Unable to delete profile", error);
    return res.status(500).json({
      status: "error",
      message: "Internal server error",
    });
  }
};

module.exports = {
  createProfile,
  updateProfile,
  updateTodayAmount,
  resetTodayCollection,
  findProfileById,
  findAllProfiles,
  deleteProfileById,
};
