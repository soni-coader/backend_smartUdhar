// controllers/invoiceController.js
const logger = require("../../../logger");
const Invoice = require("../../../models/store/invoice/invoice");

const getAllInvoices = async (req, res) => {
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
    
    const total = await Invoice.countDocuments(filter);
    const invoices = await Invoice.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("customerId", "name phone")          // fetch customer details
      .populate("store_id", "mobile")                // fetch store mobile
      .populate("storeProfile_id", "businessName");  // fetch businessName

    const formatted = invoices.map((inv) => ({
      _id: inv._id,
      invoiceId: inv.invoiceId,
      name: inv.name,
      phone: inv.phone,
      balance: inv.balance,
      creditScore: inv.creditScore,

      products: inv.products.map((p) => ({
        productId: p.productId,
        name: p.name,
        qty: p.qty,
        unit: p.unit,
        price: p.price,
        tax: p.tax,
        total: p.total,
      })),

      paymentMode: inv.paymentMode,
      milestones: inv.milestones,
      paymentMethod: inv.paymentMethod,
      transactionId: inv.transactionId,

      deliveryFee: inv.deliveryFee,
      packingCharges: inv.packingCharges,
      discount: inv.discount,
      other: inv.other,

      note: inv.note,

      subtotal: inv.subtotal,
      tax: inv.tax,
      total: inv.total,
      totalReceived: inv.totalReceived,
      dueBalance: inv.dueBalance,
      paymentStatus: inv.paymentStatus,

      createdAt: inv.createdAt,
      updatedAt: inv.updatedAt,

      // joined data
      customerName: inv.customerId?.name || null,
      customerPhone: inv.customerId?.phone || null,
      storeMobile: inv.store_id?.mobile || null,
      businessName: inv.storeProfile_id?.businessName || null,
    }));

    return res.status(200).json({
      success: true,
      total,
      invoices: formatted,
    });
  } catch (error) {
    logger.error("Unable to fetch invoices list", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching invoices",
      error: error.message,
    });
  }
};



module.exports = { getAllInvoices };
