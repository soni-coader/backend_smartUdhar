const { default: mongoose } = require("mongoose");
const path = require("path");
const common = require("../../../helper/common");
const StoreStaff = require(path.join(__dirname, "../../../models/store/staff/storeStaffModel"));

const moment = require("moment-timezone");
const logger = require("../../../logger");

// @desc    Create staff
// @route   POST /store-staff/create
const createStaff = async (req, res) => {
  try {
    
    const {data} = req.body;

    const imagePath = req.file ? `${req.file.filename}` : "";

    const staff = new StoreStaff({
      firstName: data.firstName,
      lastName: data.lastName,
      mobileNumber: data.mobileNumber,
      emailId: data.emailId,
      address: data.address,
      pinNumber: data.pinNumber,
      city: data.city,
      state: data.state,
      roles: data.roles || [],
      image: imagePath,
      status: data.status || "active",
      online: data.online || false,
      store_id: req.store_id,
      storeProfile_id: req.storeProfile_id,
      createdAt: moment().tz("Asia/Kolkata").toDate(),
    });

    await staff.save();
    res.status(201).json({ success: true, message: "Staff created", staff });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


// @desc    Get all staff for a store
// @route   GET /store-staff/find-all/:store_id/:storeProfile_id
// Get All Staff
const getAllStaff = async (req, res) => {
  try {
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const { page = 1, limit = 10, startDate, endDate } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build filter
    const filter = { store_id: store_id_req, storeProfile_id: storeProfile_id_req };

    // Optional date range filter
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // include whole day
        filter.createdAt.$lte = end;
      }
    }

    // Fetch paginated data
    const [staffList, totalCount] = await Promise.all([
      StoreStaff.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      StoreStaff.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalCount / limit),
      count: staffList.length,
      totalCount,
      staff: staffList,
    });
  } catch (error) {
    logger.error("Unable to fetch all staff", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


// @desc    Delete staff by ID
// @route   DELETE /store-staff/delete/:id
const deleteStaff = async (req, res) => {
  try {
    const _id = req.params.id;
    if (!common.isValidObjectId(_id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const staff = await StoreStaff.findOneAndDelete({ _id: _id, store_id: store_id_req, storeProfile_id: storeProfile_id_req });

    if (!staff) {
      return res
        .status(404)
        .json({ success: false, message: "Staff not found" });
    }

    res
      .status(200)
      .json({ success: true, message: "Staff deleted successfully" });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: "service not available"});
  }
};

// @desc    Update staff details
// @route   PUT /store-staff/update
const updateStaff = async (req, res) => {
  try {
    const _id = req.params.id;
    if (!common.isValidObjectId(_id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const {store_id, storeProfile_id, ...updateData} =  req.body;   

    const staff = await StoreStaff.findByIdAndUpdate(
      { _id: _id, store_id: store_id_req, storeProfile_id: storeProfile_id_req },
      {
        ...updateData,
        updatedAt: moment().tz("Asia/Kolkata").toDate(),
      },
      { new: true }
    );

    if (!staff) {
      return res
        .status(404)
        .json({ success: false, message: "Staff not found" });
    }

    res.status(200).json({ success: true, message: "Staff updated", staff });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: "service not available"});
  }
};

// @desc    Find staff by ID
// @route   GET /store-staff/findBy-id/:id
const findStaffById = async (req, res) => {
  try {
    const _id = req.params.id;
    if (!common.isValidObjectId(_id)) {
      return res.status(400).json({ success: false, message: "Invalid ID" });
    }
    const staff = await StoreStaff.findOne({ _id: _id, store_id: req.store_id, storeProfile_id: req.storeProfile_id });
    
    if (!staff) {
      return res
        .status(404)
        .json({ success: false, message: "Staff not found" });
    }

    res.status(200).json({ success: true, staff });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: "service not available"});
  }
};


// @desc    Find staff by partial first and/or last name
// @route   GET /store-staff/findBy-name?firstName=jo&lastName=do
const findStaffByName = async (req, res) => {
  try {
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;
    if (!common.isValidObjectId(store_id_req) || !common.isValidObjectId(storeProfile_id_req)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    const { name } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name is required for search",
      });
    }

    const words = name.trim().split(/\s+/);
    const regexWords = words.map(word => new RegExp(word, 'i'));

    let searchQuery = [];

    if (regexWords.length === 1) {
      // Match either firstName or lastName
      searchQuery = [
        { firstName: regexWords[0] },
        { lastName: regexWords[0] },
      ];
    } else {
      // Match combinations of firstName and lastName
      searchQuery = [
        { firstName: regexWords[0], lastName: regexWords[1] },
        { firstName: regexWords[1], lastName: regexWords[0] },
      ];
    }

    const staff = await StoreStaff.find({
      store_id: store_id_req,
      storeProfile_id: storeProfile_id_req,
      $or: searchQuery,
    });

    if (!staff.length) {
      return res
        .status(404)
        .json({ success: false, message: "No matching staff found" });
    }

    res.status(200).json({ success: true, total: staff.length, staff });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
 

 
const findStaffDetails = async (req, res) => {
  try {
    const store_id_req = req.store_id;
    const storeProfile_id_req = req.storeProfile_id;

    if (
      !common.isValidObjectId(store_id_req) ||
      !common.isValidObjectId(storeProfile_id_req)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid store ID or store profile ID",
      });
    }

    const matchQuery = {
      store_id: store_id_req,
      storeProfile_id: storeProfile_id_req,
    };

    const stats = await StoreStaff.aggregate([
      { $match: matchQuery },
      {
        $facet: {
          total: [{ $count: "count" }],
          active: [
            { $match: { status: "active" } },
            { $count: "count" },
          ],
          online: [
            { $match: { online: true } },
            { $count: "count" },
          ],
          roles: [
            { $unwind: "$roles" },
            {
              $group: {
                _id: "$roles",
                count: { $sum: 1 },
              },
            },
            { $sort: { count: -1 } },
          ],
        },
      },
    ]);

    const result = stats[0] || {};

    const total = result.total?.[0]?.count || 0;
    const active = result.active?.[0]?.count || 0;
    const online = result.online?.[0]?.count || 0;

    const roles = Object.fromEntries(
      (result.roles || []).map((r) => [r._id, r.count])
    );

    res.status(200).json({
      success: true,
      totalStaff: total,
      activeStaff: active,
      onlineStaff: online,
      roleDistribution: roles,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


module.exports = {
  createStaff,
  updateStaff,
  deleteStaff,
  findStaffById,
  getAllStaff,
  findStaffByName,
  findStaffDetails
};
