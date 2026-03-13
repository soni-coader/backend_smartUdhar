// controllers/customerController.js
const logger = require("../../../logger");
const Customer = require("../../../models/store/customer/customer");

const getAllCustomers = async (req, res) => {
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
    const total = await Customer.countDocuments(filter);
    const customers = await Customer.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("store_id", "mobile") // fetch mobile from store
      .populate("storeProfile_id", "businessName"); // fetch business name from storeProfile

    const formatted = customers.map(cust => ({
      customId: cust.customId,
      name: cust.name,
      mobile: cust.mobile,
      email: cust.email,
      address: cust.address,
      pin: cust.pin,
      city: cust.city,
      state: cust.state,
      aadharCardNumber: cust.aadharCardNumber,
      panNumber: cust.panNumber,
      companyName: cust.companyName,
      gstNumber: cust.gstNumber,
      creditScore: cust.creditScore,
      createdAt: cust.createdAt,
      updatedAt: cust.updatedAt,
      
      // joined data
      storeMobile: cust.store_id?.mobile || null,
      businessName: cust.storeProfile_id?.businessName || null,
    }));

    return res.status(200).json({
      success: true,
      total,
      customers: formatted,
    });
  } catch (error) {
    logger.error("Error fetching customers:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching customers",
      error: error.message,
    });
  }
};


module.exports = {
  getAllCustomers,
};