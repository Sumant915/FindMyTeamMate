require("dotenv").config();
const connectDB = require("../config/db");
const mongoose = require("mongoose");
const UserModel = require("../models/user.model");
const bcrypt = require("bcrypt");
const ApiError = require("../utils/apiError");

// Mock mail service to avoid hitting real SMTP server and failing due to invalid credentials
const mailService = require("../services/mail.service");
mailService.sendOtpEmail = async (email, otp) => {
  console.log(`[MAIL SERVICE MOCK] Successfully intercepted sendOtpEmail call:`);
  console.log(`                    Recipient: ${email}`);
  console.log(`                    OTP Code:  ${otp}`);
  return true;
};

const {
  registerService,
  loginService,
} = require("../services/auth.service");
const authMiddleware = require("../middleware/auth.middleware");

async function runTest() {
  console.log("==================================================");
  console.log("🧪 E2E EMAIL VERIFICATION & BYPASS TESTS STARTING");
  console.log("==================================================");

  console.log("Connecting to MongoDB...");
  await connectDB();

  console.log("\n--------------------------------------------------");
  console.log("🔒 PHASE A: TESTING BYPASS MODE (EMAIL_VERIFICATION_REQUIRED = false)");
  console.log("--------------------------------------------------");
  
  process.env.EMAIL_VERIFICATION_REQUIRED = "false";
  const bypassEmail = `bypass_test_${Date.now()}@provenstack.dev`;
  const bypassPassword = "Password@123";
  let bypassUserRecord = null;

  try {
    // 1. Signup Flow
    console.log("1. ➡️  Testing User Signup under Bypass Mode...");
    const signupResult = await registerService({
      name: "Bypass Test User",
      email: bypassEmail,
      password: bypassPassword,
      location: "San Francisco, CA",
      github: "bypassuser",
      leetcode: "bypassuser",
      codeforces: "bypassuser",
    });

    console.log("✅ Signup service completed successfully!");

    // Retrieve user from DB to verify fields
    bypassUserRecord = await UserModel.findOne({ email: bypassEmail });
    console.log("✅ User created in DB successfully.");
    console.log(`   emailVerified status: [${bypassUserRecord.emailVerified}] (Expected: true)`);

    if (bypassUserRecord.emailVerified === true) {
      console.log("✅ SUCCESS: emailVerified was initialized to true under bypass mode!");
    } else {
      console.log("❌ FAILURE: emailVerified is false under bypass mode!");
    }

    // 2. Login Flow
    console.log("\n2. ➡️  Testing Immediate Login under Bypass Mode...");
    const loginResult = await loginService({
      email: bypassEmail,
      password: bypassPassword,
    });

    console.log("✅ SUCCESS: Login succeeded immediately without email verification!");
    console.log(`   JWT Token Issued: [${loginResult.accessToken ? "Valid JWT Token String" : "null"}]`);

    // 3. Auth Middleware Flow
    console.log("\n3. ➡️  Testing Auth Middleware under Bypass Mode...");
    const mockReq = {
      cookies: { accessToken: loginResult.accessToken },
      user: null,
    };
    
    let mockResStatus = null;
    let mockResJson = null;
    const mockRes = {
      status: function (code) {
        mockResStatus = code;
        return this;
      },
      json: function (data) {
        mockResJson = data;
        return this;
      },
    };

    let nextCalled = false;
    const mockNext = () => {
      nextCalled = true;
    };

    await authMiddleware(mockReq, mockRes, mockNext);

    if (nextCalled && mockReq.user && mockReq.user.email === bypassEmail) {
      console.log("✅ SUCCESS: Auth Middleware successfully bypassed verification check and attached user!");
    } else {
      console.log("❌ FAILURE: Auth Middleware blocked request under bypass mode!", { mockResStatus, mockResJson, nextCalled });
    }

  } catch (error) {
    console.error("❌ Unexpected failure in Phase A:", error);
  } finally {
    // Cleanup bypass user
    if (bypassUserRecord) {
      await UserModel.findByIdAndDelete(bypassUserRecord._id);
      console.log("\n✅ Cleaned up Bypass Test User.");
    }
  }

  console.log("\n--------------------------------------------------");
  console.log("🔒 PHASE B: TESTING STRICT MODE (EMAIL_VERIFICATION_REQUIRED = true)");
  console.log("--------------------------------------------------");

  process.env.EMAIL_VERIFICATION_REQUIRED = "true";
  const strictEmail = `strict_test_${Date.now()}@provenstack.dev`;
  const strictPassword = "Password@123";
  let strictUserRecord = null;
  let rawOtp = null;

  try {
    // 1. Signup Flow
    console.log("1. ➡️  Testing User Signup under Strict Mode...");
    
    // We capture console output temporarily to intercept the printed OTP code
    const originalLog = console.log;
    let capturedOutput = "";
    console.log = function (...args) {
      capturedOutput += args.join(" ") + "\n";
      originalLog.apply(console, args);
    };

    const signupResult = await registerService({
      name: "Strict Test User",
      email: strictEmail,
      password: strictPassword,
      location: "Seattle, WA",
      github: "strictuser",
      leetcode: "strictuser",
      codeforces: "strictuser",
    });

    // Restore console log
    console.log = originalLog;

    console.log("✅ Signup service completed successfully!");

    // Parse the [DEV OTP] printed during signup
    const otpMatch = capturedOutput.match(/\[DEV OTP\] \[[^\]]+\] -> (\d{6})/);
    if (otpMatch && otpMatch[1]) {
      rawOtp = otpMatch[1];
      console.log(`✅ Extracted generated OTP from dev logs: [${rawOtp}]`);
    } else {
      console.warn("⚠️  Could not find [DEV OTP] in console logs.");
    }

    // Retrieve user from DB
    strictUserRecord = await UserModel.findOne({ email: strictEmail });
    console.log("✅ User created in DB successfully.");
    console.log(`   emailVerified status: [${strictUserRecord.emailVerified}] (Expected: false)`);

    if (strictUserRecord.emailVerified === false) {
      console.log("✅ SUCCESS: emailVerified was initialized to false under strict mode!");
    } else {
      console.log("❌ FAILURE: emailVerified is true under strict mode!");
    }

    // 2. Login Flow Blocked
    console.log("\n2. ➡️  Testing Login Blocked under Strict Mode...");
    try {
      await loginService({
        email: strictEmail,
        password: strictPassword,
      });
      console.log("❌ FAILURE: Login was allowed before verifying email under strict mode!");
    } catch (err) {
      console.log(`✅ SUCCESS: Login correctly blocked with status [${err.statusCode}] (Expected: 403)`);
      console.log(`   Message: "${err.message}"`);
    }

    // 3. Auth Middleware Blocked
    console.log("\n3. ➡️  Testing Auth Middleware Blocked under Strict Mode...");
    
    // We can issue a JWT token directly to test the middleware behavior for an unverified user
    const { generateAccessToken } = require("../utils/generateToken");
    const testAccessToken = generateAccessToken(strictUserRecord._id);

    const mockReq = {
      cookies: { accessToken: testAccessToken },
      user: null,
    };
    
    let mockResStatus = null;
    let mockResJson = null;
    const mockRes = {
      status: function (code) {
        mockResStatus = code;
        return this;
      },
      json: function (data) {
        mockResJson = data;
        return this;
      },
    };

    let nextCalled = false;
    const mockNext = () => {
      nextCalled = true;
    };

    await authMiddleware(mockReq, mockRes, mockNext);

    if (!nextCalled && mockResStatus === 403) {
      console.log("✅ SUCCESS: Auth Middleware correctly blocked access with 403 status!");
      console.log(`   Response Message: "${mockResJson.message}"`);
    } else {
      console.log("❌ FAILURE: Auth Middleware did not block unverified request under strict mode!", { mockResStatus, mockResJson, nextCalled });
    }

    // 4. Verify OTP and Clean up Fields
    console.log("\n4. ➡️  Verifying and Clearing OTP...");
    const isGoodMatch = bcrypt.compareSync(rawOtp || "", strictUserRecord.otpCode);
    if (isGoodMatch) {
      console.log("✅ SUCCESS: Captured OTP matches the hashed DB OTP!");
      
      // Simulate verification completion
      strictUserRecord.emailVerified = true;
      strictUserRecord.otpCode = null;
      strictUserRecord.otpExpiresAt = null;
      await strictUserRecord.save();

      console.log("✅ User verification fields updated.");
    } else {
      console.log("❌ FAILURE: Captured OTP does not match the hashed DB OTP.");
    }

    // 5. Login Allowed After Verification
    console.log("\n5. ➡️  Testing Login Allowed After Verification...");
    const verifiedLoginResult = await loginService({
      email: strictEmail,
      password: strictPassword,
    });

    console.log("✅ SUCCESS: Login succeeded after email verification!");
    console.log(`   JWT Token Issued: [${verifiedLoginResult.accessToken ? "Valid JWT Token String" : "null"}]`);

  } catch (error) {
    console.error("❌ Unexpected failure in Phase B:", error);
  } finally {
    // Cleanup strict user
    if (strictUserRecord) {
      await UserModel.findByIdAndDelete(strictUserRecord._id);
      console.log("\n✅ Cleaned up Strict Test User.");
    }
  }

  console.log("\n==================================================");
  console.log("🏁 ALL TESTS EXECUTED");
  console.log("==================================================");
  mongoose.connection.close();
}

runTest();
