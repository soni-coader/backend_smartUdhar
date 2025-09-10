// controllers/staffController.js
const StoreStaff = require("../../../models/store/staff/storeStaffModel");

const getAllStaff = async (req, res) => {
  try {
    const staffList = await StoreStaff.find()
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
      count: formatted.length,
      staff: formatted,
    });
  } catch (error) {
    console.error("Error fetching staff:", error);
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
