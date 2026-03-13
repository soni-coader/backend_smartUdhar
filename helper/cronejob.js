const cron = require("node-cron");
const { resetTodayCollection } = require("../controller/store/profile/storeProfileCTR");
const { calculateAllCustomersSmartScore } = require("../controller/store/creditScore/smarScoreCTR");
const { expireDueSubscriptions } = require("../controller/store/subscription/subscriptionCTR");
const logger = require("../logger");

// Skip cron jobs in test environment
if (process.env.NODE_ENV !== 'test') {
  // Runs every day at 12:00 AM - Reset today collection
  cron.schedule("0 0 * * *", async () => {
    //   console.log("🌙 Running midnight collection reset:", new Date().toLocaleString());
    try {
      const res = await resetTodayCollection();
      // console.log("✅ All profiles reset successfully.");
    } catch (err) {
      logger.error("Unable to reset today collection", err);
    }
  });

  // Runs every day at 12:05 AM - Expire subscriptions whose end_date has passed
  cron.schedule("5 0 * * *", async () => {
    logger.info("📅 Running subscription expiry check:", new Date().toLocaleString());
    try {
      const result = await expireDueSubscriptions();
      if (result.expiredCount > 0) {
        logger.info("✅ Subscriptions expired:", result.expiredCount);
      }
    } catch (err) {
      logger.error("Unable to expire subscriptions", err);
    }
  });

  // Runs on 28th of every month at 12:00 AM - Calculate Smart Score for all customers
  cron.schedule("0 0 28 * *", async () => {
    logger.info("📊 Running monthly Smart Score calculation:", new Date().toLocaleString());
    try {
      const result = await calculateAllCustomersSmartScore();
      logger.info("✅ Smart Score cron completed:", result);
    } catch (err) {
      logger.error("Unable to calculate Smart Scores", err);
    }
  });
}
