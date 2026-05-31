// const sendMailTo = require("../services/mail.service");
const asyncHandler = require("../utils/asyncHandler");
const bcrypt = require("bcrypt");
const userModel = require("../models/user.model");
const ApiError = require("../utils/apiError");
const { sendOtpEmail } = require("../services/mail.service");
const {
  generateAccessToken,
  generateRefreshToken,
} = require("../utils/generateToken");
const {
  registerService,
  loginService,
  getAccessTokenService,
} = require("../services/auth.service");
const ApiResponse = require("../utils/apiResponse");

// REGISTER
let registerController = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, newUser } = await registerService(
    req.body,
  );

  // remove password from response
  newUser.password = undefined;

  // ACCESS TOKEN COOKIE
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 15 * 60 * 1000, // 15 min
  });

  // REFRESH TOKEN COOKIE
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  return res
    .status(201)
    .json(new ApiResponse("User registered successfully", newUser));
});

// LOGIN
let loginController = asyncHandler(async (req, res) => {
  const { accessToken, refreshToken, newUser } = await loginService(req.body);

  // remove password
  newUser.password = undefined;

  // ACCESS TOKEN
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 15 * 60 * 1000,
  });

  // REFRESH TOKEN
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return res
    .status(200)
    .json(new ApiResponse("User login successful", newUser));
});

let getAccessTokenController = asyncHandler(async (req, res) => {
  let refreshToken = req.cookies.refreshToken;

  let accessToken = await getAccessTokenService(refreshToken);

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 15 * 60 * 1000,
  });

  return res.status(200).json(new ApiResponse("access token generated"));
});

// let forgetPasswordController = async (req, res) => {
//   try {
//     let { email } = req.body;

//     if (!email) {
//       return res.status(404).json({
//         message: "email not found",
//       });
//     }

//     let isExisted = await userModel.findOne({ email });

//     if (!isExisted) {
//       return res.status(404).json({
//         message: "User not found with this email",
//       });
//     }

//     let rawToken = jwt.sign({ id: isExisted._id }, process.env.JWT_SECRET, {
//       expiresIn: "15m",
//     });

//     let resetLink = `http://localhost:8000/api/auth/reset-password/${rawToken}`;

//     await sendMailTo(
//       email,
//       "reset-password",
//       `<a href=${resetLink}>Click here</a>`,
//     );

//     return res.status(200).json({
//       message: "mail sent sucessfully",
//     });
//   } catch (error) {
//     console.log("error in fp api", error);
//     return res.status(500).json({
//       message: "Internal server error",
//     });
//   }
// };

// let resetPasswordController = async (req, res) => {
//   try {
//     let token = req.params.token;

//     if (!token) {
//       return res.status(400).json({
//         message: "invalid request",
//       });
//     }

//     let decode = await jwt.verify(token, process.env.JWT_SECRET);

//     if (!decode) {
//       return res.status(400).json({
//         message: "unauthorized request",
//       });
//     }

//     let user = await userModel.findById(decode.id);

//     if (!user) {
//       return res.status(404).json({
//         message: "invalid request",
//       });
//     }

//     return res.render("reset.ejs", { id: user._id });
//   } catch (error) {
//     console.log("error in reset", error);
//     return res.status(500).json({
//       message: "Internal server error",
//     });
//   }
// };

// let setPasswordController = async (req, res) => {
//   let { newPassword, id } = req.body;

//   if (!newPassword || !id) {
//     return res.status(400).json({
//       message: "all fields are required",
//     });
//   }

//   let hashPass = await bcrypt.hash(newPassword, 10);

//   let user = await userModel.findByIdAndUpdate(
//     id,
//     { password: hashPass },
//     { new: true },
//   );

//   return res.status(200).json({
//     message: "password updated sucessfully",
//     user,
//   });
// };

let sendOtpController = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(400, "Email is required");
  }

  const user = await userModel.findOne({ email });
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const hashedOtp = bcrypt.hashSync(otp, 10);
  const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

  user.otpCode = hashedOtp;
  user.otpExpiresAt = otpExpiresAt;
  await user.save();

  await sendOtpEmail(email, otp);

  return res.status(200).json(new ApiResponse("Verification code sent successfully", { email }));
});

let verifyOtpController = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    throw new ApiError(400, "Email and verification code are required");
  }

  const user = await userModel.findOne({ email });
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (!user.otpExpiresAt || Date.now() > user.otpExpiresAt.getTime()) {
    throw new ApiError(400, "Verification code has expired. Please request a new one.");
  }

  const isMatch = bcrypt.compareSync(otp, user.otpCode);
  if (!isMatch) {
    throw new ApiError(400, "Invalid verification code.");
  }

  // Clear fields and verify
  user.emailVerified = true;
  user.otpCode = null;
  user.otpExpiresAt = null;

  // Issue access and refresh tokens
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);
  user.refreshToken = refreshToken;
  await user.save();

  // ACCESS TOKEN COOKIE
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 15 * 60 * 1000,
  });

  // REFRESH TOKEN COOKIE
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  user.password = undefined;

  return res.status(200).json(new ApiResponse("Email verified successfully", {
    user,
    token: accessToken,
  }));
});

let resendOtpController = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(400, "Email is required");
  }

  const user = await userModel.findOne({ email });
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  // Enforce 60 seconds rate limit
  if (user.otpExpiresAt && (user.otpExpiresAt.getTime() - Date.now() > 240000)) {
    throw new ApiError(429, "Please wait 60 seconds before requesting another verification code.");
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const hashedOtp = bcrypt.hashSync(otp, 10);
  const otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000);

  user.otpCode = hashedOtp;
  user.otpExpiresAt = otpExpiresAt;
  await user.save();

  await sendOtpEmail(email, otp);

  return res.status(200).json(new ApiResponse("Verification code resent successfully", { email }));
});

module.exports = {
  registerController,
  loginController,
  getAccessTokenController,
  sendOtpController,
  verifyOtpController,
  resendOtpController,
  //   forgetPasswordController,
  //   resetPasswordController,
  //   setPasswordController,
};
