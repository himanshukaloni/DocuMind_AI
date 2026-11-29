const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { generateToken } = require("../services/tokenService");

// REGISTER
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
  });

  const token = generateToken(user._id);

  res.status(201).json(
    new ApiResponse(
      201,
      { user, token },
      "Account created successfully"
    )
  );
});

// LOGIN
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (!user.isActive) {
    throw new ApiError(403, "This account has been deactivated");
  }

  const token = generateToken(user._id);

  res.status(200).json(
    new ApiResponse(
      200,
      { user, token },
      "Login successful"
    )
  );
});

// GET PROFILE
const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json(
    new ApiResponse(200, {
      user: req.user,
    })
  );
});

// UPDATE PROFILE
const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body;

  const user = await User.findById(req.user._id);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (name) {
    user.name = name.trim();
  }

  await user.save();

  res.status(200).json(
    new ApiResponse(
      200,
      { user },
      "Profile updated"
    )
  );
});

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
};