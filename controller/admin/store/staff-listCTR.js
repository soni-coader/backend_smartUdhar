// controllers/staffController.js
const logger = require("../../../logger");
const StoreStaff = require("../../../models/store/staff/storeStaffModel");

const getAllStaff = async (req, res) => {
  try {
    // Default to page 1 and limit 10 if not provided
    const { store_id, storeProfile_id } = req.params;


    // Default to page 1 and limit 10 if not provided
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // ✅ Build filter dynamically
    const filter = {};
    if (store_id) filter.store_id = store_id;
    if (storeProfile_id) filter.storeProfile_id = storeProfile_id;

    const total = await StoreStaff.countDocuments(filter);
    const staffList = await StoreStaff.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("store_id", "mobile") // fetch store mobile
      .populate("storeProfile_id", "businessName"); // fetch business name

    const formatted = staffList.map((s) => ({
      id: s._id,
      firstName: s.firstName,
      lastName: s.lastName,
      mobileNumber: s.mobileNumber,
      emailId: s.emailId,
      address: s.address,
      pinNumber: s.pinNumber,
      city: s.city,
      state: s.state,
      roles: s.roles,
      image: s.image,
      status: s.status,
      online: s.online,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      // joined data
      storeMobile: s.store_id?.mobile || null,
      businessName: s.storeProfile_id?.businessName || null,
    }));

    return res.status(200).json({
      success: true,
      total,
      staff: formatted,
    });
  } catch (error) {
    logger.error("Unable to fetch staff list", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching staff",
      error: error.message,
    });
  }
};

module.exports = {
  getAllStaff,
};
