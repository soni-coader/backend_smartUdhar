const moment = require("moment-timezone");
const MilestoneBucketB = require("../../../models/store/invoice/milestoneB");
const MilestoneBucketA = require("../../../models/store/invoice/milestoneA");
const InvoiceFrequency = require("../../../models/store/invoice/frequency");
const Customer = require("../../../models/store/customer/customer");
const Invoice = require("../../../models/store/invoice/invoice");
const SmartScoreSnapShot = require("../../../models/store/creditScore/smartScoreSnapShot");
const udharMonthly = require("../../../models/store/invoice/udharMonthly");
const ShopScoreSnapShot = require("../../../models/store/creditScore/shopScoreSnapShot");
const logger = require("../../../logger");
// import frequency table

// creating global object for smart score calculation

// timelyScore:	182
// frequencyScore:	74
// ratioScore:	55
//  durationScore:	45
// reviewScore:	50 

const SmartScoreSnapShotDefualtValues = {
  timelyScore: 135,
  frequencyScore: 60,
  ratioScore: 45,
  durationScore: 0,
  reviewScore: 30,
};

function getAnchoredFrame(date, anchorDay = 28) {
  const d = moment(date).tz("Asia/Kolkata").startOf("day");

  let start = d.clone().date(anchorDay);
  if (d.date() < anchorDay) {
    start = start.subtract(1, "month");
  }

  // Inclusive end date → last moment of previous day
  const end = start
    .clone()
    .add(1, "month")
    .subtract(1, "day")
    .endOf("day");

  return {
    frameId: `${start.format("YYYY-MM")}-${anchorDay}`,
    startDate: start.toDate(), // inclusive
    endDate: end.toDate(),     // inclusive
  };
}


//  this will work for global date selection
// score create date 28 jan 2026 then frame id will be 2026-01-28 
const baseMoment = moment().tz("Asia/Kolkata");

const nowFrameq = getAnchoredFrame(baseMoment.clone());
const nowFrame = getAnchoredFrame(baseMoment.clone().add(1, "month"));
// we want prev frame id and their starting and ending date
// now frame pass to below function and will return frameId 2025-12-28
// starting Date : 28-12-2025
// ending Date : 27-01-2026
const prevFrame = getAnchoredFrame(
  moment(nowFrame.startDate).subtract(1, "day")
);


// Bucket A carry only upaid milestones
// Bucket B carry all milestones


// save data in MilestoneBucketB
async function saveMilestoneBucketB(
  invoiceId,
  milestoneId,
  amount,
  invoiceStatusType,
  dueDate,
  submittedDate,
  counted = false,
  customer_id,
  store_id,
  storeProfile_id
) {
  const milestoneBucketB = new MilestoneBucketB({
    invoiceId,
    milestoneId,
    amount,
    invoiceStatusType,
    dueDate,
    submittedDate,
    counted,
    customer_id,
    store_id,
    storeProfile_id
  });
  return await milestoneBucketB.save();
}

// update in bucket B
async function upsertMilestoneBucketB(
  invoiceId,
  milestoneId,
  amount,
  invoiceStatusType,
  dueDate,
  submittedDate,
  counted = false,
  customer_id,
  store_id,
  storeProfile_id
) {
  return await MilestoneBucketB.findOneAndUpdate(
    { invoiceId, milestoneId },
    {
      $set: {
        amount,
        invoiceStatusType,
        dueDate,
        submittedDate,
        counted,
        customer_id,
        store_id,
        storeProfile_id
      }
    },
    { new: true, upsert: true }
  );
}


async function saveMilestoneBucketA(
  invoiceId,
  milestoneId,
  amount,
  invoiceStatusType,
  dueDate,
  submittedDate,
  counted = false,
  customer_id,
  store_id,
  storeProfile_id
) {
  const milestoneBucketA = new MilestoneBucketA({
    invoiceId,
    milestoneId,
    amount,
    invoiceStatusType,
    dueDate,
    submittedDate,
    counted,
    customer_id,
    store_id,
    storeProfile_id
  });
  return await milestoneBucketA.save();
}


// update mielstone in MilestoneBucketA 
async function upsertMilestoneBucketA(
  invoiceId,
  milestoneId,
  amount,
  invoiceStatusType,
  dueDate,
  submittedDate,
  counted = false,
  customer_id,
  store_id,
  storeProfile_id
) {
  return await MilestoneBucketA.findOneAndUpdate(
    { invoiceId, milestoneId },   // unique key
    {
      $set: {
        amount,
        invoiceStatusType,
        dueDate,
        submittedDate,
        counted,
        customer_id,
        store_id,
        storeProfile_id
      }
    },
    { new: true, upsert: true }
  );
}


// write function which will add data into saveMilestoneBucketB or saveMilestoneBucketA based on comping dueDate
async function addMilestoneToBuckets(
  invoiceId,
  milestoneId,
  amount,
  invoiceStatusType,
  dueDate,
  submittedDate,
  counted = false,
  customer_id,
  store_id,
  storeProfile_id
) {
  const currentDate = moment().toDate();
  const dueDateObj = moment(dueDate).toDate();
  // if date is past due date, add to bucketA else bucketB
  if (dueDateObj < currentDate) {
    // add to bucketA
    return await saveMilestoneBucketA(
      invoiceId,
      milestoneId,
      amount,
      invoiceStatusType,
      dueDate,
      submittedDate,
      counted,
      customer_id,
      store_id,
      storeProfile_id
    );
  } else {
    // add to bucketB
    return await saveMilestoneBucketB(
      invoiceId,
      milestoneId,
      amount,
      invoiceStatusType,
      dueDate,
      submittedDate,
      counted,
      customer_id,
      store_id,
      storeProfile_id
    );
  }
}

async function addOrUpdateMilestoneToBuckets(
  invoiceId,
  milestoneId,
  amount,
  invoiceStatusType,
  dueDate,
  submittedDate,
  counted = false,
  customer_id,
  store_id,
  storeProfile_id
) {
  const currentDate = moment().startOf('day').toDate();
  const dueDateObj = moment(dueDate).startOf('day').toDate();

  if (dueDateObj < currentDate) {
    // Past due → Bucket A

    // Remove from Bucket B if exists
    await MilestoneBucketB.deleteOne({ invoiceId, milestoneId });

    return await upsertMilestoneBucketA(
      invoiceId,
      milestoneId,
      amount,
      invoiceStatusType,
      dueDate,
      submittedDate,
      counted,
      customer_id,
      store_id,
      storeProfile_id
    );
  } else {
    // Today or future → Bucket B

    // Remove from Bucket A if exists
    await MilestoneBucketA.deleteOne({ invoiceId, milestoneId });

    return await upsertMilestoneBucketB(
      invoiceId,
      milestoneId,
      amount,
      invoiceStatusType,
      dueDate,
      submittedDate,
      counted,
      customer_id,
      store_id,
      storeProfile_id
    );
  }
}


async function deleteMilestoneFromBuckets(invoiceId, milestoneId, dueDate) {
  const currentDate = moment().startOf('day').toDate();
  const dueDateObj = moment(dueDate).startOf('day').toDate();

  if (dueDateObj < currentDate) {
    // Past due → Bucket A
    const result = await MilestoneBucketA.deleteOne({ invoiceId, milestoneId });
    return { bucket: 'A', deletedCount: result.deletedCount };
  } else {
    // Today or future → Bucket B
    const result = await MilestoneBucketB.deleteOne({ invoiceId, milestoneId });
    return { bucket: 'B', deletedCount: result.deletedCount };
  }
}


// delete milestone from both buckets using only invoiceId
async function deleteMilestoneFromBothBuckets(invoiceId) {
  await MilestoneBucketA.deleteMany({ invoiceId });
  await MilestoneBucketB.deleteMany({ invoiceId });
}


// Delete data from frequency invoice table
async function deleteFrequencyInvoiceData(invoiceId) {
  await InvoiceFrequency.deleteMany({ invoice_id: invoiceId });
}


// create frequency invoice_id, 
// prevUnpaidInvoiceCNT 
// gapBetweenInvoice

async function createFrequencyInvoiceData(
  invoiceId,
  prevUnpaidInvoiceCNT,
  gapBetweenInvoice,
  customer_id,
  store_id,
  storeProfile_id
) {
  // Your logic to create frequency invoice data
  const frequencyData = new InvoiceFrequency({
    invoice_id: invoiceId,
    prevUnpaidInvoiceCNT,
    gapBetweenInvoice,
    customer_id,
    store_id,
    storeProfile_id
  });
  return await frequencyData.save();
}




// customer table operations prevUnpaid prevInvoiceDate totalUdhar TotalPaid recentUpdatedTrxDate durationConsistency vendorScore 

// when invoice is created/updated/paid, update customer credit data accordingly
async function updateCustomerCreditData(customerId, data = {}) {
  const updateFields = {};

  if (data.prevUnpaid !== undefined)
    updateFields.prevUnpaid = data.prevUnpaid;

  if (data.prevInvoiceDate !== undefined)
    updateFields.prevInvoiceDate = data.prevInvoiceDate;

  if (data.totalUdhar !== undefined)
    updateFields.totalUdhar = data.totalUdhar;

  if (data.totalPaid !== undefined)
    updateFields.totalPaid = data.totalPaid;

  if (data.recentUpdatedTrxDate !== undefined)
    updateFields.recentUpdatedTrxDate = data.recentUpdatedTrxDate;



  if (data.vendorScore !== undefined)
    updateFields.vendorScore = data.vendorScore;

  // nothing to update
  if (Object.keys(updateFields).length === 0) return null;

  return await Customer.findByIdAndUpdate(
    customerId,
    { $set: updateFields },
    { new: true }
  );
}



// Now rollback above Database operations if needed
// -------------- bucketB operations ----------------
// Remove milestoneBucketB by invoiceId and milestoneId
// remove only one milestone at a time
async function rollbackMilestoneBucketB(invoiceId, milestoneId) {
  return await MilestoneBucketB.findOneAndDelete({ invoiceId, milestoneId });
}

// remove all milestoneBucketB by invoiceId
async function rollbackAllMilestoneBucketB(invoiceId) {
  return await MilestoneBucketB.deleteMany({ invoiceId });
}

// -------------- bucketA operations ----------------

// remove milestone from bucketA by invoiceId and milestoneId
async function rollbackMilestoneBucketA(invoiceId, milestoneId) {
  return await MilestoneBucketA.findOneAndDelete({ invoiceId, milestoneId });
}

// remove all milestone from bucketA by invoiceId
async function rollbackAllMilestoneBucketA(invoiceId) {
  return await MilestoneBucketA.deleteMany({ invoiceId });
}

// fetch remove paid milestones from bucketA by invoiceId
async function fetchPaidMilestonesFromBucketA(invoiceId) {
  return await MilestoneBucketA.find({ invoiceId, invoiceStatusType: "paid" });
}

// shift all unpaid milestones from bucketB to bucketA only use condition invoiceStatusType == "unpaid", no need of invoiceId

async function shiftUnpaidMilestonesFromBtoA(customer_id, store_id, storeProfile_id) {
  const unpaidMilestones = await MilestoneBucketB.find({ invoiceStatusType: "unpaid", customer_id, store_id, storeProfile_id });

  for (const milestone of unpaidMilestones) {
    const newMilestoneA = new MilestoneBucketA({
      invoiceId: milestone.invoiceId,
      milestoneId: milestone.milestoneId,
      amount: milestone.amount,
      invoiceStatusType: milestone.invoiceStatusType,
      dueDate: milestone.dueDate,
      submittedDate: milestone.submittedDate,
      counted: milestone.counted,
      customer_id: milestone.customer_id,
      store_id: milestone.store_id,
      storeProfile_id: milestone.storeProfile_id
    });
    await newMilestoneA.save();
    await MilestoneBucketB.findByIdAndDelete(milestone._id);
  }

  return unpaidMilestones.length;
}

// -------------- frequency operations delete ----------------
// (deleteFrequencyInvoiceData already defined above)

// customer table operations rollback
// when invoice is rolled back, update customer credit data accordingly
// data = {
// prevUnpaid : reduce by -1
// prevInvoiceDate : no need to update
// totalUdhar remove
// remove it completely = partial payment at invoice creation 
// + milestone based payment

// first fetch from invoice table based on invoiceId then get customer id and amount
async function rollbackCustomerCreditData(invoiceId) {
  // Fetch invoice to get customerId and amount

  const invoice = await Invoice.findById(invoiceId);
  if (!invoice) {
    throw new Error("Invoice not found");
  }
  const customerId = invoice.customerId;
  const amount = invoice.totalAmount || 0;
  // Update customer credit data
  const customer = await Customer.findById(customerId);
  if (!customer) {
    throw new Error("Customer not found");
  }
  const updatedPrevUnpaid = Math.max(0, (customer.prevUnpaid || 0) - 1);
  const updatedTotalUdhar = Math.max(0, (customer.totalUdhar || 0) - amount);

  // calculate paid milestones amount from current invoice
  const paidMilestones = await MilestoneBucketB.find({ invoiceId, invoiceStatusType: "paid" });
  let paidMilestonesAmount = invoice.totalReceived || 0;
  for (const milestone of paidMilestones) {
    paidMilestonesAmount += milestone.amount || 0;
  }
  const finalTotalUdhar = Math.max(0, (customer.totalPaid || 0) - paidMilestonesAmount)

  return await Customer.findByIdAndUpdate(
    customerId,
    {
      prevUnpaid: updatedPrevUnpaid,
      totalUdhar: updatedTotalUdhar,
      totalPaid: finalTotalUdhar
    },
    { new: true }
  );
}



async function upsertDurationConsistency(
  customer_id,
  store_id,
  storeProfile_id,
  trxType = "debt"
) {
  // Always calculate frame from system date
  const { frameId, startDate } = getAnchoredFrame(
    moment().tz("Asia/Kolkata")
  );

  const prevFrame = getAnchoredFrame(
    moment(startDate).subtract(1, "day")
  );

  // Fetch current & previous frame records in parallel
  const [currentRecord, prevRecord] = await Promise.all([
    udharMonthly.findOne({
      customer_id,
      store_id,
      storeProfile_id,
      frameId,
      trxType
    }),
    udharMonthly.findOne({
      customer_id,
      store_id,
      storeProfile_id,
      frameId: prevFrame.frameId,
      trxType
    })
  ]);

  // ✅ Rule 1: Already updated this month → do nothing
  if (currentRecord && currentRecord.durationConsistency > 0) {
    return currentRecord;
  }

  // ✅ Rule 2: Decide base value from previous month
  const prevValue =
    prevRecord && prevRecord.durationConsistency > 0
      ? prevRecord.durationConsistency
      : 0;

  const newDurationConsistency = prevValue + 1;

  // ✅ Rule 3: Update existing current-month record
  if (currentRecord) {
    currentRecord.durationConsistency = newDurationConsistency;
    return await currentRecord.save();
  }

  // ✅ Rule 4: Create new current-month record
  return await udharMonthly.create({
    customer_id,
    store_id,
    storeProfile_id,
    frameId,
    trxType,
    durationConsistency: newDurationConsistency
  });
}


// create invoice ctr ,save monthly udhar record
async function upsertUdharMonthly(
  customer_id,
  store_id,
  storeProfile_id,
  monthlyAmount = 0,
  monthlyPaidAmount = 0,
  trxType = "debt",
  createdAt
) {
 
  const { frameId, startDate } = getAnchoredFrame(
    moment().tz("Asia/Kolkata")
  );

  const prevFrame = getAnchoredFrame(
    moment(startDate).subtract(1, "day")
  );

  // 1️⃣ Check current frame record
  const currentRecord = await udharMonthly.findOne({
    customer_id,
    store_id,
    storeProfile_id,
    frameId,
    trxType
  });

  // 2️⃣ CASE-A: Current frame EXISTS → increment
  if (currentRecord) {
    return await udharMonthly.updateOne(
      { _id: currentRecord._id },
      {
        $inc: {
          monthlyUdhar: monthlyAmount,
          totalUdhar: monthlyAmount,
          monthlyPaid: monthlyPaidAmount,
          totalPaid: monthlyPaidAmount
        }
      }
    );
  }

  // 3️⃣ CASE-B: Current frame DOES NOT EXIST
  const prevRecord = await udharMonthly.findOne({
    customer_id,
    store_id,
    storeProfile_id,
    frameId: prevFrame.frameId,
    trxType
  });

  const prevTotalUdhar = prevRecord?.totalUdhar || 0;
  const prevTotalPaid = prevRecord?.totalPaid || 0;

  // 4️⃣ Create new frame record
  return await udharMonthly.create({
    customer_id,
    store_id,
    storeProfile_id,
    frameId,
    trxType,

    monthlyUdhar: monthlyAmount,
    monthlyPaid: monthlyPaidAmount,

    totalUdhar: prevTotalUdhar + monthlyAmount,
    totalPaid: prevTotalPaid + monthlyPaidAmount
  });
}

async function updateUdharAdjustment(
  customer_id,
  store_id,
  storeProfile_id,
  monthlyAmount = 0, // can be +ve or -ve
  trxType = "debt",
  invoiceCreatedAt // invoice date (to detect old/current frame)
) {

  // 1. Current system frame (ledger frame)
  const { frameId: currentFrameId } = getAnchoredFrame(
    moment().tz("Asia/Kolkata")
  );

  // 2. Invoice frame (to detect old vs current)
  const { frameId: invoiceFrameId } = getAnchoredFrame(
    moment(invoiceCreatedAt).tz("Asia/Kolkata")
  );

  const isCurrentFrame = currentFrameId === invoiceFrameId;

  // 3. Build update object dynamically
  const inc = {
    totalUdhar: monthlyAmount // ALWAYS update total
  };

  // Monthly update only if current frame invoice
  if (isCurrentFrame) {
    inc.monthlyUdhar = monthlyAmount;
  }

  // 4. Update ONLY current frame row
  const result = await udharMonthly.findOneAndUpdate(
    {
      customer_id,
      store_id,
      storeProfile_id,
      frameId: currentFrameId,
      trxType
    },
    {
      $inc: inc
    },
    {
      new: true,
      runValidators: true
    }
  );

  if (!result) {
    throw new Error("Current frame record not found. Ledger corrupted.");
  }

  return result;
}



async function reverseUdharOnInvoiceDelete(
  customer_id,
  store_id,
  storeProfile_id,
  udharAmount = 0,
  paidAmount = 0,
  invoiceDate, // REQUIRED
  trxType = "debt",
) {

  // 1. Current system frame (ONLY frame we touch)
  const { frameId: currentFrameId } = getAnchoredFrame(
    moment().tz("Asia/Kolkata")
  );

  // 2. Invoice frame (to check current vs old)
  const { frameId: invoiceFrameId } = getAnchoredFrame(
    moment(invoiceDate).tz("Asia/Kolkata")
  );

  const isCurrentFrameInvoice = currentFrameId === invoiceFrameId;

  // 3. Build $inc dynamically
  const inc = {
    // totals ALWAYS change
    totalUdhar: -udharAmount,
    totalPaid: -paidAmount,

    // return tracking ALWAYS
    invoiceReturnAmount: udharAmount,
    paymentReturnAmount: paidAmount,
  };

  // monthly fields ONLY if invoice is from current frame
  if (isCurrentFrameInvoice) {
    inc.monthlyUdhar = -udharAmount;
    inc.monthlyPaid = -paidAmount;
  }

  // 4. Update ONLY current frame record
  const result = await udharMonthly.findOneAndUpdate(
    {
      customer_id,
      store_id,
      storeProfile_id,
      frameId: currentFrameId,
      trxType,
    },
    {
      $inc: inc,
    },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!result) {
    throw new Error("Current frame record not found. Ledger state invalid.");
  }

  return result;
}


/**
 * Sync vendorScore to udharMonthly
 * - Create record if not exists
 * - Update vendorScore if exists
 */
const syncVendorScoreUdharMonthly = async ({
  customer_id,
  vendorScore,
  store_id,
  storeProfile_id,
  frameId,
}) => {
  if (!customer_id || !store_id || !storeProfile_id || !frameId) return;

  await udharMonthly.findOneAndUpdate(
    {
      customer_id,
      store_id,
      storeProfile_id,
      frameId,
      trxType: "debt",
    },
    {
      $set: { vendorScore },
      $setOnInsert: {
        customer_id,
        store_id,
        storeProfile_id,
        frameId,
        trxType: "debt",
        totalUdhar: 0,
        totalPaid: 0,
      },
    },
    {
      upsert: true,
      new: true,
    }
  );
};


// fetch all milestone from bucketA and fetch milestone from bucketb basedon on previous month first data and last date only
// that means from bucketB fetch milestone which are created only in previous month including first date and last date
async function TimelyPayment(customer_id, store_id, storeProfile_id, prevSnap) {
  const startOfPrevMonth = prevFrame.startDate;
  const endOfPrevMonth = prevFrame.endDate;


  // Pull fields needed for timely calculation + all required for re-insert into BucketA
  const projection = {
    invoiceStatusType: 1,
    dueDate: 1,
    submittedDate: 1,
    invoiceId: 1,
    milestoneId: 1,
    amount: 1,
    customer_id: 1,
    store_id: 1,
    storeProfile_id: 1,
  };

  const milestonesA = await MilestoneBucketA.find(
    { customer_id, store_id, storeProfile_id },
    projection
  ).lean();

  const milestonesB = await MilestoneBucketB.find(
    {
    customer_id,
    store_id,
    storeProfile_id,
    dueDate: { $gte: startOfPrevMonth, $lte: endOfPrevMonth }
    },
    projection
  ).lean();
  
  const allMilestones = [...milestonesA, ...milestonesB];
  const totalMilestones = allMilestones.length || 0; 

  
  let totalEarnedPoints = 0;
  const unpaidMilestones = [];
  // ✅ Freeze "today" to score generation date (28th) for deterministic frame scoring
  // prevFrame endDate is 27th (end of day) → +1 day = 28th
  const scoreGenerationDate = moment(endOfPrevMonth)
    .tz("Asia/Kolkata")
    .add(1, "day")
    .startOf("day");

  for (const m of allMilestones) {
    const dueDate = moment(m.dueDate);
    const submittedDate = m.submittedDate ? moment(m.submittedDate) : null;

    if (m.invoiceStatusType === "paid") {
      // throw erro if !submittedDate
      if (!submittedDate) {
        const error = new Error("submittedDate is required");
        error.statusCode = 400; // Bad Request
        throw error;
      }
      if (submittedDate.isBefore(dueDate, "day")) totalEarnedPoints += 3;
      else if (submittedDate.isSame(dueDate, "day")) totalEarnedPoints += 2;
      else {
        const delay = submittedDate.diff(dueDate, "days");
        totalEarnedPoints += delay <= 7 ? 1 : -3;
      }
    } else {
      const { _id, ...rest } = m;
      unpaidMilestones.push({
        ...rest,
        customer_id,
        store_id,
        storeProfile_id,
      });
      // milestone is unpaid and deuDate has been gone
      if (!submittedDate && scoreGenerationDate.isAfter(dueDate)) {
        const overdue = scoreGenerationDate.diff(dueDate, "days");
        totalEarnedPoints += overdue <= 7 ? -1 : -3;
      }
    }
  }

  const rawScore = Math.max(
    0,
    (totalEarnedPoints / (totalMilestones * 3)) * 270
  );



  const previousScore = prevSnap
    ? prevSnap.timelyScore
    : SmartScoreSnapShotDefualtValues.timelyScore;

  let finalScore = 0;
  if (totalMilestones == 0) {
    return {
      totalEarnedPoints: 0,
      rawScore: 0,
      finalScore: previousScore
    };
  } else {
    finalScore = (previousScore * 0.7) + (rawScore * 0.3);
  }

  await MilestoneBucketA.deleteMany({ customer_id, store_id, storeProfile_id });
  // Dedupe by (invoiceId, milestoneId) — same milestone can appear in both A and B
  const seen = new Map();
  for (const doc of unpaidMilestones) {
    const key = `${doc.invoiceId}-${doc.milestoneId}`;
    if (!seen.has(key)) seen.set(key, doc);
  }
  const uniqueUnpaid = [...seen.values()];
  if (uniqueUnpaid.length > 0) {
    await MilestoneBucketA.insertMany(uniqueUnpaid);
  }

  return { totalEarnedPoints, rawScore, finalScore };
}

// createdAt
// for frequency invoice data fetch prevUnpaidInvoiceCNT and gapBetweenInvoice
async function fetchFrequencyInvoiceData(customer_id, store_id, storeProfile_id, prevSnap) {
  const startOfPrevMonth = prevFrame.startDate;
  const endOfPrevMonth = prevFrame.endDate;


  // Pull only the fields used by frequency scoring
  const frequencyData = await InvoiceFrequency.find(
    {
      customer_id,
      store_id,
      storeProfile_id,
      createdAt: { $gte: startOfPrevMonth, $lte: endOfPrevMonth },
    },
    { prevUnpaidInvoiceCNT: 1, gapBetweenInvoice: 1 }
  ).lean();

  const previousScore = prevSnap
    ? prevSnap.frequencyScore
    : SmartScoreSnapShotDefualtValues.frequencyScore;


  if (!frequencyData.length) return { earnPoint: 0, rawScore: 0, finalScore: previousScore };

  let earnPoint = 0;

  for (const f of frequencyData) {
    const gap = Math.max(0, f.gapBetweenInvoice || 0);

    if (f.prevUnpaidInvoiceCNT === 0) {
      earnPoint += gap >= 7 ? 20 : 10;
    } else if (f.prevUnpaidInvoiceCNT <= 2) {
      earnPoint -= 10;
    } else {
      earnPoint -= 20;
    }
  }

  // this will keep always positive value
  earnPoint = Math.max(0, earnPoint);

  // cap maximum possible score, never go beyond maxEarn point
  const maxEarn = frequencyData.length * 20;
  earnPoint = Math.min(earnPoint, maxEarn);

  const rawScore = Math.max(
    0,
    (earnPoint / (frequencyData.length * 20)) * 120
  );
  // console.log("Rolling At frequency");
  const finalScore = (previousScore * 0.7) + (rawScore * 0.3);

  return { earnPoint, rawScore, finalScore };
}


async function paidVsPendingScore(prevSnap, customer, prevUdhar) {

  if (!prevUdhar) { // no data in that frame
    const previousScore = prevSnap
    ? prevSnap.ratioScore
    : SmartScoreSnapShotDefualtValues.ratioScore;

    return { ratio: 0, rawScore: 0, finalScore: previousScore };
  }
  const totalPaid = prevUdhar.totalPaid || 0;
  const totalUdhar = prevUdhar.totalUdhar || 0;

  const ratio = totalUdhar === 0 ? 1 : totalPaid / totalUdhar;

  let rawScore = 0;
  if (ratio >= 1) rawScore = 90;
  else if (ratio >= 0.8) rawScore = 70 + ((ratio - 0.8) / 0.2) * 19;
  else if (ratio >= 0.5) rawScore = 40 + ((ratio - 0.5) / 0.3) * 29;
  else rawScore = (ratio / 0.5) * 39;

  // console.log("Rolling At paidvspending");
  const previousScore = prevSnap
    ? prevSnap.ratioScore
    : SmartScoreSnapShotDefualtValues.ratioScore;

  // 🔑 FIX: allow rawScore on first or zero-udhar case
  const finalScore = (previousScore * 0.7) + (rawScore * 0.3);

  return { ratio, rawScore, finalScore };
}


// Duration              Behaviour Type                                	  Meaning	Points
// 12–24 months	         Loyal	Consistent relationship	                   45
// 6–12 months         	 Growing	Medium-term	                             30
// 3–6 months	           New-ish	Still new                                20
// 1–3 months	           New	Very new                                     10
// < 1 month	           Very New	No history	                            0

//  Logic:
// Time ke saath trust slowly build hota hai — sudden jump nahi.
// Slow Growth Phase (after 24 months)
// Trust still increases, but with diminishing returns.
// Duration	Growth Speed
// 24–36 months	+0.5 point / month
// 36+ months	+0.25 point / month
//  Maximum cap: 60 points //(never exceeded)
// relation duration calculation from customer table


async function relationDurationScore(customer, prevSnap, hasPrevActivity,prevUdhar) {
  if (!hasPrevActivity) { // no data in that frame
    const previousScore = prevSnap // check prev snap
      ? prevSnap.durationScore
      : SmartScoreSnapShotDefualtValues.durationScore;

    return { ratio: 0, rawScore: 0, finalScore: previousScore };
  }
  const months = Number(prevUdhar.durationConsistency || 0);
  let basePoints = 0;

  if (months >= 36) basePoints = 45 + 6 + ((months - 36) * 0.25);
  else if (months >= 24) basePoints = 45 + ((months - 24) * 0.5);
  else if (months >= 12) basePoints = 45;
  else if (months >= 6) basePoints = 30;
  else if (months >= 3) basePoints = 20;
  else if (months >= 1) basePoints = 10;

  const rawScore = Math.min(basePoints, 60);
  // console.log("Rolling At relationship Duration");
  const previousScore = prevSnap
    ? prevSnap.durationScore
    : SmartScoreSnapShotDefualtValues.durationScore;

  const finalScore = (previousScore * 0.7) + (rawScore * 0.3);

  return { months, rawScore, finalScore };
}


//  SHOP OWNER REVIEW SCORE (10% = 60 pts)
// Shop owner rating is event-based, not monthly.
// Rating range: 0 – 10

// Rating	Behaviour Type	Meaning	Points (0–60)
// 
// 9 – 10	        Excellent	Very trusted, no issues		       	    55 – 60
// 7 – 8  	      Good	Reliable customer		       	       	      45 – 54
// 5 – 6	       	Average	Neutral experience	       	       	    30 – 44
// 3 – 4	       	Poor	Frequent issues	       	       	       	  15 – 29
// 1 – 2	       	Very Poor	Serious problems		       	       	  1 – 14
// 0		       	  Fraud / Legal	Dispute, fraud, abuse		          Rating 0 is a hard red flag

async function shopOwnerReviewScore(customer, prevSnap, prevUdhar) {

  const rating = Number(prevUdhar.vendorScore || 0);
  let rawScore = 0;

  if (rating >= 9) rawScore = 55 + ((rating - 9) * 5);
  else if (rating >= 7) rawScore = 45 + ((rating - 7) / 2) * 9;
  else if (rating >= 5) rawScore = 30 + ((rating - 5) / 2) * 14;
  else if (rating >= 3) rawScore = 15 + ((rating - 3) / 2) * 14;
  else if (rating >= 1) rawScore = 1 + ((rating - 1) / 2) * 13;


  const previousScore = prevSnap
    ? prevSnap.reviewScore
    : SmartScoreSnapShotDefualtValues.reviewScore;

  // console.log("Rolling At shopowner");
    
  const finalScore = prevSnap
    ? (previousScore * 0.7) + (rawScore * 0.3)
    : rawScore;

  return { rawScore, finalScore };
}


// 🧮 2️  RAW SMART SCORE (0–600)
// rawSmartScore =
//   timelyScore
// + frequencyScore
// + ratioScore
// + reviewScore
// + durationScore

// Calculate smart score for a single customer (used by cron job)
async function calculateSmartScoreForCustomer(customer_id, store_id, storeProfile_id) {
  
  // check if smart score snap shot is present for the customer for the current month, then store in logger and do console.log and skip this operation
  const checkSnapShot = await SmartScoreSnapShot.findOne({ customerId: customer_id, store_id, storeProfile_id, month: prevFrame.startDate });
  if (checkSnapShot) {
    logger.info(`Smart score snap shot is present for the customer ${customer_id} for the current month, skipping this operation`);
    console.log(`Smart score snap shot is present for the customer ${customer_id} for the current month, skipping this operation`);
    return null;
  }
  const prevSnap = await SmartScoreSnapShot
    .findOne({ customerId: customer_id, store_id, storeProfile_id })
    .sort({ createdAt: -1 });
console.log(" store_id,",  store_id,);
  const customer = await Customer.findOne({
    _id: customer_id,
    store_id,
    storeProfile_id
  });

  if (!customer) {
    return null;
  }

  const timely = await TimelyPayment(customer_id, store_id, storeProfile_id, prevSnap);
  const frequency = await fetchFrequencyInvoiceData(customer_id, store_id, storeProfile_id, prevSnap);

  const [prevUdhar, prevPaid] = await Promise.all([
    udharMonthly.findOne(
      {
        customer_id,
        store_id,
        storeProfile_id,
        frameId: prevFrame.frameId,
        trxType: "debt",
      },
      { _id: 1 }
    ).lean(),
    udharMonthly.findOne(
      {
        customer_id,
        store_id,
        storeProfile_id,
        frameId: prevFrame.frameId,
        trxType: "cash",
      },
      { _id: 1 }
    ).lean()
  ]);

  const hasPrevActivity = Boolean(prevUdhar || prevPaid);

  const ratio = await paidVsPendingScore(prevSnap, customer, prevUdhar);

  const duration = await relationDurationScore(
    customer,
    prevSnap,
    hasPrevActivity,
    prevUdhar
  );

  const review =
    customer || customer.vendorScore === -1
      ? { finalScore: SmartScoreSnapShotDefualtValues.reviewScore }
      : prevUdhar.vendorScore === -1 || !prevUdhar
        ? prevSnap
          ? { finalScore: prevSnap.reviewScore }
          : { finalScore: SmartScoreSnapShotDefualtValues.reviewScore }
        : await shopOwnerReviewScore(customer, prevSnap, prevUdhar);

  const rawSmartScore =
    timely.finalScore +
    frequency.finalScore +
    ratio.finalScore +
    duration.finalScore +
    review.finalScore;

  const SmartScore = 300 + Math.min(rawSmartScore, 600);

  // insert smart score snap shot for the customer for the current month
  await SmartScoreSnapShot.create({
    customerId: customer_id,
    store_id,
    storeProfile_id,
    month: prevFrame.startDate,
    timelyScore: timely.finalScore,
    frequencyScore: frequency.finalScore,
    ratioScore: ratio.finalScore,
    durationScore: duration.finalScore,
    reviewScore: review.finalScore,
    totalSmartScore: SmartScore,
  });


  // shop score would be addition of each customer's smart score per month, shop score = customer1.smartScore + customer2.smartScore + ... + customerN.smartScore divided by customer count
  await ShopScoreSnapShot.findOneAndUpdate(
    { store_id, storeProfile_id, month: prevFrame.startDate },
    { $inc: { totalSmartScore: SmartScore, customerCount: 1 } },
    { upsert: true, new: true }
  );

  // Update customer's creditScore with latest smart score
  await Customer.updateOne(
    { _id: customer_id, store_id, storeProfile_id },
    { $set: { creditScore: SmartScore } }
  );

  return {
    customer_id,
    SmartScore,
    timely: timely.finalScore,
    frequency: frequency.finalScore,
    ratio: ratio.finalScore,
    duration: duration.finalScore,
    review: review.finalScore,
  };
}

// Calculate smart score for ALL customers (called by cron job on 28th)
// Uses cursor-based streaming for memory efficiency with large datasets
async function calculateAllCustomersSmartScore() {
  // console.log("📊 Starting Smart Score calculation for all customers...");
  
  let successCount = 0;
  let errorCount = 0;
  let totalCount = 0;
  
  // Cursor-based streaming - processes one customer at a time (memory efficient)
  const cursor = Customer.find({}, { _id: 1, store_id: 1, storeProfile_id: 1 }).cursor();
  
  for await (const customer of cursor) {
    totalCount++;
    try {
      const result = await calculateSmartScoreForCustomer(
        customer._id,
        customer.store_id,
        customer.storeProfile_id
      );
      if (result) {
        successCount++;
      }
      
      // Log progress every 100 customers
      if (totalCount % 100 === 0) {
        logger.info(`📈 Progress: ${totalCount} customers processed...`);
      }
    } catch (err) {
      errorCount++;
      logger.error(`❌ Error calculating score for customer ${customer._id}:`, err.message);
    }
  }
  
  // console.log(`✅ Smart Score calculation completed. Success: ${successCount}, Errors: ${errorCount}, Total: ${totalCount}`);
  return { successCount, errorCount, totalCustomers: totalCount };
}

// API endpoint (optional - for manual trigger or single customer)
async function calculateRawSmartScore(req, res) {
  try {
    const { customer_id } = req.params;
    const store_id = req.store_id;
    const storeProfile_id = req.storeProfile_id;
    
    const result = await calculateSmartScoreForCustomer(customer_id, store_id, storeProfile_id);
    
    if (!result) {
      return res.status(404).json({ error: "Customer not found" });
    }
    
    return res.status(200).json({
      nowFrame,
      prevFrame,
      ...result
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}


module.exports = {
  saveMilestoneBucketB,
  addMilestoneToBuckets,
  saveMilestoneBucketA,
  addOrUpdateMilestoneToBuckets,
  deleteMilestoneFromBuckets,
  upsertMilestoneBucketB,
  upsertMilestoneBucketA,
  deleteMilestoneFromBothBuckets,
  deleteFrequencyInvoiceData,

  createFrequencyInvoiceData,
  updateCustomerCreditData,

  rollbackMilestoneBucketB,
  rollbackAllMilestoneBucketB,

  rollbackMilestoneBucketA,
  rollbackAllMilestoneBucketA,
  fetchPaidMilestonesFromBucketA,
  shiftUnpaidMilestonesFromBtoA,
  deleteFrequencyInvoiceData,
  rollbackCustomerCreditData,

  getAnchoredFrame,
  upsertDurationConsistency,
  upsertUdharMonthly,
  updateUdharAdjustment,
  reverseUdharOnInvoiceDelete,
  syncVendorScoreUdharMonthly,


  TimelyPayment,
  fetchFrequencyInvoiceData,
  paidVsPendingScore,
  relationDurationScore,
  shopOwnerReviewScore,

  calculateSmartScoreForCustomer,
  calculateAllCustomersSmartScore,
  calculateRawSmartScore,
  // prevFrame will give date range and frame id
  prevFrame
};
