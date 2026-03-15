const axios = require("axios");
const logger = require("../logger");

const AUTH_KEY = process.env.MSG91_AUTHKEY;
const INTEGRATED_NUMBER = process.env.INTEGRATED_NUMBER || "919270711877";
const URL = "https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/";

const normalizeMobile = (m) => {
  m = m.toString().replace(/\s+/g, "");
  if (m.startsWith("+91")) m = m.replace("+", "");
  if (!m.startsWith("91")) m = "91" + m;
  return m;
};

/**
 * Send welcome message via WhatsApp (MSG91 outbound template: welcome_message).
 * @param {string|string[]} mobiles - One phone number or array of numbers (e.g. "9876543210" or ["91...", "91..."])
 * @returns {Promise<{ success: boolean, data?: any, error?: any }>}
 */
module.exports = async function sendWhatsappWelcome(mobiles) {
  try {
    const list = Array.isArray(mobiles) ? mobiles.map(normalizeMobile) : [normalizeMobile(mobiles)];

    const payload = {
      integrated_number: INTEGRATED_NUMBER,
      content_type: "template",
      payload: {
        messaging_product: "whatsapp",
        type: "template",
        template: {
          name: "welcome_message",
          language: { code: "en", policy: "deterministic" },
          namespace: "cd1531dc_397c_4274_8913_18231373bd86",
          to_and_components: [
            {
              to: list,
              components: {},
            },
          ],
        },
      },
    };

    const res = await axios.post(URL, payload, {
      headers: { authkey: AUTH_KEY, "Content-Type": "application/json" },
      timeout: 10000,
    });

    logger.info("WhatsApp welcome sent", res.data);
    return { success: true, data: res.data };
  } catch (err) {
    logger.error("WhatsApp welcome failed", err.response?.data || err.message);
    return { success: false, error: err.response?.data || err.message };
  }
};
