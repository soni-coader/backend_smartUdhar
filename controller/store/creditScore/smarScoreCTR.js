const moment = require("moment-timezone");
const MilestoneBucketB = require("../../../models/store/invoice/milestoneB");
const MilestoneBucketA = require("../../../models/store/invoice/milestoneA");
const InvoiceFrequency = require("../../../models/store/invoice/frequency");
const Customer = require("../../../models/store/customer/customer");
const Invoice = require("../../../models/store/invoice/invoice");
const SmartScoreSnapShot = require("../../../models/store/creditScore/smartScoreSnapShot");
// import frequency table

// creating global object for smart score calculation

// timelyScore:	182
// frequencyScore:	74
// ratioScore:	55
//  durationScore:	45
// reviewScore:	50 

const SmartScoreSnapShotDefualtValues = {
  timelyScore:182,
  frequencyScore: 74,
  ratioScore: 55,
  durationScore: 45,
  reviewScore: 50,  
};

 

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

  if (data.durationConsistency !== undefined)
    updateFields.durationConsistency = data.durationConsistency;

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

async function deleteFrequencyInvoiceData(invoiceId) {
  return await InvoiceFrequency.deleteOne({ invoice_id: invoiceId });
}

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

// fetch all milestone from bucketA and fetch milestone from bucketb basedon on previous month first data and last date only
// that means from bucketB fetch milestone which are created only in previous month including first date and last date
async function TimelyPayment(customer_id, store_id, storeProfile_id) {
  const startOfPrevMonth = moment().subtract(1, 'months').startOf('month').toDate();
  const endOfPrevMonth = moment().subtract(1, 'months').endOf('month').toDate();
  const milestonesA = await MilestoneBucketA.find({ customer_id, store_id, storeProfile_id }); // fetch all from bucketA based on store_id and storeProfile_id
  const milestonesB = await MilestoneBucketB.find({
    customer_id, store_id, storeProfile_id, dueDate: { $gte: startOfPrevMonth, $lte: endOfPrevMonth }
  });
  // add bucketA and bucketB milestones in variable allMilestones
  const allMilestones = milestonesA.concat(milestonesB);
  // length of allMilestones
  const totalMilestones = allMilestones.length;
  // total earn pointed from allMilestones
  // traverse allMilestones and get point for each milestone based on todays date and due date
  //  BehaviorScore

  // Early Paid       +3
  // On-Time Paid       +2
  // Delay Paid ≤7      +1
  // Delay Paid >7        –3

  // UNPAID MILESTONES
  // BehaviorScore
  // Unpaid Future (due date not reached )   +0
  // Unpaid Overdue ≤7         –1
  // Unpaid Overdue >7         –3
  const delayDaysVar7 = 7;
  let totalEarnedPoints = 0;
  const saveUnpaidMilestones = [];  
  const today = moment().toDate();
  for (const milestone of allMilestones) {
    const submittedDate = moment(milestone.submittedDate).toDate();
    if (milestone.invoiceStatusType.toLowerCase() === "paid") {
      if (moment(milestone.submittedDate).isBefore(submittedDate, 'day')) {
        totalEarnedPoints += 3; // Early Paid
      } else if (moment(milestone.submittedDate).isSame(submittedDate, 'day')) {
        totalEarnedPoints += 2; // On-Time Paid
      } else {
        const delayDays = moment(milestone.submittedDate).diff(submittedDate, 'days');
        if (delayDays <= delayDaysVar7) {
          totalEarnedPoints += 1; // Delay Paid ≤7
        } else {
          totalEarnedPoints -= 3; // Delay Paid >7
        }
      }
    } else { // unpaid milestones
      saveUnpaidMilestones.push(milestone);
      if (moment(today).isBefore(submittedDate, 'day')) {
        totalEarnedPoints += 0; // Unpaid Future
      } else {
        const overdueDays = moment(today).diff(submittedDate, 'days');
        if (overdueDays <= delayDaysVar7) {
          totalEarnedPoints -= 1; // Unpaid Overdue ≤7
        }
        else {
          totalEarnedPoints -= 3; // Unpaid Overdue >7
        }
      }
    }
  }
  //  return {
  //      totalMilestones,
  //      totalEarnedPoints
  //  };
  // calculate rawScore
  // maxpoint = 3, minpoint = -3 maaxPoint for all milestones = 120
  const maxPointsPerMilestone =   3;
  const TotalPointForTimelyPayment = 270;
  const rawScore = Math.max(0, (totalEarnedPoints / (totalMilestones * maxPointsPerMilestone)) * TotalPointForTimelyPayment);

  //rollback condition
  // check last inserted smartScoreSnapShot for timely score and if nothing is there then consider SmartScoreSnapShotDefualtValues.timelyScore
  const previousSmartScoreSnapShot = await SmartScoreSnapShot.findOne({ customer_id, store_id, storeProfile_id }).sort({ createdAt: -1 });
  const previousTimelyScore = previousSmartScoreSnapShot ? previousSmartScoreSnapShot.timelyScore : SmartScoreSnapShotDefualtValues.timelyScore;

  //   — Apply rolling model (stability formula)
  const finalScore = (previousTimelyScore * 0.70) + (rawScore * 0.30);

  // Delete milestones from Bucket A based on customer_id after calculation and then save saveUnpaidMilestones to Bucket A
  await MilestoneBucketA.deleteMany({ customer_id, store_id, storeProfile_id });
  for (const milestone of saveUnpaidMilestones) {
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
  }

  return {
    totalEarnedPoints,
    rawScore,
    finalScore
  };


}

// for frequency invoice data fetch prevUnpaidInvoiceCNT and gapBetweenInvoice
async function fetchFrequencyInvoiceData(customer_id, store_id, storeProfile_id) {
  const frequencyData = await InvoiceFrequency.find({ customer_id, store_id, storeProfile_id });
  if (!frequencyData) {
    return {
      earnPoint: 0,
      rawScore: 0,
      finalScore: 0
    };
  }

  // | Behavior    | Condition                         | Points |
  // | 🟢 GOOD     | No unpaid invoices + gap ≥ 7 days | +20    |
  // | 🟡 MEDIUM   | No unpaid invoices + gap < 7 days | +10    |
  // | 🔴 BAD      | 1–2 active unpaid invoices        | -10    |
  // | 🔥 VERY BAD | 3+ active unpaid invoices         | -20    |

  // iterate frequencyData and calculate points
  const earnPoint = 0;
  for (const data of frequencyData) {
    let points = 0;
    if (data.prevUnpaidInvoiceCNT === 0) {
      if (data.gapBetweenInvoice >= 7) {
        points = 20; // GOOD
      } else {
        points = 10; // MEDIUM
      }
    } else if (data.prevUnpaidInvoiceCNT >= 1 && data.prevUnpaidInvoiceCNT <= 2) {
      points = -10; // BAD
    }
    else if (data.prevUnpaidInvoiceCNT >= 3) {
      points = -20; // VERY BAD
    }
    earnPoint += points;
  }
  earnPoint = Math.max(0, earnPoint);

   // check last inserted smartScoreSnapShot for frequency score and if nothing is there then consider SmartScoreSnapShotDefualtValues.frequencyScore
  const previousSmartScoreSnapShot = await SmartScoreSnapShot.findOne({ customer_id, store_id, storeProfile_id }).sort({ createdAt: -1 });
  const previousFrequencyScore = previousSmartScoreSnapShot ? previousSmartScoreSnapShot.frequencyScore : SmartScoreSnapShotDefualtValues.frequencyScore;
  // calculate rawScore
  const rawScore = Math.max(0, (earnPoint / (frequencyData.length * 20)) * 120);
  const finalScore = (previousFrequencyScore * 0.70) + (rawScore * 0.30);

  return {
    earnPoint,
    rawScore,
    finalScore
  };
}

async function paidVsPendingScore(customer_id, store_id, storeProfile_id) {
  const customers = await Customer.find({ customer_id, store_id, storeProfile_id });
  let totalPaid = 0;
  let totalUdhar = 0;

  totalPaid += customers.totalPaid || 0;
  totalUdhar += customers.totalUdhar || 0;

  //     PaidRatio = (TotalPaidAmount / TotalUdharAmount) × 100
  //  
  //     Using the behaviour table:
  //     95–100 → 90
  //     80–94 → 70–89 (linear)
  //     50–79 → 40–69 (linear)
  //     <50 → 0–39 (linear)

  const paidVsPendingRatio = totalUdhar === 0 ? 1 : totalPaid / totalUdhar;

  let rawScore = 0;

  if (paidVsPendingRatio >= 1) {
    rawScore = 90;
  } else if (paidVsPendingRatio >= 0.8 && paidVsPendingRatio < 1) {
    rawScore = 70 + ((paidVsPendingRatio - 0.8) / 0.2 * 19);
  } else if (paidVsPendingRatio >= 0.5 && paidVsPendingRatio < 0.8) {
    rawScore = 40 + ((paidVsPendingRatio - 0.5) / 0.3 * 29);
  } else {
    rawScore = paidVsPendingRatio / 0.5 * 39;
  }

   // check last inserted smartScoreSnapShot for paidVsPendingScore and if nothing is there then consider SmartScoreSnapShotDefualtValues.paidVsPendingScore
  const previousSmartScoreSnapShot = await SmartScoreSnapShot.findOne({ customer_id, store_id, storeProfile_id }).sort({ createdAt: -1 });
  const previousPaidVsPendingScore = previousSmartScoreSnapShot ? previousSmartScoreSnapShot.paidVsPendingScore : SmartScoreSnapShotDefualtValues.paidVsPendingScore;
  const finalScore = (previousPaidVsPendingScore * 0.70) + (rawScore * 0.30);
  if (totalUdhar === 0) {
    finalScore = previousPaidVsPendingScore; // if no udhar, consider full score
  }

  return {
    paidVsPendingRatio,
    rawScore,
    finalScore
  };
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


async function relationDurationScore(customer_id, store_id, storeProfile_id) {
  const customer = await Customer.findById(customer_id, store_id, storeProfile_id);

  if (!customer) {
    throw new Error("Customer not found !!");
  }

  const durationConsistency = Number(customer.durationConsistency || 0);
  let basePoints = 0;

  if (durationConsistency >= 36) {
    // 45 base + 6 (24–36) + slow growth after 36
    basePoints = 45 + (12 * 0.5) + ((durationConsistency - 36) * 0.25);
  }
  else if (durationConsistency >= 24) {
    // incremental growth after 24 months
    basePoints = 45 + ((durationConsistency - 24) * 0.5);
  }
  else if (durationConsistency >= 12) {
    basePoints = 45;
  }
  else if (durationConsistency >= 6) {
    basePoints = 30;
  }
  else if (durationConsistency >= 3) {
    basePoints = 20;
  }
  else if (durationConsistency >= 1) {
    basePoints = 10;
  }

  // Cap score
  const rawScore = Math.min(basePoints, 60);

  // Fetch from DB in real implementation
    // check last inserted smartScoreSnapShot for durationScore and if nothing is there then consider SmartScoreSnapShotDefualtValues.durationScore
  const previousSmartScoreSnapShot = await SmartScoreSnapShot.findOne({ customer_id, store_id, storeProfile_id }).sort({ createdAt: -1 });
  const previousDurationScore = previousSmartScoreSnapShot ? previousSmartScoreSnapShot.durationScore : SmartScoreSnapShotDefualtValues.durationScore;

  // Smooth scoring (prevents sudden jumps)
  const finalScore =
    (previousDurationScore * 0.70) + (rawScore * 0.30);

  return {
    durationConsistency,
    rawScore,
    finalScore
  };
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

async function shopOwnerReviewScore(customer_id, store_id, storeProfile_id) {
  // Fetch latest review rating from DB

  const customer = await Customer.findById(customer_id, store_id, storeProfile_id);

  if (!customer) {
    throw new Error("Customer not found !!");
  }

  const vendorScore = Number(customer.vendorScore || 0);

  let rawScore = 0;

  if (vendorScore >= 9) {
    rawScore = 55 + ((vendorScore - 9) / 1 * 5);
  } else if (vendorScore >= 7) {
    rawScore = 45 + ((vendorScore - 7) / 2 * 9);
  } else if (vendorScore >= 5) {
    rawScore = 30 + ((vendorScore - 5) / 2 * 14);
  } else if (vendorScore >= 3) {
    rawScore = 15 + ((vendorScore - 3) / 2 * 14);
  } else if (vendorScore >= 1) {
    rawScore = 1 + ((vendorScore - 1) / 2 * 13);
  }

  // Fetch from DB in real implementation
  // check last inserted smartScoreSnapShot for review score and if nothing is there then consider SmartScoreSnapShotDefualtValues.reviewScore
  const previousSmartScoreSnapShot = await SmartScoreSnapShot.findOne({ customer_id, store_id, storeProfile_id }).sort({ createdAt: -1 });
  const previousReviewScore = previousSmartScoreSnapShot ? previousSmartScoreSnapShot.reviewScore : SmartScoreSnapShotDefualtValues.reviewScore;
  const finalScore = (previousReviewScore * 0.70) + (rawScore * 0.30);

  if(!previousSmartScoreSnapShot){ // this will run for furst time only when there is no previous score
    finalScore = previousSmartScoreSnapShot; // if no previous score, previousSmartScoreSnapShot
  }
  return {
    rawScore,
    finalScore
  };
}

// 🧮 2️  RAW SMART SCORE (0–600)
// rawSmartScore =
//   timelyScore
// + frequencyScore
// + ratioScore
// + reviewScore
// + durationScore

async function calculateRawSmartScore(customer_id, store_id, storeProfile_id) {
  const timelyData = await TimelyPayment(customer_id, store_id, storeProfile_id);
  const frequencyData = await fetchFrequencyInvoiceData(customer_id, store_id, storeProfile_id);
  const ratioData = await paidVsPendingScore(customer_id, store_id, storeProfile_id);
  const durationData = await relationDurationScore(customer_id, store_id, storeProfile_id);
  const reviewData = await shopOwnerReviewScore(customer_id, store_id, storeProfile_id);
  const rawSmartScore =
    timelyData.finalScore +
    frequencyData.finalScore +
    ratioData.finalScore +
    durationData.finalScore +
    reviewData.finalScore;

  const SmartScore = 300 + Math.min(rawSmartScore, 600);

  
  return {    
    SmartScore,
    timelyData,
    frequencyData,
    ratioData,
    durationData,
    reviewData
  };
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
  TimelyPayment,
  fetchFrequencyInvoiceData,
  paidVsPendingScore,
  relationDurationScore,
  shopOwnerReviewScore
};
