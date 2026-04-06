// Create Invoice
const mongoose = require("mongoose");
const path = require("path");

const Invoice = require(path.join(
  __dirname,
  "../../../models/store/invoice/invoice"
));

const InvoiceCounter = require(path.join(
  __dirname,
  "../../../models/store/invoice/invoicecnt"
));

const Profile = require(path.join(
  __dirname,
  "../../../models/store/profile/profile"
));
const Product = require(path.join(
  __dirname,
  "../../../models/store/product/product"
));
const Lowstock = require(path.join(
  __dirname,
  "../../../models/store/product/lowStockAlert"
));
const Customer = require(path.join(
  __dirname,
  "../../../models/store/customer/customer"
));

const InvoiceFrequency = require("../../../models/store/invoice/frequency");

const paymentHistoryConsistency = require("../../../models/store/creditScore/paymentHistoryConsistency");
const {
  calculateGroup01,
  savePaymentHistory,
  PaymentHistoryGroup02,
  PaymentReminderGroup03,
  VenderAjustmentGroup04,
  deletePaymentHistory,
} = require("../creditScore/creditScoreCTR");



const moment = require("moment-timezone");
const PDFDocument = require("pdfkit-table");
const ProductHistory = require("../../../models/store/product/ProductHistory");

const MilestoneBucketB = require("../../../models/store/invoice/milestoneB");
const MilestoneBucketA = require("../../../models/store/invoice/milestoneA");
const udharMonthlySchema = require("../../../models/store/invoice/udharMonthly");
const DeletedInvoice = require("../../../models/store/invoice/deletedInvoice");

const { addMilestoneToBuckets, addOrUpdateMilestoneToBuckets, deleteMilestoneFromBothBuckets, deleteFrequencyInvoiceData, deleteMilestoneFromBuckets, upsertUdharMonthly, reverseUdharOnInvoiceDelete, updateUdharAdjustment, upsertDurationConsistency } = require("../creditScore/smarScoreCTR");
const common = require("../../../helper/common");
const logger = require("../../../logger");

const createInvoice = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const invoiceData = req.body;
    invoiceData.store_id = req.store_id;
    invoiceData.storeProfile_id = req.storeProfile_id;

    // ✅ Validate Customer
    const CustomerDetails = await Customer.findById(
      invoiceData.customerId
    ).session(session);
    if (!CustomerDetails) {
      await session.abortTransaction();
      return res.status(400).json({
        status: "error",
        message: "Customer does not exist",
      });
    }

    const productArr = invoiceData.products || [];

    // ✅ Aggregate requested qty per productId
    const productQtyMap = {};
    for (const product of productArr) {
      if (!product.productId) continue;
      productQtyMap[product.productId] =
        (productQtyMap[product.productId] || 0) + Number(product.qty);
    }

    const arrProductDb = [];

    // ✅ Validate stock for each product
    for (const [productId, totalRequestedQty] of Object.entries(
      productQtyMap
    )) {
      const productFromDb = await Product.findById(productId).session(session);

      if (!productFromDb) {
        await session.abortTransaction();
        return res.status(400).json({
          status: "error",
          message: `Product with ID ${productId} does not exist`,
        });
      }

      if (productFromDb.quantity < totalRequestedQty) {
        await session.abortTransaction();
        return res.status(400).json({
          status: "error",
          message: `Insufficient stock for product ${productFromDb.name}. Available: ${productFromDb.quantity}, Requested: ${totalRequestedQty}`,
        });
      }

      // ✅ Check low stock alert
      const remainingQty = productFromDb.quantity - totalRequestedQty;
      if (remainingQty <= productFromDb.min_quantity) {
        let lowStockAlert = await Lowstock.findOne({
          productId: productFromDb._id,
          store_id: invoiceData.store_id,
          storeProfile_id: invoiceData.storeProfile_id,
        }).session(session);



        if (!lowStockAlert) {
          await Lowstock.create(
            [
              {
                productId: productFromDb._id,
                productName: productFromDb.name,
                leftProductQty: remainingQty,
                store_id: invoiceData.store_id,
                storeProfile_id: invoiceData.storeProfile_id,
              },
            ],
            { session }
          );
        } else {
          lowStockAlert.leftProductQty = remainingQty;
          await lowStockAlert.save({ session });
        }

        // 📜 Save product history before updating quantity
      }



      arrProductDb.push({
        product: productFromDb,
        requestedQty: totalRequestedQty,
      });
    }

    // ✅ Payment checks
    if (invoiceData.paymentMode === "cash" && invoiceData.milestones) {
      await session.abortTransaction();
      return res.status(400).json({
        status: "error",
        message: "Milestones are not allowed for cash payments",
      });
    }

    if (
      invoiceData.paymentMode === "debt" &&
      (!invoiceData.milestones || invoiceData.milestones.length === 0)
    ) {
      await session.abortTransaction();
      return res.status(400).json({
        status: "error",
        message: "Milestones are required for debt payments",
      });
    }

    // ✅ 1. Create invoice
    const [newInvoice] = await Invoice.create([invoiceData], { session });

    // ✅ 2. Update store collections based on payment mode
    const storeProfile = await Profile.findById(invoiceData.storeProfile_id).session(session);

    if (storeProfile) {
      const today = moment().tz("Asia/Kolkata").startOf("day");

      // 🔁 Reset today's collection if new day
      if (!storeProfile.last_reset || moment(storeProfile.last_reset).isBefore(today)) {
        storeProfile.today_collection = 0;
        storeProfile.last_reset = today.toDate();
      }

      // 💰 Update based on payment mode
      if (invoiceData.paymentMode === "cash") {
        storeProfile.today_collection += Number(invoiceData.total || 0);
        storeProfile.total_collection += Number(invoiceData.total || 0);
      } else {
        storeProfile.today_collection += Number(invoiceData.totalReceived || 0);
        storeProfile.total_collection += Number(invoiceData.totalReceived || 0);
      }

      await storeProfile.save({ session });
    }


    // ✅ 3. Deduct stock (atomic update)
    for (const { product, requestedQty } of arrProductDb) {
      // Perform the atomic update
      const updateResult = await Product.updateOne(
        { _id: product._id, quantity: { $gte: requestedQty } },
        { $inc: { quantity: -requestedQty } },
        { session }
      );

      // If no document matched or updated, rollback
      if (updateResult.matchedCount === 0) {
        await session.abortTransaction();
        return res.status(400).json({
          status: "error",
          message: `Insufficient stock for product ${product.name}`,
        });
      }

      // ✅ Fetch the latest state of product after update
      const updatedProduct = await Product.findById(product._id).session(session);

      // ✅ Create a history log
      await ProductHistory.create(
        [
          {
            product_id: product._id,
            changes: {
              before: { ...product.toObject() },
              after: { ...updatedProduct.toObject() },
            },
            store_id: updatedProduct.store_id,
            storeProfile_id: updatedProduct.storeProfile_id,
            action: "invoice_create",
            returned_quantity: requestedQty,
          },
        ],
        { session }
      );
    }


    // for smart score update
    if (newInvoice.paymentMode.toLowerCase() === "debt") {
      //gapBetweenInvoice is calculated based on prevInvoiceDate and current date
      const gapBetweenInvoice = CustomerDetails.prevInvoiceDate
        ? moment().diff(moment(CustomerDetails.prevInvoiceDate), "days")
        : 0;

      // save data in frequency invoice table
      await InvoiceFrequency.create(
        [
          {
            invoice_id: newInvoice._id,
            prevUnpaidInvoiceCNT: CustomerDetails.prevUnpaid,
            gapBetweenInvoice: gapBetweenInvoice,
            customer_id: invoiceData.customerId,
            store_id: invoiceData.store_id,
            storeProfile_id: invoiceData.storeProfile_id,
          }
        ],
        { session }
      );



      CustomerDetails.prevUnpaid += 1;
      const saveTotal = invoiceData.total || 0;
      const savePaid = invoiceData.totalReceived || 0;
      CustomerDetails.totalUdhar += saveTotal;
      CustomerDetails.totalPaid += savePaid;
      
      
      try {
        await upsertUdharMonthly(
          newInvoice.customerId,
          newInvoice.store_id,
          newInvoice.storeProfile_id,
          saveTotal,
          savePaid,
          'debt',
          newInvoice.createdAt,
          session
        );
      } catch (error) {
        logger.error("Unable to update udhar monthly", error);
        throw new Error("Udhar monthly update failed: " + error.message);
      }



      CustomerDetails.recentUpdatedTrxDate = moment()
        .tz("Asia/Kolkata")
        .startOf("day")
        .toDate();



      // save unpaid milestones into MilestoneBucketB model and MilestoneBucketA model based on due date of milestone
      // if due date is today date and furthur upcoming date then save into MilestoneBucketB else check status is not paid then save into MilestoneBucketA if status is paid then give error as previois date cannot be paid
      const milestones = newInvoice.milestones || [];
      const todayMoment = moment().tz("Asia/Kolkata").startOf("day");

      for (const m of milestones) {
        const status = (m.status || "").toLowerCase();
        const dueDateMoment = moment(m.dueDate, "YYYY-MM-DD");
        
        // Business rule: past-date milestones cannot created as unpaid and paid
        if (dueDateMoment.isBefore(todayMoment)) {
          throw new Error("Past due milestone cannot be created");
        }

        if (status !== "paid") {
          const payload = {
            invoiceId: newInvoice._id,
            milestoneId: m._id,
            amount: m.amount,
            invoiceStatusType: "unpaid",
            dueDate: m.dueDate,
            counted: false,
            customer_id: newInvoice.customerId,
            store_id: newInvoice.store_id,
            storeProfile_id: newInvoice.storeProfile_id,
          };

          if (dueDateMoment.isSameOrAfter(todayMoment)) {
            await MilestoneBucketB.create([payload], { session });
          } else {
            // high change this bucket will not be used as past date milestone cannot be created
            await MilestoneBucketA.create([payload], { session });
          }
        }
      }
    }


    CustomerDetails.prevInvoiceDate = moment()
      .tz("Asia/Kolkata")
      .startOf("day")
      .toDate();

   

    await upsertDurationConsistency(
      newInvoice.customerId,
      newInvoice.store_id,
      newInvoice.storeProfile_id, 
      'debt', 
    );

  

    // ✅ Update Customer's credit score
    // CustomerDetails.creditScore = totalCreditScore;

    await CustomerDetails.save({ session });


    // ✅ Commit transaction
    await session.commitTransaction();

    return res.status(201).json({
      status: "success",
      message: "Invoice created successfully",
      data: newInvoice,
    });
  } catch (error) {
    await session.abortTransaction();
    logger.error("Unable to create invoice", error);
    return res.status(500).json({
      status: "error",
      message: "Internal Server Error : " + error.message,
    });
  } finally {
    session.endSession();
  }
};

// Get All Invoices (with pagination)
// Get All Invoices
const getAllInvoices = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    if (!store_id || !mongoose.Types.ObjectId.isValid(store_id)) {
      return res.status(400).json({ success: false, message: "Invalid store_id" });
    }
    if (!storeProfile_id || !mongoose.Types.ObjectId.isValid(storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid storeProfile_id" });
    }
    const { page = 1, limit = 10, startDate, endDate, searchQuery } = req.query;

    const pageInt = parseInt(page);
    const limitInt = parseInt(limit);
    const skip = (pageInt - 1) * limitInt;

    const filter = { store_id, storeProfile_id };

    // 🔍 Search filter
    if (searchQuery) {
      const q = searchQuery.trim();
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { phone: { $regex: q, $options: "i" } },
        { invoiceId: { $regex: q, $options: "i" } }
      ];
    }

    // 📅 Date range
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [invoices, totalCount] = await Promise.all([
      Invoice.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitInt),
      Invoice.countDocuments(filter),
    ]);

    return res.status(200).json({
      status: "success",
      message: "Invoices fetched successfully",
      total: totalCount,
      currentPage: pageInt,
      totalPages: Math.ceil(totalCount / limitInt),
      data: invoices,
    });

  } catch (error) {
    logger.error("Unable to fetch invoices", error);
    return res.status(500).json({
      status: "error",
      message: "Internal Server Error",
      error: error.message,
    });
  }
};


// Update Invoice

const updateInvoice = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const invoiceId = req.params.id;
    if (!common.isValidObjectId(invoiceId)) {
      return res.status(400).json({ status: "error", message: "Invalid invoice ID" });
    }
    // update store_id and storeProfile_id in req.body
    req.body.store_id = req.store_id;
    req.body.storeProfile_id = req.storeProfile_id;
    if (!req.body.store_id || !mongoose.Types.ObjectId.isValid(req.body.store_id)) {
      return res.status(400).json({ success: false, message: "Invalid store_id" });
    }
    if (!req.body.storeProfile_id || !mongoose.Types.ObjectId.isValid(req.body.storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid storeProfile_id" });
    }

    // ---------------- DATE VALIDATOR ----------------
    const isPastDate = (date) => {
      const today = moment().tz("Asia/Kolkata").startOf("day");
      const inputDate = moment(date).tz("Asia/Kolkata").startOf("day");
      return inputDate.isBefore(today);
    };

    // ---------------- STEP 1: LOAD INVOICE ----------------
    const oldInvoice = await Invoice.findOne({_id: invoiceId, store_id: req.store_id, storeProfile_id: req.storeProfile_id}).session(session);
    if (!oldInvoice) {
      return res.status(404).json({
        status: "error",
        message: "Invoice not found",
      });
    }

    // ---------------- STEP 2: PRODUCT STOCK ADJUSTMENT ----------------
    const oldProducts = oldInvoice.products || [];
    const newProducts = req.body.products || [];

    const oldProductMap = new Map(
      oldProducts.map(p => [String(p.productId), p])
    );
    const newProductMap = new Map(
      newProducts.map(p => [String(p.productId), p])
    );

    for (const newProd of newProducts) {
      const productId = String(newProd.productId);
      const oldProd = oldProductMap.get(productId);

      const product = await Product.findById(productId).session(session);
      if (!product) continue;

      const beforeState = { ...product.toObject() };

      if (!oldProd) {
        product.quantity -= newProd.qty;
      } else {
        product.quantity -= (newProd.qty - oldProd.qty);
      }

      await product.save({ session });

      if (beforeState.quantity !== product.quantity) {
        await ProductHistory.create(
          [{
            product_id: productId,
            changes: { before: beforeState, after: product.toObject() },
            store_id: product.store_id,
            storeProfile_id: product.storeProfile_id,
            action: "invoice_update",
            returned_quantity: newProd.qty,
          }],
          { session }
        );
      }
    }

    for (const oldProd of oldProducts) {
      if (!newProductMap.has(String(oldProd.productId))) {
        const product = await Product.findById(oldProd.productId).session(session);
        if (!product) continue;

        product.quantity += oldProd.qty;
        await product.save({ session });
      }
    }

    // ---------------- STEP 3: MILESTONE DIFF LOGIC ----------------
    const oldMilestones = oldInvoice.milestones || [];
    const newMilestones = req.body.milestones || [];

    const oldMilestoneMap = new Map(
      oldMilestones.map(m => [String(m._id), m])
    );

    const createdArr = [];
    const updatedArr = [];
    const deletedArr = [];

    const LOCKED_FIELDS = [
      "milestoneName",
      "amount",
      "paymentMode",
      "dueDate",
      "status",
    ];

    for (const newM of newMilestones) {

      // 🆕 CREATE
      if (!newM._id) {

        if (isPastDate(newM.dueDate)) {
          return res.status(400).json({
            status: "error",
            message: "Milestone due date cannot be in the past",
          });
        }

        oldInvoice.milestones.push(newM);
        const addedMilestone =
          oldInvoice.milestones[oldInvoice.milestones.length - 1];

        newM._id = addedMilestone._id;
        createdArr.push(newM);


        await addOrUpdateMilestoneToBuckets(
          invoiceId,
          addedMilestone._id,
          newM.amount,
          newM.status == "paid" ? "paid" : "unpaid",
          newM.dueDate,
          newM.submittedDate,
          newM.counted,
          oldInvoice.customerId,
          oldInvoice.store_id,
          oldInvoice.storeProfile_id,
          session
        );

        continue;
      }

      const oldM = oldMilestoneMap.get(String(newM._id));
      if (!oldM) {
        return res.status(400).json({
          status: "error",
          message: "Invalid milestone reference",
        });
      }

      const isFullyPaid =
        (oldM.status || "").toLowerCase() === "paid";

      const isPartiallyPaid =
        Array.isArray(oldM.partialAmount) && oldM.partialAmount.length > 0;

      // 🔒 Paid / Partially Paid → STRICTLY IMMUTABLE
      if (isFullyPaid || isPartiallyPaid) {

        const modifiedLockedFields = LOCKED_FIELDS.some(
          field => String(oldM[field]) !== String(newM[field])
        );

        if (modifiedLockedFields) {
          return res.status(400).json({
            status: "error",
            message: `Paid or partially paid milestone "${oldM.milestoneName}" cannot be modified`,
          });
        }

        if (isPartiallyPaid) {
          const oldPartial = JSON.stringify(oldM.partialAmount || []);
          const newPartial = JSON.stringify(newM.partialAmount || []);

          if (oldPartial !== newPartial) {
            return res.status(400).json({
              status: "error",
              message: `Partial payments for milestone "${oldM.milestoneName}" cannot be altered`,
            });
          }
        }

      } else {
        // 🔄 UNPAID → ALLOW UPDATE

        if (newM.dueDate && isPastDate(newM.dueDate)) {
          return res.status(400).json({
            status: "error",
            message: "Milestone due date cannot be in the past",
          });
        }

        const isUpdated = Object.keys(newM).some(
          key => key !== "_id" && String(newM[key]) !== String(oldM[key])
        );

        if (isUpdated) {
          updatedArr.push({ before: oldM, after: newM });

          await addOrUpdateMilestoneToBuckets(
            invoiceId,
            oldM._id,
            newM.amount,
            newM.status == "paid" ? "paid" : "unpaid",
            newM.dueDate,
            newM.submittedDate,
            newM.counted,
            oldInvoice.customerId,
            oldInvoice.store_id,
            oldInvoice.storeProfile_id,
            session
          );
        }
      }

      oldMilestoneMap.delete(String(newM._id));
    }

    // ---------- DELETE ----------
    for (const [, oldM] of oldMilestoneMap) {
      const isPaid =
        (oldM.status || "").toLowerCase() === "paid" ||
        (oldM.partialAmount?.length > 0);

      if (isPaid) {
        return res.status(400).json({
          status: "error",
          message: `Paid milestone "${oldM.milestoneName}" cannot be removed`,
        });
      }

      deletedArr.push(oldM);
    }

    // ---------------- APPLY MILESTONE CHANGES ----------------
    for (const { before, after } of updatedArr) {
      const milestone = oldInvoice.milestones.id(before._id);
      if (milestone) Object.assign(milestone, after);
    }

    for (const m of deletedArr) {
      // Remove milestone safely from the array (Mongoose subdoc remove() is deprecated)
      oldInvoice.milestones.pull({ _id: m._id });

      await deleteMilestoneFromBuckets(
        invoiceId,
        m._id,
        m.dueDate,
        session        
      );
    }

    // ---------------- CUSTOMER UDHAR ADJUSTMENT ----------------
    const oldDueBalance = oldInvoice.total || 0;
    const newDueBalance = req.body.total || 0;
    const dueBalanceDiff = newDueBalance - oldDueBalance;

    if (dueBalanceDiff !== 0) {
      await Customer.findByIdAndUpdate(
        oldInvoice.customerId,
        { $inc: { totalUdhar: dueBalanceDiff } },
        { session }
      );

      try {
        await updateUdharAdjustment(
          oldInvoice.customerId,
          oldInvoice.store_id,
          oldInvoice.storeProfile_id,
          dueBalanceDiff,
          oldInvoice.paymentMode.toLowerCase(),
          oldInvoice.createdAt,
          session
        );
      } catch (error) {
        logger.error("Unable to update udhar monthly", error);

        return res.status(500).json({
          success: "error",
          message: "Failed to update udhar monthly data",
        });
      }

    }

    // ---------------- FINAL SAVE ----------------
    Object.assign(oldInvoice, {
      ...req.body,
      milestones: oldInvoice.milestones,
      updatedAt: new Date(),
    });

    await oldInvoice.save({ session });

    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      status: "success",
      message: "Invoice updated successfully",
      data: oldInvoice,
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    logger.error("Unable to update invoice", error);
    return res.status(500).json({
      status: "error",
      message: "Internal Server Error",
      error: error.message,
    });
  }
};


const getAllInvoicesOfCustomer = async (req, res) => {
  try {
    const customerId = req.params.customer_id;
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    if (!customerId || !mongoose.Types.ObjectId.isValid(customerId)) {
      return res.status(400).json({ success: false, message: "Invalid customer ID" });
    }
    if (!store_id || !mongoose.Types.ObjectId.isValid(store_id)) {
      return res.status(400).json({ success: false, message: "Invalid store ID" });
    }
    if (!storeProfile_id || !mongoose.Types.ObjectId.isValid(storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid store profile ID" });
    } 

    const invoices = await Invoice.find({
      customerId,
      store_id,
      storeProfile_id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      status: "success",
      message: "Invoices fetched successfully",
      data: invoices,
    });
  } catch (error) {
    logger.error("Unable to fetch customer invoices", error);
    return res
      .status(500)
      .json({ status: "error", message: "Internal Server Error" });
  }
};

// @desc    Update milestone statuses (only status field can change)
//          When all milestones are paid, mark invoice paymentStatus = "paid"
// @route   PUT /api/invoice/:id/milestones
const paidMilestones = async (req, res) => {
  try {
    const _id = req.params.id;
    if (!common.isValidObjectId(_id)) {
      return res.status(400).json({ success: false, message: "Invalid invoice ID" });
    }
    const { milestones } = req.body;

    // ---------------- VALIDATION ----------------

    if (!Array.isArray(milestones)) {
      return res.status(400).json({ success: false, message: "Milestones must be an array" });
    }

    for (const m of milestones) {
      if (!m.status) {
        return res.status(400).json({ success: false, message: "Each milestone must have a status" });
      }
      if (typeof m.amount !== "number") {
        return res.status(400).json({ success: false, message: "Each milestone must have a numeric amount" });
      }
    }

    // ---------------- FETCH INVOICE ----------------
    const updatedInvoice = await Invoice.findOne({_id: _id, store_id: req.store_id, storeProfile_id: req.storeProfile_id});
    if (!updatedInvoice) {
      return res.status(404).json({ success: false, message: "Invoice not found" });
    }

    // ---------------- DATA TAMPERING CHECK ----------------
    let mismatches = [];

    if (updatedInvoice.milestones.length !== milestones.length) {
      mismatches.push({
        field: "milestones.length",
        oldValue: updatedInvoice.milestones.length,
        newValue: milestones.length,
      });
    } else {
      updatedInvoice.milestones.forEach((oldM, i) => {
        const newM = milestones[i];
        const oldObj = oldM.toObject ? oldM.toObject() : oldM;

        Object.keys(oldObj).forEach((key) => {
          if (key === "status" || key === "_id") return;

          let oldVal = oldObj[key];
          let newVal = newM[key];

          if (
            (oldVal instanceof Date || new Date(oldVal).toString() !== "Invalid Date") &&
            (newVal instanceof Date || new Date(newVal).toString() !== "Invalid Date")
          ) {
            oldVal = new Date(oldVal).getTime();
            newVal = new Date(newVal).getTime();
          }

          if (String(oldVal) !== String(newVal)) {
            mismatches.push({
              milestoneIndex: i,
              field: key,
              oldValue: oldObj[key],
              newValue: newM[key],
            });
          }
        });
      });
    }

    if (mismatches.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Data mismatch in milestones",
        mismatches,
      });
    }

    // ---------------- SEQUENTIAL PAYMENT RULE ----------------
    for (let i = 0; i < milestones.length; i++) {
      if (milestones[i].status.toLowerCase() === "paid") {
        if (i > 0 && milestones[i - 1].status.toLowerCase() !== "paid") {
          return res.status(400).json({
            success: false,
            message: `Milestone ${i + 1} cannot be marked as paid before milestone ${i}`,
          });
        }
      }
    }

    const lastPaidIndex = milestones
      .map((m) => m.status.toLowerCase())
      .lastIndexOf("paid");



    // ---------------- FETCH CUSTOMER ----------------
    const customerDetails = await Customer.findById(updatedInvoice.customerId);    

    // ---------------- UPDATE INVOICE ----------------
    updatedInvoice.milestones = milestones;
    updatedInvoice.updatedAt = new Date();

    const lastMilestone = milestones[milestones.length - 1];
    const allPaidExceptLast = milestones
      .slice(0, -1)
      .every((m) => m.status.toLowerCase() === "paid");

    if (
      lastMilestone.status.toLowerCase() === "paid" &&
      allPaidExceptLast &&
      updatedInvoice.paymentMode === "debt"
    ) {
      updatedInvoice.paymentStatus = "Paid";

      if (customerDetails) {
        customerDetails.prevUnpaid = Math.max(0, (customerDetails.prevUnpaid || 1) - 1);
      }
    }

    await updatedInvoice.save();

    // ---------------- DEBT RECOVERY ----------------
    if (updatedInvoice.paymentMode === "debt") {
      const paidMilestonesList = updatedInvoice.milestones.filter(
        (m) => String(m.status).toLowerCase() === "paid" && !m.counted
      );

      // paidMilestonesList can have only one milestone only
      if (paidMilestonesList.length > 1) {
        return res.status(500).json({
          success: false,
          message: "Multiple uncounted paid milestones found. Data integrity issue.",
        });
      }

      if (paidMilestonesList.length > 0) {
        const storeProfile = await Profile.findById(updatedInvoice.storeProfile_id);

        if (storeProfile) {
          const today = moment().tz("Asia/Kolkata").startOf("day");

          if (!storeProfile.last_reset || moment(storeProfile.last_reset).isBefore(today)) {
            storeProfile.today_collection = 0;
            storeProfile.last_reset = today.toDate();
          }

          const paidAmount = paidMilestonesList.reduce(
            (sum, m) => sum + (m.amount || 0),
            0
          );

          storeProfile.today_collection += paidAmount;
          storeProfile.total_collection += paidAmount;
          customerDetails.totalPaid = (customerDetails.totalPaid || 0) + paidAmount;

          try {
            await upsertUdharMonthly(
              updatedInvoice.customerId,
              updatedInvoice.store_id,
              updatedInvoice.storeProfile_id,
              0,
              paidAmount,
              updatedInvoice.paymentMode.toLowerCase(),
            );

            await upsertDurationConsistency(
            updatedInvoice.customerId,
            updatedInvoice.store_id,
            updatedInvoice.storeProfile_id, 
            'debt', 
            );
          } catch (error) {
            logger.error("Unable to update udhar monthly", error);

            return res.status(500).json({
              success: "error",
              message: "Failed to update udhar monthly data",
            });
          }
          await storeProfile.save();
        }

        for (const m of updatedInvoice.milestones) {
          if (String(m.status).toLowerCase() === "paid" && !m.counted) {
            const currentDate = moment().tz("Asia/Kolkata").toDate();
            m.counted = true;
            m.submittedDate = currentDate;

            let amount = m.amount || 0;
            let note = "debt";

            // let currentPayment = calculateGroup01(m.dueDate, currentDate);
            // let PurchasHistory = await PaymentHistoryGroup02(updatedInvoice.customerId);
            // let PaymentReminder = PaymentReminderGroup03();
            // let VendorAdjustment = VenderAjustmentGroup04();

            // let totalCreditScore =
            //   currentPayment +
            //   PurchasHistory +
            //   PaymentReminder +
            //   VendorAdjustment;

            // await savePaymentHistory(
            //   updatedInvoice._id,
            //   updatedInvoice.customerId,
            //   m.dueDate,
            //   currentDate,
            //   1,
            //   currentPayment,
            //   PurchasHistory,
            //   PaymentReminder,
            //   VendorAdjustment,
            //   totalCreditScore,
            //   amount,
            //   note,
            //   updatedInvoice.store_id,
            //   updatedInvoice.storeProfile_id
            // );

            await addOrUpdateMilestoneToBuckets(
              updatedInvoice._id,
              m._id,
              m.amount,
              "paid",
              m.dueDate,
              currentDate,
              true,
              updatedInvoice.customerId,
              updatedInvoice.store_id,
              updatedInvoice.storeProfile_id
            );           
          }
        }

        await updatedInvoice.save();
      }
    }

    // ---------------- FINAL CUSTOMER SAVE ----------------
    if (customerDetails) {
      await customerDetails.save();
    }

    return res.status(200).json({
      success: true,
      message: "Milestones updated successfully",
      data: updatedInvoice,
    });
  } catch (error) {
    logger.error("Unable to update milestones", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};



// Find Invoice by ID
const findInvoiceById = async (req, res) => {
  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid ID" });
    }
    const invoice = await Invoice.findOne({_id: id, store_id: req.store_id, storeProfile_id: req.storeProfile_id});

    if (!invoice) {
      return res
        .status(404)
        .json({ status: "error", message: "Invoice not found" });
    }

    return res.status(200).json({ status: "success", data: invoice });
  } catch (error) {
    logger.error("Unable to find invoice", error);
    return res
      .status(500)
      .json({ status: "error", message: "Internal Server Error" });
  }
};



// udpate partial amount of milestone
// @desc    Update partial amount of a specific milestone in an invoice
// @route   PUT /api/invoice/:id
// @access  Public
const updatePartialAmount = async (req, res) => {
  try {
    const invoiceId = req.params.id;
    if (!common.isValidObjectId(invoiceId)) {
      return res.status(400).json({ status: "error", message: "Invalid invoice ID" });
    }
    const invoice = await Invoice.findOne({_id: invoiceId, store_id: req.store_id, storeProfile_id: req.storeProfile_id});
    if (!invoice) {
      return res.status(404).json({
        status: "error",
        message: "Invoice not found",
      });
    }
    const { milestoneId, partialAmount, date } = req.body;

    const milestone = invoice.milestones.id(milestoneId);
    if (!milestone) return res.status(400).json({ message: "Invalid milestone ID" });

    const total = milestone.partialAmount.reduce((s, p) => s + p.amount, 0);
   

    if (Number(total) + Number(partialAmount) > milestone.amount) throw Error("Exceeds amount");

    const partialDoc = { amount: partialAmount };
    if (date != null && String(date).trim() !== "") {
      const parsed = new Date(date);
      if (!Number.isNaN(parsed.getTime())) {
        partialDoc.date = parsed;
      }
    }
    milestone.partialAmount.push(partialDoc);
    if (total + partialAmount === milestone.amount) milestone.status = "Paid";

    await invoice.save();

    return res.status(200).json({
      status: "success",
      message: "Partial amount updated successfully",
      data: invoice,
    });
  } catch (error) {
    logger.error("Unable to update partial amount", error);
    return res.status(500).json({
      status: "error",
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

// delete update partial amount of milestone
// @desc    Delete partial amount of a specific milestone in an invoice
// @route   DELETE /api/invoice/:id/partial-amount
// @access  Public
const deletePartialAmount = async (req, res) => {
  try {
    const invoiceId = req.params.id;
    if (!common.isValidObjectId(invoiceId)) {
      return res.status(400).json({ status: "error", message: "Invalid invoice ID" });
    }
    const invoice = await Invoice.findOne({_id: invoiceId, store_id: req.store_id, storeProfile_id: req.storeProfile_id});
    if (!invoice) {
      return res.status(404).json({
        status: "error",
        message: "Invoice not found",
      });
    }
    const { milestoneId, partialAmountId } = req.body;

    const milestone = invoice.milestones.id(milestoneId);
    if (!milestone) return res.status(400).json({ message: "Invalid milestone ID" });

    const exists = milestone.partialAmount.some(
      p => p._id.toString() === partialAmountId
    );

    if (!exists) {
      return res.status(400).json({ status: "error", message: "Partial amount not found" });
    }

    milestone.partialAmount.pull({ _id: partialAmountId });
    await invoice.save();

    return res.status(200).json({
      status: "success",
      message: "Partial amount deleted successfully",
      data: invoice,
    });
  }
  catch (error) {
    logger.error("Unable to delete partial amount", error);
    return res.status(500).json({
      status: "error",
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

// Delete Invoice

// 🧹 Delete Invoice with Rollback Transaction + Product History
const deleteInvoice = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const id = req.params.id;
    if (!common.isValidObjectId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid invoice ID" });
    }

    // 🧾 Fetch invoice
    const invoice = await Invoice.findOne({_id: id, store_id: req.store_id, storeProfile_id: req.storeProfile_id}).session(session);
    if (!invoice) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({
        status: "error",
        message: "Invoice not found",
      });
    }

    // 🧍 Validate customer
    const customer = await Customer.findOne({_id: invoice.customerId, store_id: req.store_id, storeProfile_id: req.storeProfile_id}).session(session);
    if (!customer) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({
        status: "error",
        message: "Customer does not exist",
      });
    }

    // check invoice payment mode is debt then reduce customer total udhar
    if (invoice.paymentMode === "debt") {

      // recalculate total paid amount from milestones
      let milestonePaidAmount = 0;
      for (const m of invoice.milestones) {
        if ((m.status || "").toLowerCase() === "paid") {
          milestonePaidAmount += m.amount || 0;
        }
        // no need to check partial amount as if milestone is fully paid then only considered
      }

      customer.prevUnpaid = Math.max(0, customer.prevUnpaid - 1);
      customer.totalUdhar = Math.max(0, customer.totalUdhar - (invoice.total || 0));



      const deduction = milestonePaidAmount + (invoice.totalReceived || 0);

      customer.totalPaid = Math.max(
        0,
        customer.totalPaid - Math.max(0, deduction)
      );

      const paymentMode = (invoice.paymentMode || "").toLowerCase();

      const amountReturn =
        paymentMode === "debt"
        ? Number(deduction || 0)
        : Number(invoice.total || 0);

      try {
        await reverseUdharOnInvoiceDelete(
          invoice.customerId,
          invoice.store_id,
          invoice.storeProfile_id,
          (invoice.total || 0),
          amountReturn,
          invoice.createdAt,
          paymentMode,
        );
      } catch (error) {
        logger.error("Unable to update udhar monthly", error);

        return res.status(500).json({
          success: "error",
          message: "Failed to update udhar monthly data",
        });
      }


      await customer.save({ session });

      // deleteFrequencyInvoiceData function call
      await deleteFrequencyInvoiceData(invoice._id, session);
      // delete milestones from MilestoneBucketA and MilestoneBucketB based on invoice id
      await deleteMilestoneFromBothBuckets(invoice._id, session);
    }

    // 🔄 Restore product quantities
    for (const item of invoice.products) {
      const product = await Product.findById(item.productId).session(session);
      if (!product) throw new Error(`Product not found: ${item.productId}`);

      // Save product history
      await ProductHistory.create([{
        product_id: product._id,
        changes: {
          before: { ...product.toObject() },
          after: { ...product.toObject(), quantity: product.quantity + item.qty },
        },
        store_id: product.store_id,
        storeProfile_id: product.storeProfile_id,
        action: "invoice_deleted",
        returned_quantity: item.qty,
      }], { session });

      // Update quantity
      product.quantity += item.qty;
      await product.save({ session });
    }

    // 💸 Payment History Delete + Amount Calculation
    const { totalAmount, todayAmount } = await deletePaymentHistory(invoice, session);

    // 🏪 Update Store Profile Collections
    const storeProfile = await Profile.findById(invoice.storeProfile_id).session(session);

    if (storeProfile) {
      storeProfile.today_collection = Math.max(0, storeProfile.today_collection - todayAmount);
      storeProfile.total_collection = Math.max(0, storeProfile.total_collection - totalAmount);
      await storeProfile.save({ session });
    }

    // 💾 Save invoice to deleted invoices collection before deleting
    const invoiceData = invoice.toObject();
    await DeletedInvoice.create([{
      ...invoiceData,
      originalInvoiceId: invoice._id,
      originalCreatedAt: invoice.createdAt,
      originalUpdatedAt: invoice.updatedAt,
      deletedAt: moment().tz("Asia/Kolkata").toDate(),
    }], { session });

    // ❌ Delete invoice
    await Invoice.findByIdAndDelete(id).session(session);

    // ✅ Commit transaction
    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      status: "success",
      message: "Invoice deleted successfully, stock restored, payment history cleared.",
    });

  } catch (error) {
    logger.error("Unable to delete invoice", error);

    await session.abortTransaction();
    session.endSession();

    return res.status(500).json({
      status: "error",
      message: "Failed to delete invoice. Transaction rolled back.",
      error: error.message,
    });
  }
};

//filter based on due date

// const filterInvoices = async (req, res) => {
//   try {
//     const { filterType } = req.query; // filterType: overdue, dueSoon, paid, thisWeek

//     // Get today's date in IST
//     const today = moment().tz("Asia/Kolkata").startOf("day");
//     const startOfWeek = moment(today).startOf("week");
//     const endOfWeek = moment(today).endOf("week");
//     const threeDaysFromNow = moment(today).add(6, "days").endOf("day");

//     let matchCondition = {};

//     switch (filterType) {
//       case "overdue":
//         matchCondition = {
//           "milestones.dueDate": { $lt: today.toDate() },
//           "milestones.status": { $ne: "Paid" },
//         };
//         break;

//       case "dueSoon":
//         matchCondition = {
//           "milestones.dueDate": {
//             $gte: today.toDate(),
//             $lte: threeDaysFromNow.toDate(),
//           },
//           "milestones.status": { $ne: "Paid" },
//         };
//         break;

//       case "paid":
//         matchCondition = {
//           $or: [{ "milestones.status": "Paid" }, { paymentStatus: "Paid" }],
//         };
//         break;

//       case "thisWeek":
//         matchCondition = {
//           "milestones.dueDate": {
//             $gte: startOfWeek.toDate(),
//             $lte: endOfWeek.toDate(),
//           },
//         };
//         break;

//       default:
//         return res.status(400).json({ error: "Invalid filter type" });
//     }

//     const invoices = await Invoice.find(matchCondition);

//     res.status(200).json({
//       status: "success",
//       message: "Due Date Invoice fetched successfully",
//       count: invoices.length,
//       data: invoices,
//     });
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ error: "Server Error" });
//   }
// };

const filterInvoices = async (req, res) => {
  try {
    const { filterType } = req.query;

    const today = moment().tz("Asia/Kolkata").startOf("day");
    const startOfWeek = moment(today).startOf("week");
    const endOfWeek = moment(today).endOf("week");
    const threeDaysFromNow = moment(today).add(6, "days").endOf("day");

    let matchCondition = {store_id: req.store_id, storeProfile_id: req.storeProfile_id};
    switch (filterType) {
      case "overdue":
        matchCondition = {
          "milestones.dueDate": { $lt: today.toDate() },
          "milestones.status": { $not: /^Paid$/i },
        };
        break;
      case "dueSoon":
        matchCondition = {
          "milestones.dueDate": {
            $gte: today.toDate(),
            $lte: threeDaysFromNow.toDate(),
          },
          "milestones.status": { $not: /^Paid$/i },
        };
        break;
      case "paid":
        matchCondition = {
          $or: [{ "milestones.status": "Paid" }, { paymentStatus: "Paid" }],
        };
        break;
      case "thisWeek":
        matchCondition = {
          "milestones.dueDate": {
            $gte: startOfWeek.toDate(),
            $lte: endOfWeek.toDate(),
          },
        };
        break;
      default:
        matchCondition = {};
    }

    const invoices = await Invoice.find(matchCondition).lean();

    // Prepare rows from JSON
    const tableRows = [];

    invoices.forEach((invoice) => {
      const milestones = invoice.milestones || [];

      for (let index = 0; index < milestones.length; index++) {
        const milestone = milestones[index];
        const nextMilestone = milestones[index + 1] || null;

        // Skip paid milestones
        if (milestone.status && milestone.status.toLowerCase() === "paid") {
          continue;
        }

        // Push only the first unpaid milestone
        tableRows.push({
          invoiceId: invoice._id, // <-- Added invoice id
          customerName: invoice.name || "-",
          mobileNumber: invoice.phone || "-",
          pendingAmount: milestone.amount || 0,
          dueDate: milestone.dueDate
            ? moment(milestone.dueDate).format("DD MMM YYYY")
            : "-",
          nextMilestone: nextMilestone
            ? {
              amount: nextMilestone.amount,
              dueDate: moment(nextMilestone.dueDate).format("DD MMM"),
            }
            : null,
          status:
            milestone.status?.toLowerCase() === "paid"
              ? "Paid"
              : filterType
                ? filterType.charAt(0).toUpperCase() +
                filterType.slice(1).toLowerCase()
                : "All",
        });

        break; // stop after first unpaid milestone
      }
    });

    res.status(200).json({
      success: true,
      filterType: filterType || "all",
      invoices: tableRows,
    });
  } catch (error) {
    logger.error("Unable to export invoices data", error);
    res.status(500).json({ error: "Failed to export invoices data" });
  }
};

// const findSequenceValue = async (req, res) => {
//   // const { storeProfile_id } = req.params;
//   // if (!storeProfile_id) {
//   //   return res.status(400).json({
//   //     success: false,
//   //     message: "storeProfile_id is required",
//   //   });
//   // }

//   const sequenceDocument = await InvoiceCounter.find();
//   return sequenceDocument;
// };

// Find Invoice by ID


const findSequenceValue = async (req, res) => {
  try {
     
   

    const findSequenceValue = await InvoiceCounter.findOne({ storeProfile_id: req.storeProfile_id });

    if (!findSequenceValue) {
      return res
        .status(404)
        .json({ status: "error", message: "storeProfile_id not found" });
    }
    const padded = String(findSequenceValue.seq).padStart(8, "0");
    const Nextpadded = String(findSequenceValue.seq + 1).padStart(8, "0");

    return res.status(200).json({ status: "success", lastInvoiceId: `INV-${padded}`, NextInvoiceId: `INV-${Nextpadded}` });
  } catch (error) {
    logger.error("Unable to find invoice sequence value", error);
    return res
      .status(500)
      .json({ status: "error", message: "Internal Server Error" });
  }
};

const exportInvoicesPDF = async (req, res) => {
  try {
    const { filterType } = req.query;

    const today = moment().tz("Asia/Kolkata").startOf("day");
    const startOfWeek = moment(today).startOf("week");
    const endOfWeek = moment(today).endOf("week");
    const threeDaysFromNow = moment(today).add(6, "days").endOf("day");

    let matchCondition = {store_id: req.store_id, storeProfile_id: req.storeProfile_id};
    switch (filterType) {
      case "overdue":
        matchCondition = {
          "milestones.dueDate": { $lt: today.toDate() },
          "milestones.status": { $not: /^Paid$/i },
        };
        break;
      case "dueSoon":
        matchCondition = {
          "milestones.dueDate": {
            $gte: today.toDate(),
            $lte: threeDaysFromNow.toDate(),
          },
          "milestones.status": { $not: /^Paid$/i },
        };
        break;
      case "paid":
        matchCondition = {
          $or: [{ "milestones.status": "Paid" }, { paymentStatus: "Paid" }],
        };
        break;
      case "thisWeek":
        matchCondition = {
          "milestones.dueDate": {
            $gte: startOfWeek.toDate(),
            $lte: endOfWeek.toDate(),
          },
        };
        break;
      default:
        matchCondition = {};
    }

    const invoices = await Invoice.find(matchCondition).lean();

    // Create PDF
    const doc = new PDFDocument({ margin: 30, size: "A4" });
    res.setHeader("Content-Disposition", 'attachment; filename="invoices.pdf"');
    res.setHeader("Content-Type", "application/pdf");
    doc.pipe(res);

    // Title
    doc.fontSize(18).text("Invoices Report", { align: "center" });
    doc.moveDown();

    // Prepare table rows from JSON
    const tableRows = [];

    invoices.forEach((invoice) => {
      const milestones = invoice.milestones || [];

      for (let index = 0; index < milestones.length; index++) {
        const milestone = milestones[index];
        const nextMilestone = milestones[index + 1] || null;

        // Skip paid milestones
        if (milestone.status && milestone.status.toLowerCase() === "paid") {
          continue;
        }

        // Push only the first unpaid milestone
        tableRows.push([
          invoice.name || "-",
          invoice.phone || "-",
          `Rs. ${milestone.amount || 0}`,
          milestone.dueDate
            ? moment(milestone.dueDate).format("DD MMM YYYY")
            : "-",
          nextMilestone
            ? `Rs. ${nextMilestone.amount} by ${moment(
              nextMilestone.dueDate
            ).format("DD MMM")}`
            : "-",
          milestone.status?.toLowerCase() === "paid"
            ? "Paid"
            : filterType
              ? filterType.charAt(0).toUpperCase() +
              filterType.slice(1).toLowerCase()
              : "All",
        ]);

        break; // stop after first unpaid milestone
      }
    });

    // Table definition
    const table = {
      headers: [
        "Customer Name",
        "Mobile Number",
        "Pending Amount",
        "Due Date",
        "Next Milestone",
        "Status",
      ],
      rows: tableRows,
    };

    // Render table with styling
    await doc.table(table, {
      prepareHeader: () => doc.font("Helvetica-Bold").fontSize(12),
      prepareRow: (row, i) => doc.font("Helvetica").fontSize(10),
      padding: 5,
      columnSpacing: 5,
      width: 520,
    });

    doc.end();
  } catch (error) {
    logger.error("Unable to export invoices to PDF", error);
    res.status(500).json({ error: "Failed to export PDF" });
  }
};


// Dashboard Export
const dashboardExport = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    if (!common.isValidObjectId(store_id) || !common.isValidObjectId(storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }
    // Define the match condition based on filterType
    let matchCondition = {};

    // Get year & month from query params (or body/params depending on your design)
    const { year, month } = req.query; // e.g. ?year=2025&month=2

    if (!year || !month) {
      return res.status(400).json({
        success: false,
        message: "Please provide both year and month in query parameters",
      });
    }

    // Ensure numeric values
    const yearNum = parseInt(year);
    const monthNum = parseInt(month);

    // Get start and end of that month
    const startOfMonth = moment(`${yearNum}-${monthNum}`, "YYYY-M")
      .startOf("month")
      .toDate();

    const endOfMonth = moment(`${yearNum}-${monthNum}`, "YYYY-M")
      .endOf("month")
      .toDate();

    matchCondition = {
      createdAt: { $gte: startOfMonth, $lte: endOfMonth },
      store_id,
      storeProfile_id,
    };

    const invoices = await Invoice.find(matchCondition).lean();
    let totalSum = 0;
    let paidSum = 0;
    let pendingSum = 0;
    let purchaseArr = [];
    let collectionArr = [];

    invoices.map((invoice) => {
      totalSum += invoice.total || 0;
      const status = invoice.paymentMode;
      let checkPaid = true;

      if (status && status.toLowerCase() === "cash") {
        paidSum += invoice.total || 0;
      } else if (status && status.toLowerCase() === "debt") {
        paidSum += invoice.totalReceived || 0;
        const milestones = invoice.milestones || [];
        if (!milestones || milestones.length === 0) {
          res
            .status(404)
            .json({ status: "error", message: "Milestones not found" });
        }
        milestones.forEach((milestone) => {
          if (milestone.status && milestone.status.toLowerCase() === "paid") {
            paidSum += milestone.amount || 0;
          }
          if (milestone.status && milestone.status.toLowerCase() !== "paid") {
            pendingSum += milestone.amount || 0;
            checkPaid = false;
          }
          if (milestone.status && milestone.status.toLowerCase() !== "paid") {
            collectionArr.push({
              ClientName: invoice.name || "Unknown",
              collectionDueDate: milestone.dueDate
                ? moment(milestone.dueDate).format("DD MMM YYYY")
                : "N/A",
              collectionTotalAmount: milestone.amount || 0,
              clientPhone: invoice.phone || "N/A",
              collectionType: "collection",
              status: milestone.status ? milestone.status : "N/A",
              id: invoice._id,
            });
          }
        });
      }

      purchaseArr.push({
        purchaseDate: moment(invoice.createdAt).format("DD MMM YYYY"),
        purchaseType: "purchase",
        purchaseTotalAmount: invoice.total || 0,
        purchaseInvoiceNumber: invoice.invoiceId,
        purchaseStatus: checkPaid ? "Paid" : "Pending",
      });
    });
    res.status(200).json({
      status: "success",
      message: "Dashboard data fetched successfully",
      totalInvoice: invoices.length,
      totalSum: totalSum,
      paidSum: paidSum,
      pendingSum: pendingSum,
      purchaseArrlength: purchaseArr.length,
      purchaseArr: purchaseArr,
      collectionArrlength: collectionArr.length,
      collectionArr: collectionArr,
      data: invoices,
    });
  } catch (error) {
    logger.error("Unable to export dashboard data", error);
    res.status(500).json({ status: "error", message: "Internal Server Error" });
  }
};

// ✅ Update Low Stock Alert
const updateLowStockAlert = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    const { productId, updateData } = req.body;

    if (!common.isValidObjectId(store_id) || !common.isValidObjectId(storeProfile_id) || !common.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: "Invalid store ID, store profile ID or product ID" });
    }

    const alert = await Lowstock.findOneAndUpdate(
      { store_id: store_id, storeProfile_id: storeProfile_id, productId: productId },
      { $set: updateData }, // updateData should be an object like { markAsRead: true, leftProductQty: 5 }
      { new: true } // return updated document
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Low stock alert not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Low stock alert updated successfully",
      data: alert,
    });
  } catch (error) {
    logger.error("Unable to update low stock alert", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

// payment history functions
const paymentHistory = async (req, res) => {
  try {

    const { id } = req.params;

    const paymentHistories = await paymentHistoryConsistency.find({ invoice_id: id }).sort({ createdAt: -1 });
    return res.status(200).json({
      status: "success",
      message: "Payment Histories fetched successfully",
      data: paymentHistories,
    });
  } catch (error) {
    logger.error("Unable to fetch payment histories", error);
    return res.status(500).json({
      status: "error",
      message: "Internal Server Error",
      error: error.message,
    });
  }
};


// payment history functions
const AllTransaction = async (req, res) => {
  try {
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    if (!common.isValidObjectId(store_id) || !common.isValidObjectId(storeProfile_id)) {
      return res.status(400).json({ success: false, message: "Invalid store ID or store profile ID" });
    }

    const {
      sortOrder = "desc",
      page = 1,
      limit = 10,
      customerName,
      paymentStatus,
      invoiceId,
      startDate,
      endDate,
    } = req.query;

    const skip = (page - 1) * limit;

    // -----------------------------
    // BASE FILTER
    // -----------------------------
    let filter = {
      store_id: req.store_id,
      storeProfile_id: req.storeProfile_id,
    };

    if (customerName) {
      filter.name = { $regex: customerName, $options: "iu" };
    }

    if (invoiceId) {
      filter.invoiceId = { $regex: invoiceId, $options: "i" };
    }





    // -----------------------------
    // FETCH INVOICES
    // -----------------------------
    const invoices = await Invoice.find(filter)
      .select("_id invoiceId name milestones totalReceived paymentMode createdAt")
      .sort({ createdAt: sortOrder === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // -----------------------------
    // INJECT INITIAL PAYMENT MILESTONE
    // -----------------------------
    const updatedInvoices = invoices
      .map((inv) => {
        let milestones = [...inv.milestones];

        if (inv.totalReceived && inv.totalReceived > 0) {  
           milestones.unshift({
              milestoneName: "Initial Payment",
              amount: inv.totalReceived,
              paymentMode: inv.paymentMode,
              dueDate: "",
              submittedDate: inv.createdAt,
              status: "Paid",
              counted: true,
            });         
        }

        if (paymentStatus || (startDate && endDate)) {
          milestones = milestones.filter((m) => {
            const matchStatus = paymentStatus
              ? m.status?.toLowerCase() === paymentStatus.toLowerCase()
              : true;

            const matchDate = (() => {
              if (!startDate || !endDate) return true;

              const start = new Date(startDate);
              start.setHours(0, 0, 0, 0);

              const end = new Date(endDate);
              end.setHours(23, 59, 59, 999);

              const due = new Date(m.dueDate);

              return due >= start && due <= end;
            })();
            return matchStatus && matchDate;
          });
        }

        return { ...inv._doc, milestones };
      })
      // 👉 object tabhi rakho jab milestone > 0
      .filter((inv) => inv.milestones.length > 0);


    // -----------------------------
    // TOTAL COUNT (without skip/limit)
    // -----------------------------
    const total = await Invoice.countDocuments(filter);
    if (updatedInvoices.length === 0) {
      return res.json({
        status: false,
        total: 0,
        page: Number(page),
        limit: Number(limit),
        data: [],
      });
    }


    res.json({
      status: true,
      total,
      page: Number(page),
      limit: Number(limit),
      data: updatedInvoices,
    });
  } catch (err) {
    logger.error("Unable to fetch all transactions", err);
    res.status(500).json({ status: false, msg: "Server Error" });
  }
};




module.exports = {
  createInvoice,
  updateInvoice,
  deleteInvoice,
  findInvoiceById,
  getAllInvoices,
  getAllInvoicesOfCustomer,
  paidMilestones,
  filterInvoices,
  findSequenceValue,
  exportInvoicesPDF,
  dashboardExport,
  updateLowStockAlert,
  paymentHistory,
  AllTransaction,
  updatePartialAmount,
  deletePartialAmount,
};
