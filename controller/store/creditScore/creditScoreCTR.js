const moment = require("moment-timezone");
const PaymentHistoryConsistency = require("../../../models/store/creditScore/paymentHistoryConsistency");

/**
 * Calculate Group01 score (Payment Timeliness & Mode)
 * @param {string|Date} dueDate - Invoice due date (ISO string or Date object)
 * @param {string|Date} paymentDate - Actual payment date (ISO string or Date object)
 * @returns {number} Group01 score (0–50)
 */

// const calculateGroup01 = require("./utils/creditScore/group01");

// Case 1: On time
// console.log(calculateGroup01("2025-08-10T00:00:00.000+00:00", "2025-08-10T00:00:00.000+00:00"));
// → 50

function calculateGroup01(dueDate, paymentDate) {
  // Convert to Date objects if strings
  const due = new Date(dueDate);
  const paid = new Date(paymentDate);

  // Delay in whole days
  const delayDays = Math.floor((paid - due) / (1000 * 60 * 60 * 24));

  // Scoring logic
  if (delayDays <= 0) {
    return 50; // On time or early
  } else if (delayDays <= 15) {
    // Scale between 40–45 depending on delay
    return 45 - Math.round((delayDays / 15) * 5);
  } else if (delayDays <= 30) {
    return 35;
  } else if (delayDays <= 60) {
    return 25;
  } else {
    return 10; // Very late
  }
}

async function PaymentHistoryGroup02(customerId) {
  const history = await PaymentHistoryConsistency.find({
    customer_id: customerId,
  });

  if (!history || history.length === 0) {
    return 20; // No records = no score ? allot full score
  }

  let totalRecords = history.length;
  let scoreOne = 0;

  // Count status = 1 (on-time or ≤15 days)
  history.forEach((record) => {
    if (record.status === 1) {
      scoreOne++;
    }
  });

  // Calculate consistency %
  const consistency = (scoreOne / totalRecords) * 100;
  if (consistency >= 85) {
    return 20; // Perfect (100% on-time)
  } else if (consistency >= 75) {
    return 20; // High (75%+ on-time)
  } else if (consistency >= 50) {
    return 10; // Medium (50–74%)
  } else {
    return 5; // Low (<50%)
  }
}

async function savePaymentHistory(
  invoiceId,
  customerId,
  dueDate,
  paymentDate,
  status,
  currentPayment,
  PurchasHistory,
  PaymentReminder,
  VendorAdjustment,
  totalCreditScore,
  amount,
  note,
  store_id,
  storeProfile_id,
) {
  const history = new PaymentHistoryConsistency({
    invoice_id: invoiceId,
    customer_id: customerId,
    status,
    dueDate: dueDate,
    submittedDate: paymentDate,
    currentPayment,
    PurchasHistory,
    PaymentReminder,
    VendorAdjustment,
    totalCreditScore,
    store_id,
    storeProfile_id,
    amount,
    note,
  });

  return await history.save();
}

function PaymentReminderGroup03() {
  return 20;
}

function VenderAjustmentGroup04() {
  return 10;
}

async function deletePaymentHistory(invoice_id, session) {
  const histories = await PaymentHistoryConsistency.find({ invoice_id }).session(session);

  if (!histories.length) return { totalAmount: 0, todayAmount: 0 };

  // Total amount
  const totalAmount = histories.reduce((sum, h) => sum + (h.amount || 0), 0);

  // Today ka amount
  const start = moment().tz("Asia/Kolkata").startOf("day").toDate();
  const end = moment().tz("Asia/Kolkata").endOf("day").toDate();

  const todayAmount = histories
    .filter(h => h.submittedDate >= start && h.submittedDate <= end)
    .reduce((sum, h) => sum + (h.amount || 0), 0);

  // Delete after calculating
  await PaymentHistoryConsistency.deleteMany({ invoice_id }).session(session);

  return { totalAmount, todayAmount };
}



async function getAllCreditScores() {

}
module.exports = {
  calculateGroup01,
  savePaymentHistory,
  PaymentHistoryGroup02,
  PaymentReminderGroup03,
  VenderAjustmentGroup04,
  deletePaymentHistory,
};
