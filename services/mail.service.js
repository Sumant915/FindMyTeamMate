const nodemailer = require("nodemailer");
const Logger = require("../utils/logger");

/**
 * Sends a verification OTP email using Nodemailer
 * 
 * @param {string} email - Recipient email address
 * @param {string} otp - 6-digit OTP code
 */
const sendOtpEmail = async (email, otp) => {
  const emailUser = process.env.EMAIL_USER;
  const emailPass = process.env.EMAIL_PASS;

  console.log(`[MAIL SERVICE] OTP generated: ${otp}`);
  console.log(`[MAIL SERVICE] Email recipient: ${email}`);
  console.log(`[MAIL SERVICE] Email send start to ${email}`);

  const subject = "Verify Your Email - ProvenStack";
  const body = `Welcome to ProvenStack.

Your verification code is:

${otp}

This code expires in 5 minutes.`;

  // Check if credentials are loaded
  if (!emailUser || !emailPass) {
    const missingErrorMsg = "EMAIL_USER or EMAIL_PASS environment variables are not configured in your .env file.";
    console.error(`[MAIL SERVICE] Email send failure to ${email}`);
    console.error(`[MAIL SERVICE] Exact Error: ${missingErrorMsg}`);
    throw new Error(missingErrorMsg);
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    const mailOptions = {
      from: `"ProvenStack" <${emailUser}>`,
      to: email,
      subject: subject,
      text: body,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`[MAIL SERVICE] Email send success to ${email} (MessageID: ${info.messageId})`);
    Logger.success(`Verification email sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error(`[MAIL SERVICE] Email send failure to ${email}`);
    console.error(`[MAIL SERVICE] Exact Nodemailer Error: ${error.stack || error.message}`);
    throw error;
  }
};

module.exports = {
  sendOtpEmail,
};
