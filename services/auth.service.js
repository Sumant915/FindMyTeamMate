const userModel = require("../models/user.model");
let ApiError = require("../utils/apiError");
let bcrypt = require("bcrypt");
let jwt = require("jsonwebtoken");
const {
  generateAccessToken,
  generateRefreshToken,
} = require("../utils/generateToken");
const { sendOtpEmail } = require("./mail.service");


// REGISTER SERVICE
let registerService = async (data) => {

  try {

    let {
      name,
      email,
      password,
      location,
      github,
      leetcode,
      codeforces,
    } = data;

    // validation
    if (!name || !email || !password) {
      throw new ApiError(
        400,
        "All fields are required"
      );
    }

    // check existing user
    let isExist = await userModel.findOne({
      email,
    });

    if (isExist) {
      throw new ApiError(
        409,
        "User already exists"
      );
    }

    // hash password
    let hashPass = bcrypt.hashSync(
      password,
      10
    );

    // generate random 6 digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOtp = bcrypt.hashSync(otp, 10);
    const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    const isRequired = process.env.EMAIL_VERIFICATION_REQUIRED !== "false";

    // Print OTP in backend terminal in the required dev format
    console.log(`[DEV OTP] [${email}] -> ${otp}`);

    // create user
    let newUser = await userModel.create({
      name,
      email,
      password: hashPass,
      location: location || "",
      github: github || "",
      leetcode: leetcode || "",
      codeforces: codeforces || "",
      emailVerified: !isRequired,
      otpCode: hashedOtp,
      otpExpiresAt,
    });

    // Send OTP to email
    if (isRequired) {
      await sendOtpEmail(email, otp);
    } else {
      try {
        await sendOtpEmail(email, otp);
      } catch (err) {
        console.warn(`[DEV MODE] SMTP delivery failed but ignored since verification is not required.`);
      }
    }

    // Return empty tokens on registration since they must verify first, or they can't log in
    let accessToken = "";
    let refreshToken = "";

    // remove password
    newUser.password = undefined;
    newUser.otpCode = undefined; // safety: do not leak hashed OTP

    return {
      accessToken,
      refreshToken,
      newUser,
    };

  } catch (error) {

    console.log(
      "Error in registerService",
      error
    );

    throw error;
  }
};




// LOGIN SERVICE
let loginService = async (data) => {

  try {

    let {
      email,
      password,
    } = data;

    // validation
    if (!email || !password) {
      throw new ApiError(
        400,
        "All fields are required"
      );
    }

    // find user
    let isExist = await userModel.findOne({
      email,
    });

    if (!isExist) {
      throw new ApiError(
        404,
        "User not found"
      );
    }

    // compare password
    let isMatch = bcrypt.compareSync(
      password,
      isExist.password
    );

    if (!isMatch) {
      throw new ApiError(
        401,
        "Invalid credentials"
      );
    }

    // Enforce email verification check
    const isRequired = process.env.EMAIL_VERIFICATION_REQUIRED !== "false";
    if (isRequired && isExist.emailVerified === false) {
      throw new ApiError(
        403,
        "Please verify your email before logging in."
      );
    }

    // generate tokens
    let accessToken =
      generateAccessToken(isExist._id);

    let refreshToken =
      generateRefreshToken(isExist._id);

    // if refreshToken field exists
    isExist.refreshToken = refreshToken;
    await isExist.save();

    // remove password
    isExist.password = undefined;

    return {
      accessToken,
      refreshToken,
      newUser: isExist,
    };

  } catch (error) {

    console.log(
      "Error in loginService",
      error
    );

    throw error;
  }
};





let getAccessTokenService = async(refreshToken)=>{
   if(!refreshToken) throw new ApiError(401, "unauthorized")
    
let decode = jwt.verify(refreshToken , process.env.REFRESH_TOKEN_SECRET);

let user = await userModel.findById(decode.id);
  if (!user) throw new ApiError(404, "user not found");


   if (refreshToken !== user.refreshToken)
    throw new ApiError(401, "Unauthorized request");

    let accessToken = generateAccessToken(user._id);

     return accessToken;
}


module.exports = {registerService , loginService , getAccessTokenService}
