const mongoose = require("mongoose");
const path = require("path");
const Customer = require(path.join(__dirname, "../../../models/store/customer/customer"));
const Invoice = require(path.join(
  __dirname,
  "../../../models/store/invoice/invoice"
));
const XLSX = require("xlsx");
const moment = require("moment-timezone");
const { getAnchoredFrame, syncVendorScoreUdharMonthly } = require("../creditScore/smarScoreCTR");
const { getActiveSubscription } = require("../subscription/subscriptionCTR");
const logger = require("../../../logger");

const FREE_PLAN_CUSTOMER_LIMIT = 100;

const createCustomer = async (req, res) => {
  const imagePath = req.file ? `${req.file.filename}` : "";

  try {
    const {
      name,
      mobile,
      email,
      address,
      pin,
      minidetails,
      tehsil,
      city,
      district,
      state,
      aadharCardNumber,
      panNumber,
      companyName,
      gstNumber, 
    } = req.body;

    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    // Define required fields
    const requiredFields = {
      name,
      mobile, 
      store_id,
      storeProfile_id,
    };

    // Find missing fields
    const missingFields = Object.entries(requiredFields)
      .filter(([key, value]) => !value || value === "")
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(", ")}`,
      });
    }

    // Free plan: max 100 customers. If no active subscription, enforce limit.
    // const activeSub = await getActiveSubscription(store_id);
    // if (!activeSub) {
    //   const customerCount = await Customer.countDocuments({ store_id });
    //   if (customerCount >= FREE_PLAN_CUSTOMER_LIMIT) {
    //     return res.status(403).json({
    //       success: false,
    //       message: `Free plan limit (${FREE_PLAN_CUSTOMER_LIMIT} customers) reached. Upgrade to add more.`,
    //     });
    //   }
    // }

    const customer = new Customer({
      name,
      mobile,
      email,
      address,
      minidetails,
      tehsil,
      pin,
      city,
      district,
      state,
      aadharCardNumber,
      panNumber,
      companyName,
      gstNumber,
      image: imagePath,
      store_id,
      storeProfile_id,
    });

    await customer.save();

    return res.status(201).json({
      success: true,
      message: "Customer created successfully",
      customer,
    });
  } catch (error) {
    logger.error("Unable to create customer", error);
    console.log(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};


const updateCustomer = async (req, res) => {
  try {
    const { id } = req.body;
    const _id = id;

    if (!_id || !mongoose.Types.ObjectId.isValid(_id)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid _id is required" });
    }

    // Fetch existing vendorScore
    const existingCustomer = await Customer.findById(_id).select("vendorScore store_id storeProfile_id");
    if (!existingCustomer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    }

    const { _id: __, customId: ___,store_id,storeProfile_id, ...updateFields } = req.body;
 

    const updatedCustomer = await Customer.findOneAndUpdate(
      { _id: _id, store_id: req.store_id, storeProfile_id: req.storeProfile_id },
      updateFields,
      { new: true, runValidators: true }
    );

    // Sync vendorScore ONLY if changed
    if (
      Object.prototype.hasOwnProperty.call(updateFields, "vendorScore") &&
      updateFields.vendorScore !== existingCustomer.vendorScore
    ) {
      const { frameId } = getAnchoredFrame(moment().tz("Asia/Kolkata"));

      await syncVendorScoreUdharMonthly({
        customer_id: _id,
        vendorScore: updateFields.vendorScore,
        store_id: existingCustomer.store_id,
        storeProfile_id: existingCustomer.storeProfile_id,
        frameId,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Customer updated successfully",
      customer: updatedCustomer,
    });

  } catch (error) {
    logger.error("Unable to update customer", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};


const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const _id = id;
    if (!mongoose.Types.ObjectId.isValid(_id)) {
      return res.status(400).json({ success: false, message: "Invalid _id" });
    }
    // check if customer is associated with any store
    const customer = await Customer.findById(_id);
    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found" });
    }
    console.log(customer.store_id, req.store_id);
    if (customer.store_id.toString() !== req.store_id.toString()) {
      return res.status(400).json({ success: false, message: "Warning: malicious activity detected" });
    }

      // 🔍 Check if any invoice contains this product
    const invoiceWithProduct = await Invoice.findOne({
      "customerId": _id,
    });

    if (invoiceWithProduct) {
      return res.status(400).json({
        success: false,
        message: `Cannot delete this product. It is linked to one or more invoices (e.g., Invoice ID: ${invoiceWithProduct.invoiceId}). Please remove or replace it from those invoices first.`,
        
        invoiceId: invoiceWithProduct.invoiceId,
      });
    }
    
    
    const deletedCustomer = await Customer.findByIdAndDelete(_id);

    if (!deletedCustomer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    }

    res.status(200).json({
      success: true,
      message: "Customer deleted successfully",
      customer: deletedCustomer,
    });
  } catch (error) {
    logger.error("Unable to delete customer", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const findCustomerById = async (req, res) => {
  try {
    const { id } = req.params;
    const _id = id;
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    // Discard customId if passed as a query or param (defensive)
    if (!mongoose.Types.ObjectId.isValid(_id)) {
      return res.status(400).json({ success: false, message: "Invalid _id" });
    }

    if (!store_id || !mongoose.Types.ObjectId.isValid(store_id)) {
      return res.status(400).json({ success: false, message: "Invalid store_id" });
    }

    if (!storeProfile_id || !mongoose.Types.ObjectId.isValid(storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid storeProfile_id" });
    }
    
    const customer = await Customer.findOne({_id: _id, store_id: store_id, storeProfile_id: storeProfile_id});

    if (!customer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    }

    res.status(200).json({ success: true, customer });
  } catch (error) {
    logger.error("Unable to find customer", error);
    res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

// Get All Customers
const getAllCustomers = async (req, res) => {
  try {
    const page = parseInt(req.query?.page) || 1;
    const limit = parseInt(req.query?.limit) || 10; // Defaults: page 1, limit 10
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;

    const skip = (page - 1) * limit;

    // Build filter
    const filter = { store_id, storeProfile_id };

    // Optional date range filter
    if (req.query.startDate || req.query.endDate) {
      filter.createdAt = {};
      if (req.query.startDate) {
        filter.createdAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        const end = new Date(req.query.endDate);
        end.setHours(23, 59, 59, 999); // include entire end date
        filter.createdAt.$lte = end;
      }
    }

    const [customers, totalCount] = await Promise.all([
      Customer.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Customer.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
      totalCustomers: totalCount,
      customers,
    });
  } catch (error) {
    logger.error("Unable to fetch customers", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error,
    });
  }
};


const uploadExcelData = async (req, res) => {
  try {
    const inserted = Array.isArray(req.excelData[0])
      ? req.excelData.flat()
      : req.excelData;
    // console.log(inserted);

    if (inserted.length >= 51) {
      return res
        .status(500)
        .json({ error: "Customer count should be equal or below 50" });
    }
    for (const row of inserted) {
      const customer = new Customer({
        ...row,
      });
      await customer.save(); // Will trigger your pre-save hook
    }

    res.status(200).json({
      message: "Data inserted successfully",
      count: inserted.length,
      data: req.excelData,
    });
  } catch (error) {
    logger.error("Unable to insert data", error);
    res.status(500).json({ error: "Failed to insert data" });
  }
};

const exportCustomersToExcel = async (req, res) => {
  const store_id = req.store_id;
  const storeProfile_id = req.storeProfile_id;

  try {
    const customers = await Customer.find({ store_id, storeProfile_id }).lean();

    if (!customers || customers.length === 0) {
      return res.status(404).send("No customers found");
    }

    const headerMap = {
      Name: "name",
      Mobile: "mobile",
      Email: "email",
      Address: "address",
      PIN: "pin",
      City: "city",
      State: "state",
      "Aadhar Card Number": "aadharCardNumber",
      "PAN Number": "panNumber",
      "Company Name": "companyName",
      "GST Number": "gstNumber",
      "Created At": "createdAt",
      "Updated At": "updatedAt",
    };

    // Remove unwanted fields and convert dates
    const sanitizedCustomers = customers.map(
      ({ _id, __v, store_id, storeProfile_id, ...rest }) => {
        const formatted = {};
        for (const [header, field] of Object.entries(headerMap)) {
          let value = rest[field];
          if (value instanceof Date) {
            value = moment(value)
              .tz("Asia/Kolkata")
              .format("DD-MM-YYYY HH:mm:ss");
          }
          formatted[header] = value || ""; // fallback to empty string
        }
        return formatted;
      }
    );

    const worksheet = XLSX.utils.json_to_sheet(sanitizedCustomers, {
      header: Object.keys(headerMap),
    });
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Customers");

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    res.setHeader("Content-Disposition", "attachment; filename=customers.xlsx");
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.send(buffer);
  } catch (error) {
    logger.error("Unable to export customers to excel", error);
    res.status(500).send("Server error");
  }
};

const searchCustomer = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    const { name, mobile } = req.query;

    if ((!name || !name.trim()) && (!mobile || !mobile.trim())) {
      return res.status(400).json({
        success: false,
        message: "Either name or mobile is required for search",
      });
    }

    let query = { store_id, storeProfile_id };

    if (name && name.trim()) {
      const value = name.trim();

      const words = value.split(/\s+/);

      // Name → AND inside + Mobile → OR with Name
      const nameConditions = words.map((w) => ({
        name: { $regex: w, $options: "i" }
      }));

      query.$or = [
        { $and: nameConditions },                  // name must match all words
        { mobile: { $regex: value, $options: "i" } } // mobile partial match
      ];
    }

    const customers = await Customer.find(query);

    if (!customers.length) {
      return res.status(404).json({
        success: false,
        message: "No matching Customer found",
      });
    }

    res.status(200).json({ success: true, total: customers.length, customers });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


module.exports = {
  createCustomer,
  updateCustomer,
  deleteCustomer,
  findCustomerById,
  getAllCustomers,
  uploadExcelData,
  exportCustomersToExcel,
  searchCustomer,
};
