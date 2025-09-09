// controllers/customerController.js
const Customer = require("../../../models/store/customer/customer");

const getAllCustomers = async (req, res) => {
  try {
    const customers = await Customer.find()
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
      count: formatted.length,
      customers: formatted,
    });
  } catch (error) {
    console.error("Error fetching customers:", error);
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