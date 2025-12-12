const axios = require("axios");

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN; 
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID; 
const logger = require("../logger");
// If you don't want env, paste directly:
// const WHATSAPP_TOKEN = "EAAQV4...";
// const PHONE_NUMBER_ID = "878337215371502";
async function normalizeMobile(mobile) {
  let clean = mobile.toString().trim();

  // Remove all spaces
  clean = clean.replace(/\s+/g, "");

  // If starts with +91 → convert to 91
  if (clean.startsWith("+91")) {
    clean = clean.replace("+", ""); // becomes 91xxxxxxxxxx
  }

  // If doesn’t start with 91 → add 91
  if (!clean.startsWith("91")) {
    clean = "91" + clean;
  }

  return clean;
}


module.exports = async function sendWhatsappOTP(mobile, otp) {
  try {
    const url = `https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`;
    mobile = await normalizeMobile(mobile);
    logger.info(`Sending WhatsApp OTP to ${mobile}`);
    console.log(`Sending WhatsApp OTP to ${mobile}`);
    const payload = {
      messaging_product: "whatsapp",
      to:  mobile,          // NOTE: include country code e.g. "916269435402"
      type: "template",
      template: {
        name: "hello_world",   // your approved template name
        language: { code: "en_US" },
        components: [
          {
            type: "body",
             
          }
        ]
      }
    };

    const headers = {
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
      "Content-Type": "application/json",
    };

    const response = await axios.post(url, payload, { headers });
    logger.info("WhatsApp OTP Sent:", response.data);
    console.log("WhatsApp OTP Sent:", response.data);
    return response.data;

  } catch (err) {
    console.error("WhatsApp OTP Error:", err.response?.data || err.message);
    logger.error("WhatsApp OTP Error:", err.response?.data || err.message);
  }
};
