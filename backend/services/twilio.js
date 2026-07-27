import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const serviceSid = process.env.TWILIO_SERVICE_SID;

const client = twilio(accountSid, authToken);

const sendOtpToPhoneNumber = async (phoneNumber) => {
  if (!phoneNumber) throw new Error("Phone number is required");

  try {
    const twilioVerification = await client.verify.v2
      .services(serviceSid)
      .verifications.create({
        to: phoneNumber,
        channel: "sms",
      });

    return twilioVerification;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

const verifyOtpOfPhoneNumber = async (phoneNumber, otp) => {
  if (!phoneNumber || !otp) throw new Error("Phone number and otp is required");

  try {
    const twilioVerificationCheck = client.verify.v2
      .services(serviceSid)
      .verificationChecks.create({
        to: phoneNumber,
        code: otp,
      });

    return twilioVerificationCheck;
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export { sendOtpToPhoneNumber, verifyOtpOfPhoneNumber };
