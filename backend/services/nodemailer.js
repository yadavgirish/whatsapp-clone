import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  tls: {
    rejectUnauthorized: false
  }
});

transporter.verify((error, result) => {
  if (error) {
    console.log("Failed to connect email service", error);
  } else {
    console.log("Email service connected successfully");
  }
});

const sendOtpToEmail = async (email, otp) => {
  if (!email || !otp) throw new Error("Email and otp is required");

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; background:#f5f7fa; padding:30px;">

  <div style="max-width:600px; margin:auto; background:#ffffff; border-radius:10px; overflow:hidden; border:1px solid #e5e5e5;">

    <div style="background:#25D366; padding:20px; text-align:center;">
      <h2 style="margin:0; color:#ffffff;">WhatsApp Web</h2>
    </div>

    <div style="padding:30px; color:#333333;">

      <h2 style="margin-top:0;">Verify Your Account</h2>

      <p>Hello,</p>

      <p>
        We received a request to verify your WhatsApp Web account.
        Use the verification code below to continue.
      </p>

      <div style="text-align:center; margin:35px 0;">
        <span style="
          display:inline-block;
          background:#f1f3f4;
          padding:18px 40px;
          font-size:34px;
          font-weight:bold;
          letter-spacing:8px;
          border-radius:8px;
          color:#075E54;">
          ${otp}
        </span>
      </div>

      <div style="
        background:#FFF8E1;
        border-left:4px solid #FFC107;
        padding:15px;
        border-radius:5px;
        margin-bottom:20px;">

        <strong>Important</strong>

        <ul style="margin:10px 0 0 18px;">
          <li>This code expires in <strong>5 minutes</strong>.</li>
          <li>Never share this OTP with anyone.</li>
          <li>Our team will never ask for your OTP.</li>
        </ul>

      </div>

      <p>
        If you didn't request this verification,
        you can safely ignore this email.
      </p>

      <p>
        Regards,<br>
        <strong>WhatsApp Web Security Team</strong>
      </p>

    </div>

    <div style="
      background:#f8f8f8;
      text-align:center;
      padding:18px;
      color:#777;
      font-size:12px;">

      This is an automated email. Please do not reply.

    </div>

  </div>

</div>
    `;

  try {
    await transporter.sendMail({
      from: `WhatsApp web <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Your whatsapp verification code",
      html,
    });
  } catch (error) {
    console.log(error);
    throw error;
  }
};

export default sendOtpToEmail