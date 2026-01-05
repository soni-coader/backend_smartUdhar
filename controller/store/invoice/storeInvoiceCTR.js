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

const createInvoice = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const invoiceData = req.body;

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


    // ✅ 4. Generate Credit Score if paymentMode is cash
    let currentDate = moment().tz("Asia/Kolkata").toDate();
    let amount = invoiceData.totalReceived || 0;
    let note = "partial";
    if (newInvoice.paymentMode === "cash") {
      amount = invoiceData.total || 0;
      note = "cash";
    }
    let currentPayment = calculateGroup01(currentDate, currentDate);
    let PurchasHistory = await PaymentHistoryGroup02(newInvoice.customerId);
    let PaymentReminder = PaymentReminderGroup03();
    let VendorAdjustment = VenderAjustmentGroup04();

    let totalCreditScore =
      currentPayment + PurchasHistory + PaymentReminder + VendorAdjustment;

    await savePaymentHistory(
      newInvoice._id,
      invoiceData.customerId,
      currentDate,
      currentDate,
      1,
      currentPayment,
      PurchasHistory,
      PaymentReminder,
      VendorAdjustment,
      totalCreditScore,
      amount,
      note,
      invoiceData.store_id,
      invoiceData.storeProfile_id,
      session
    );

    // for smart score update
    if (newInvoice.paymentMode.toLowerCase() === "debt") {
      CustomerDetails.prevUnpaid += 1;
      CustomerDetails.totalUdhar += invoiceData.dueBalance || 0;
      CustomerDetails.totalPaid += invoiceData.totalReceived || 0;

      // check current month is different than month comming from CustomerDetails.recentUpdatedTrxDate
      const recentDate = moment(CustomerDetails.recentUpdatedTrxDate);
      const currentMoment = moment().tz("Asia/Kolkata");
      if (
        !CustomerDetails.recentUpdatedTrxDate ||
        recentDate.month() !== currentMoment.month() ||
        recentDate.year() !== currentMoment.year()
      ) {
        CustomerDetails.durationConsistency += 1;
      }
      CustomerDetails.recentUpdatedTrxDate = currentMoment.format("YYYY-MM-DD");


      // save unpaid milestones into MilestoneBucketB model and MilestoneBucketA model based on due date of milestone
      // if due date is today date and furthur upcoming date then save into MilestoneBucketB else check status is not paid then save into MilestoneBucketA if status is paid then give error as previois date cannot be paid
      const milestones = invoiceData.milestones || [];
      const todayMoment = moment().tz("Asia/Kolkata").startOf("day");

      for (const m of milestones) {
        const status = (m.status || "").toLowerCase();
        const dueDateMoment = moment(m.dueDate, "YYYY-MM-DD");

        // Business rule: past-date milestones cannot be paid
        if (status === "paid" && dueDateMoment.isBefore(todayMoment)) {
          throw new Error("Past due milestone cannot be marked as paid");
        }

        if (status !== "paid") {
          const payload = {
            milestoneId: m._id,
            amount: m.amount,
            invoiceStatusType: "unpaid",
            dueDate: m.dueDate,
            counted: false,
            customer_id: invoiceData.customerId,
            store_id: invoiceData.store_id,
            storeProfile_id: invoiceData.storeProfile_id,
          };

          if (dueDateMoment.isSameOrAfter(todayMoment)) {
            await MilestoneBucketB.create([payload], { session });
          } else {
            await MilestoneBucketA.create([payload], { session });
          }
        }
      }
    }


      CustomerDetails.prevInvoiceDate = moment().tz("Asia/Kolkata").format("YYYY-MM-DD");
      // ✅ Update Customer's credit score
      CustomerDetails.creditScore = totalCreditScore;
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
      console.error("Create Invoice Error:", error);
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
      const { store_id, storeProfile_id } = req.params;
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
      console.error("Fetch Invoices Error:", error);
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

      // Step 1: Get old invoice data
      const oldInvoice = await Invoice.findById(invoiceId);
      if (!oldInvoice) {
        return res.status(404).json({
          status: "error",
          message: "Invoice not found",
        });
      }

      const oldProducts = oldInvoice.products || [];
      const newProducts = req.body.products || [];

      // Step 2: Create maps for quick lookup
      const oldMap_Product = new Map(oldProducts.map(p => [String(p.productId), p]));
      const newMap = new Map(newProducts.map(p => [String(p.productId), p]));

      // Step 3: Iterate through new products (added/updated)
      for (const newProd of newProducts) {
        const productId = String(newProd.productId);
        const oldProd = oldMap_Product.get(productId);

        // Fetch product data from DB
        const product = await Product.findById(productId).session(session);
        if (!product) {
          console.warn(`⚠️ Product ${productId} not found in DB. Skipping.`);
          continue;
        }

        const beforeState = { ...product.toObject() };

        if (!oldProd) {
          // 🆕 New product added in invoice
          product.quantity -= newProd.qty;
          await product.save({ session });
        } else {
          // Compare old & new quantities
          const oldQty = oldProd.qty;
          const newQty = newProd.qty;

          if (newQty < oldQty) {
            // 🟩 Return stock (increase)
            const diff = oldQty - newQty;
            product.quantity += diff;
            await product.save({ session });
          } else if (newQty > oldQty) {
            // 🟥 Subtract stock (decrease)
            const diff = newQty - oldQty;
            product.quantity -= diff;
            await product.save({ session });
          }
        }

        // ✅ Log changes only if quantity actually changed
        const updatedProduct = await Product.findById(productId).session(session);
        if (beforeState.quantity !== updatedProduct.quantity) {
          await ProductHistory.create(
            [
              {
                product_id: productId,
                changes: {
                  before: beforeState,
                  after: updatedProduct.toObject(),
                },
                store_id: updatedProduct.store_id,
                storeProfile_id: updatedProduct.storeProfile_id,
                action: "invoice_update",
                returned_quantity: newProd.qty,
              },
            ],
            { session }
          );
        }
      }

      // Step 4: Handle removed products (old but not in new)
      for (const oldProd of oldProducts) {
        const productId = String(oldProd.productId);
        if (!newMap.has(productId)) {
          const product = await Product.findById(productId).session(session);
          if (product) {
            const beforeState = { ...product.toObject() };
            product.quantity += oldProd.qty;
            await product.save({ session });

            const updatedProduct = await Product.findById(productId).session(session);
            await ProductHistory.create(
              [
                {
                  product_id: productId,
                  changes: {
                    before: beforeState,
                    after: updatedProduct.toObject(),
                  },
                  store_id: updatedProduct.store_id,
                  storeProfile_id: updatedProduct.storeProfile_id,
                  action: "invoice_update_removed_product",
                  returned_quantity: oldProd.qty,
                },
              ],
              { session }
            );
          }
        }
      }

      //Design Strategy (before code)
      // oldMilestones → DB state (source of truth)
      // newMilestones → Client intent
      // _id missing → CREATE
      // `_id present but missing in new** → DELETE
      // `_id present + field change** → UPDATE
      // Paid / Partially paid milestones are immutable & non-deletable             
      //Step 5: Check any milestone is  partailly paid then it should not be removed and only that milestone details can not be changed
      // const oldMilestones = oldInvoice.milestones || [];
      // const newMilestones = req.body.milestones || [];

      // for (const oldM of oldMilestones) {
      //   const isPaid =
      //     (oldM.status || "").toLowerCase() === "paid" ||
      //     (oldM.partialAmount?.length > 0);

      //   if (!isPaid) continue; // ✅ unpaid milestones are free

      //   const newM = newMilestones.find(
      //     m => m._id && String(m._id) === String(oldM._id)
      //   );

      //   // ❌ Paid milestone cannot be deleted
      //   if (!newM) {
      //     return res.status(400).json({
      //       status: "error",
      //       message: `Paid milestone "${oldM.milestoneName}" cannot be removed`
      //     });
      //   }

      //   // ❌ Paid milestone cannot be modified
      //   const lockedFields = ["milestoneName", "amount", "paymentMode", "dueDate", "status"];

      //   const modified = lockedFields.some(
      //     field => String(oldM[field]) !== String(newM[field])
      //   );

      //   if (modified) {
      //     return res.status(400).json({
      //       status: "error",
      //       message: `Paid milestone "${oldM.milestoneName}" cannot be modified`
      //     });
      //   }
      // }

      

      // Step 6: Update invoice data
      
      const oldMilestones = oldInvoice.milestones || [];
     const newMilestones = req.body.milestones || [];

      // Map old milestones for O(1) lookup
      const oldMap = new Map(
        oldMilestones.map(m => [String(m._id), m])
      );

      const created = [];
      const updated = [];
      const deleted = [];

      const LOCKED_FIELDS = [
        "milestoneName",
        "amount",
        "paymentMode",
        "dueDate",
        "status",
      ];


        // ---------- PROCESS NEW / UPDATED MILESTONES ----------
        for (const newM of newMilestones) {

          // 🆕 CREATE
          if (!newM._id) {
            created.push(newM);
            continue;
          }

          const oldM = oldMap.get(String(newM._id));

          if (!oldM) {
            return res.status(400).json({
              status: "error",
              message: "Invalid milestone reference. Milestone does not exist.",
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
            // 🔄 Unpaid → allow update
            const isUpdated = Object.keys(newM).some(key => {
              if (key === "_id") return false;
              return String(newM[key]) !== String(oldM[key]);
            });

            if (isUpdated) {
              updated.push({
                before: oldM,
                after: newM,
              });
            }
          }

          oldMap.delete(String(newM._id));
        }

        // ---------- DELETE CHECK ----------
        for (const [, oldM] of oldMap) {
          const isPaid =
            (oldM.status || "").toLowerCase() === "paid" ||
            (oldM.partialAmount?.length > 0);

          if (isPaid) {
            return res.status(400).json({
              status: "error",
              message: `Paid milestone "${oldM.milestoneName}" cannot be removed`,
            });
          }

          deleted.push(oldM);
        }

      
      const updatedInvoice = await Invoice.findByIdAndUpdate(
        invoiceId,
        { ...req.body, updatedAt: new Date() },
        { new: true, session }
      );

      await session.commitTransaction();
      session.endSession();

      return res.status(200).json({
        status: "success",
        message: "Invoice updated successfully and stock adjusted",
        data: updatedInvoice,
      });

    } catch (error) {
      await session.abortTransaction();
      session.endSession();
      console.error("Update Invoice Error:", error);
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
      const store_id = req.params.store_id;
      const storeProfile_id = req.params.storeProfile_id;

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
      console.error("Fetch Customer Invoices Error:", error);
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
      const { milestones } = req.body;

      // --- Validation ---
      if (!_id) {
        return res.status(400).json({
          success: false,
          message: "Invoice ID is required",
        });
      }

      if (!Array.isArray(milestones)) {
        return res.status(400).json({
          success: false,
          message: "Milestones must be an array",
        });
      }

      for (const m of milestones) {
        if (!m.status) {
          return res.status(400).json({
            success: false,
            message: "Each milestone must have a status",
          });
        }
        if (typeof m.amount !== "number") {
          return res.status(400).json({
            success: false,
            message: "Each milestone must have a numeric amount",
          });
        }
      }

      // --- Find the invoice ---
      const updatedInvoice = await Invoice.findById(_id);
      if (!updatedInvoice) {
        return res.status(404).json({
          success: false,
          message: "Invoice not found",
        });
      }

      // --- Data mismatch detection (prevent unauthorized data tampering) ---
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
              (oldVal instanceof Date ||
                new Date(oldVal).toString() !== "Invalid Date") &&
              (newVal instanceof Date ||
                new Date(newVal).toString() !== "Invalid Date")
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

      // --- Sequential milestone payment rule ---
      for (let i = 0; i < milestones.length; i++) {
        if (milestones[i].status.toLowerCase() === "paid") {
          // If previous milestone exists and is NOT paid, block this
          if (i > 0 && milestones[i - 1].status.toLowerCase() !== "paid") {
            return res.status(400).json({
              success: false,
              message: `Milestone ${i + 1
                } cannot be marked as paid before milestone ${i}`,
            });
          }
        }
      }

      //I will get index of last paid milestone
      const lastPaidIndex = milestones
        .map((m) => m.status.toLowerCase())
        .lastIndexOf("paid");


      // --- Update milestones ---
      updatedInvoice.milestones = milestones;
      updatedInvoice.updatedAt = new Date();

      // ✅ Check if ALL milestones are paid
      const allPaid = milestones.every(
        (m) => m.status.toLowerCase() === "paid"
      );

      // ✅ Only when paymentMode is "debt" and last milestone is paid → mark full invoice as paid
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
      }

      await updatedInvoice.save();

      // ✅ Debt recovery logic
      if (updatedInvoice.paymentMode === "debt") {
        const paidMilestonesList = updatedInvoice.milestones.filter(
          (m) => String(m.status).toLowerCase() === "paid" && !m.counted
        );

        if (paidMilestonesList.length > 0) {
          const storeProfile = await Profile.findById(
            updatedInvoice.storeProfile_id
          );

          if (storeProfile) {
            const today = moment().tz("Asia/Kolkata").startOf("day");

            if (
              !storeProfile.last_reset ||
              moment(storeProfile.last_reset).isBefore(today)
            ) {
              storeProfile.today_collection = 0;
              storeProfile.last_reset = today.toDate();
            }

            const paidAmount = paidMilestonesList.reduce(
              (sum, m) => sum + (m.amount || 0),
              0
            );

            storeProfile.today_collection += paidAmount;
            storeProfile.total_collection += paidAmount;

            await storeProfile.save();
          }

          // Update customer credit score for each paid milestone


          for (const m of updatedInvoice.milestones) {
            if (String(m.status || "").toLowerCase() === "paid" && !m.counted) {
              let currentDate = moment().tz("Asia/Kolkata").toDate();
              m.counted = true;
              m.submittedDate = currentDate;


              if (updatedInvoice.paymentMode === "debt") {
                let amount = m.amount || 0;
                let note = "debt";
                let currentPayment = calculateGroup01(m.dueDate, currentDate);
                let PurchasHistory = await PaymentHistoryGroup02(
                  updatedInvoice.customerId
                );
                let PaymentReminder = PaymentReminderGroup03();
                let VendorAdjustment = VenderAjustmentGroup04();

                let totalCreditScore =
                  currentPayment +
                  PurchasHistory +
                  PaymentReminder +
                  VendorAdjustment;

                await savePaymentHistory(
                  updatedInvoice._id,
                  updatedInvoice.customerId,
                  m.dueDate,
                  currentDate,
                  1,
                  currentPayment,
                  PurchasHistory,
                  PaymentReminder,
                  VendorAdjustment,
                  totalCreditScore,
                  amount,
                  note,
                  updatedInvoice.store_id,
                  updatedInvoice.storeProfile_id,
                );

                // update customer score
                const CustomerDetails = await Customer.findById(
                  updatedInvoice.customerId
                );
                if (CustomerDetails) {
                  CustomerDetails.creditScore = totalCreditScore;
                  await CustomerDetails.save();
                }
              }
            }
          }

          await updatedInvoice.save();
        }
      }

      // --- Final response ---
      return res.status(200).json({
        success: true,
        message: "Milestones updated successfully",
        data: updatedInvoice,
      });
    } catch (error) {
      console.error("Update Milestones Error:", error);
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
      const _id = id;
      const invoice = await Invoice.findById({ _id });

      if (!invoice) {
        return res
          .status(404)
          .json({ status: "error", message: "Invoice not found" });
      }

      return res.status(200).json({ status: "success", data: invoice });
    } catch (error) {
      console.error("Find Invoice Error:", error);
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
      const invoice = await Invoice.findById(invoiceId);
      if (!invoice) {
        return res.status(404).json({
          status: "error",
          message: "Invoice not found",
        });
      }
      const { milestoneId, partialAmount } = req.body;

      const milestone = invoice.milestones.id(milestoneId);
      if (!milestone) return res.status(400).json({ message: "Invalid milestone ID" });

      const total = milestone.partialAmount.reduce((s, p) => s + p.amount, 0);
      console.log(total);
      console.log(total + partialAmount);
      console.log(milestone.amount);

      if (Number(total) + Number(partialAmount) > milestone.amount) throw Error("Exceeds amount");

      milestone.partialAmount.push({ amount: partialAmount });
      if (total + partialAmount === milestone.amount) milestone.status = "Paid";

      await invoice.save();

      return res.status(200).json({
        status: "success",
        message: "Partial amount updated successfully",
        data: invoice,
      });
    } catch (error) {
      console.error("Update Partial Amount Error:", error);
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
      const invoice = await Invoice.findById(invoiceId);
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
      console.error("Delete Partial Amount Error:", error);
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

      // 🧾 Fetch invoice
      const invoice = await Invoice.findById(id).session(session);
      if (!invoice) {
        await session.abortTransaction();
        session.endSession();
        return res.status(404).json({
          status: "error",
          message: "Invoice not found",
        });
      }

      // 🧍 Validate customer
      const customer = await Customer.findById(invoice.customerId).session(session);
      if (!customer) {
        await session.abortTransaction();
        session.endSession();
        return res.status(400).json({
          status: "error",
          message: "Customer does not exist",
        });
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
      const { totalAmount, todayAmount } = await deletePaymentHistory(invoice._id, session);

      // 🏪 Update Store Profile Collections
      const storeProfile = await Profile.findById(invoice.storeProfile_id).session(session);

      if (storeProfile) {
        storeProfile.today_collection = Math.max(0, storeProfile.today_collection - todayAmount);
        storeProfile.total_collection = Math.max(0, storeProfile.total_collection - totalAmount);

        await storeProfile.save({ session });
      }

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
      console.log("Delete Invoice Error:", error);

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

      let matchCondition = {};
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
      console.error(error);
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
      const { storeProfile_id } = req.params;
      if (!storeProfile_id) {
        return res.status(400).json({
          success: false,
          message: "storeProfile_id is required",
        });
      }
      console.log(storeProfile_id);

      const findSequenceValue = await InvoiceCounter.findOne({ storeProfile_id });

      if (!findSequenceValue) {
        return res
          .status(404)
          .json({ status: "error", message: "storeProfile_id not found" });
      }
      const padded = String(findSequenceValue.seq).padStart(8, "0");
      const Nextpadded = String(findSequenceValue.seq + 1).padStart(8, "0");

      return res.status(200).json({ status: "success", lastInvoiceId: `INV-${padded}`, NextInvoiceId: `INV-${Nextpadded}` });
    } catch (error) {
      console.error("Find Invoice Error:", error);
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

      let matchCondition = {};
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
      console.error(error);
      res.status(500).json({ error: "Failed to export PDF" });
    }
  };


  // Dashboard Export
  const dashboardExport = async (req, res) => {
    try {
      const store_id = req.params.store_id;
      const storeProfile_id = req.params.storeProfile_id;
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
      console.error("Dashboard Export Error:", error);
      res.status(500).json({ status: "error", message: "Internal Server Error" });
    }
  };

  // ✅ Update Low Stock Alert
  const updateLowStockAlert = async (req, res) => {
    try {
      const { store_id, storeProfile_id, productId, updateData } = req.body;

      if (!store_id || !storeProfile_id || !productId) {
        return res.status(400).json({
          success: false,
          message: "store_id, storeProfile_id and productId are required",
        });
      }

      const alert = await Lowstock.findOneAndUpdate(
        { store_id, storeProfile_id, productId },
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
      console.error("Error updating low stock alert:", error);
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
      console.error("Fetch Payment Histories Error:", error);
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
      const { store_id, storeProfile_id } = req.params;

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
        store_id,
        storeProfile_id,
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
            const alreadyAdded = milestones.some(
              (m) => m.milestoneName === "Initial Payment"
            );

            if (!alreadyAdded) {
              const now = new Date();

              milestones.unshift({
                milestoneName: "Initial Payment",
                amount: inv.totalReceived,
                paymentMode: inv.paymentMode,
                dueDate: now,
                submittedDate: now,
                status: "Paid",
                counted: true,
              });
            }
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
      console.log(err);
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
