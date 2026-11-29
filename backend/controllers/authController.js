const jwt = require("jsonwebtoken");

const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/ApiError");
const ApiResponse = require("../utils/ApiResponse");
const { generateToken } = require("../services/tokenService");
const admin = require("../config/firebaseAdmin");

// =====================================================
// NORMAL REGISTER
// =====================================================

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw new ApiError(
      409,
      "An account with this email already exists"
    );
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
      {
        user,
        token,
      },
      "Account created successfully"
    )
  );
});

// =====================================================
// NORMAL LOGIN
// =====================================================

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(
      401,
      "Invalid email or password"
    );
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      "This account has been deactivated"
    );
  }

  const token = generateToken(user._id);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        user,
        token,
      },
      "Login successful"
    )
  );
});

// =====================================================
// FIREBASE LOGIN
// =====================================================

const firebaseLogin = asyncHandler(async (req, res) => {
  const { idToken, name } = req.body;

  if (!idToken) {
    throw new ApiError(
      400,
      "Firebase authentication token is required"
    );
  }

  let decodedToken;

  try {
    decodedToken = await admin
      .auth()
      .verifyIdToken(idToken);
  } catch (error) {
    throw new ApiError(
      401,
      "Invalid or expired Firebase authentication token"
    );
  }

  if (!decodedToken.email) {
    throw new ApiError(
      400,
      "Firebase account does not have an email address"
    );
  }

  if (!decodedToken.email_verified) {
    throw new ApiError(
      403,
      "Please verify your email before continuing"
    );
  }

  const email = decodedToken.email
    .trim()
    .toLowerCase();

  let user = await User.findOne({
    email,
  });

  // Create MongoDB user if this is the first Firebase login
  if (!user) {
    user = await User.create({
      name:
        name ||
        decodedToken.name ||
        email.split("@")[0],

      email,

      password: `firebase_${decodedToken.uid}_${Date.now()}`,

      role: "user",

      isActive: true,
    });
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      "This account has been deactivated"
    );
  }

  const token = generateToken(user._id);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        user,
        token,
      },
      "Firebase authentication successful"
    )
  );
});

// =====================================================
// FIREBASE REGISTRATION
// =====================================================

const createFirebaseRegistration = asyncHandler(
  async (req, res) => {
    const { idToken, name } = req.body;

    if (!idToken) {
      throw new ApiError(
        400,
        "Firebase authentication token is required"
      );
    }

    if (!name || !name.trim()) {
      throw new ApiError(
        400,
        "Name is required"
      );
    }

    let decodedToken;

    try {
      decodedToken = await admin
        .auth()
        .verifyIdToken(idToken);
    } catch (error) {
      throw new ApiError(
        401,
        "Invalid or expired Firebase authentication token"
      );
    }

    if (!decodedToken.email) {
      throw new ApiError(
        400,
        "Firebase account does not have an email address"
      );
    }

    const email = decodedToken.email
      .trim()
      .toLowerCase();

    /*
     * Check if a MongoDB account already exists.
     */
    const existingUser = await User.findOne({
      email,
    });

    if (existingUser) {
      throw new ApiError(
        409,
        "An account with this email already exists. Please login instead."
      );
    }

    /*
     * Create a short-lived signed verification token.
     *
     * This token does NOT log the user in.
     * It only allows the verification callback to
     * identify the Firebase account after email verification.
     */
    const verificationToken = jwt.sign(
      {
        firebaseUid: decodedToken.uid,

        email,

        name: name.trim(),

        purpose: "firebase-email-verification",
      },

      process.env.JWT_SECRET,

      {
        expiresIn: "24h",
      }
    );

    res.status(200).json(
      new ApiResponse(
        200,
        {
          verificationToken,
        },
        "Firebase registration initialized"
      )
    );
  }
);

// =====================================================
// COMPLETE FIREBASE EMAIL VERIFICATION
// =====================================================

const completeFirebaseVerification = asyncHandler(
  async (req, res) => {
    const { verificationToken } = req.body;

    if (!verificationToken) {
      throw new ApiError(
        400,
        "Verification token is required"
      );
    }

    let decoded;

    try {
      decoded = jwt.verify(
        verificationToken,
        process.env.JWT_SECRET
      );
    } catch (error) {
      throw new ApiError(
        401,
        "Verification link is invalid or expired"
      );
    }

    if (
      decoded.purpose !==
      "firebase-email-verification"
    ) {
      throw new ApiError(
        401,
        "Invalid verification token"
      );
    }

    let firebaseUser;

    try {
      firebaseUser = await admin
        .auth()
        .getUser(decoded.firebaseUid);
    } catch (error) {
      throw new ApiError(
        404,
        "Firebase account could not be found"
      );
    }

    /*
     * Firebase must confirm that the email
     * has actually been verified.
     */
    if (!firebaseUser.emailVerified) {
      throw new ApiError(
        403,
        "Email verification has not been completed yet"
      );
    }

    const email = firebaseUser.email
      ?.trim()
      .toLowerCase();

    if (!email) {
      throw new ApiError(
        400,
        "Firebase account does not have an email address"
      );
    }

    /*
     * Find the MongoDB account.
     */
    let user = await User.findOne({
      email,
    });

    /*
     * If this is the first verified login,
     * create the MongoDB account.
     */
    if (!user) {
      user = await User.create({
        name:
          decoded.name ||
          firebaseUser.displayName ||
          email.split("@")[0],

        email,

        password: `firebase_${firebaseUser.uid}_${Date.now()}`,

        role: "user",

        isActive: true,
      });
    }

    if (!user.isActive) {
      throw new ApiError(
        403,
        "This account has been deactivated"
      );
    }

    /*
     * Generate the application's normal JWT.
     */
    const token = generateToken(user._id);

    res.status(200).json(
      new ApiResponse(
        200,
        {
          user,
          token,
        },
        "Email verified successfully"
      )
    );
  }
);

// =====================================================
// GET PROFILE
// =====================================================

const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json(
    new ApiResponse(
      200,
      {
        user: req.user,
      }
    )
  );
});

// =====================================================
// UPDATE PROFILE
// =====================================================

const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body;

  const user = await User.findById(req.user._id);

  if (!user) {
    throw new ApiError(
      404,
      "User not found"
    );
  }

  if (name) {
    user.name = name.trim();
  }

  await user.save();

  res.status(200).json(
    new ApiResponse(
      200,
      {
        user,
      },
      "Profile updated"
    )
  );
});

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  register,
  login,
  firebaseLogin,
  createFirebaseRegistration,
  completeFirebaseVerification,
  getProfile,
  updateProfile,
};