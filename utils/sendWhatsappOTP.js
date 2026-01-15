const axios = require("axios");
const logger = require("../logger");

const AUTH_KEY = process.env.MSG91_AUTHKEY;
const INTEGRATED_NUMBER = "919270711877";
const URL = "https://api.msg91.com/api/v5/whatsapp/whatsapp-outbound-message/bulk/";

const normalizeMobile = (m) => {
  m = m.toString().replace(/\s+/g, "");
  if (m.startsWith("+91")) m = m.replace("+", "");
  if (!m.startsWith("91")) m = "91" + m;
  return m;
};

module.exports = async function sendWhatsappOTP(mobile, otp) {
  try {
      return { success: true, data: {
        
      }};
    mobile = normalizeMobile(mobile);

    const payload = {
      integrated_number: INTEGRATED_NUMBER,
      content_type: "template",
      payload: {
        messaging_product: "whatsapp",
        type: "template",
        template: {
          name: "otp_verification",
          language: { code: "en", policy: "deterministic" },
          namespace: "cd1531dc_397c_4274_8913_18231373bd86",
          to_and_components: [
            {
              to: [mobile],
              components: {
                body_1: { type: "text", value: String(otp) },
                button_1: {
                  type: "text",
                  subtype: "url",
                  value: String(otp)
                }
              }
            }
          ]
        }
      }
    };

    const res = await axios.post(URL, payload, {
      headers: { authkey: AUTH_KEY, "Content-Type": "application/json" },
      timeout: 10000
    });

    logger.info(res.data);
    return { success: true, data: res.data };
  } catch (err) {
    logger.error(err.response?.data || err.message);
    return { success: false, error: err.response?.data || err.message };
  }
};

















// const axios = require("axios");

// const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN; 
// const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID; 
// const logger = require("../logger");
// // If you don't want env, paste directly:
// // const WHATSAPP_TOKEN = "EAAQV4...";
// // const PHONE_NUMBER_ID = "878337215371502";
// async function normalizeMobile(mobile) {
//   let clean = mobile.toString().trim();

//   // Remove all spaces
//   clean = clean.replace(/\s+/g, "");

//   // If starts with +91 → convert to 91
//   if (clean.startsWith("+91")) {
//     clean = clean.replace("+", ""); // becomes 91xxxxxxxxxx
//   }

//   // If doesn’t start with 91 → add 91
//   if (!clean.startsWith("91")) {
//     clean = "91" + clean;
//   }

//   return clean;
// }


// module.exports = async function sendWhatsappOTP(mobile, otp) {
//   try {
//     const url = `https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`;
//     mobile = await normalizeMobile(mobile);
//     logger.info(`Sending WhatsApp OTP to ${mobile}`);
//     console.log(`Sending WhatsApp OTP to ${mobile}`);
//     const payload = {
//       messaging_product: "whatsapp",
//       to:  mobile,          // NOTE: include country code e.g. "916269435402"
//       type: "template",
//       template: {
//         name: "hello_world",   // your approved template name
//         language: { code: "en_US" },
//         components: [
//           {
//             type: "body",
             
//           }
//         ]
//       }
//     };

//     const headers = {
//       Authorization: `Bearer ${WHATSAPP_TOKEN}`,
//       "Content-Type": "application/json",
//     };

//     const response = await axios.post(url, payload, { headers });
//     logger.info("WhatsApp OTP Sent:", response.data);
//     console.log("WhatsApp OTP Sent:", response.data);
//     return response.data;

//   } catch (err) {
//     console.error("WhatsApp OTP Error:", err.response?.data || err.message);
//     logger.error("WhatsApp OTP Error:", err.response?.data || err.message);
//   }
// };
