// controller/store/storeBankDetailCTR.js
const path = require("path");
const common = require("../../../helper/common");
const StoreBankDetail = require(path.join(__dirname, "../../../models/store/settings/settings"));

// Create Bank Detail
const createBankDetail = async (req, res) => {
  try {
    const bankDetail = new StoreBankDetail(req.body);

    if (!bankDetail.store_id || !bankDetail.storeProfile_id) {
      return res.status(400).json({
        status: "error",
        message: "Store ID and Store Profile ID are required",
      });
    }
    await bankDetail.save();

    res.status(201).json({
      status: "success",
      message: "Bank detail created successfully",
      data: bankDetail,
    });
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Service not working",
    });
  }
};

// Find Bank Detail by ID
const findBankDetailById = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid ID" });
    }
    const bankDetail = await StoreBankDetail.findById(id);

    if (!bankDetail) {
      return res.status(404).json({
        status: "error",
        message: "Bank detail not found",
      });
    }

    res.status(200).json({
      status: "success",
      data: bankDetail,
    });
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Service not working",
    });
  }
};

const findBankDetailByAll = async (req, res) => {
  try {
    const { store_id, storeProfile_id } = req.params;
    if (!common.isValidObjectId(store_id) || !common.isValidObjectId(storeProfile_id)) {
      return res.status(400).json({ status: "error", message: "Invalid store ID or store profile ID" });
    }
    const bankDetails = await StoreBankDetail.find({ store_id, storeProfile_id });

    if (!bankDetails || bankDetails.length === 0) {
      return res.status(404).json({
        status: "error",
        message: "No bank details found for the given Store ID and Store Profile ID",
      });
    }
    res.status(200).json({
      status: "success",
      data: bankDetails,
    });
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Service not working",
    });
  }
};

// Update Bank Detail by ID
const updateBankDetail = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid ID" });
    }
    const bankDetail = await StoreBankDetail.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!bankDetail) {
      return res.status(404).json({
        status: "error",
        message: "Bank detail not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Bank detail updated successfully",
      data: bankDetail,
    });
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Service not working",
    });
  }
};

// Delete Bank Detail by ID
const deleteBankDetailById = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid ID" });
    }
    const bankDetail = await StoreBankDetail.findByIdAndDelete(id);

    if (!bankDetail) {
      return res.status(404).json({
        status: "error",
        message: "Bank detail not found",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Bank detail deleted successfully",
    });
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Service not working",
    });
  }
};

module.exports = {
  createBankDetail,
  findBankDetailById,
  updateBankDetail,
  deleteBankDetailById,
  findBankDetailByAll
};