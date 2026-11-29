const express = require("express");
const { body } = require("express-validator");

const {
  register,
  login,
  firebaseLogin,
  createFirebaseRegistration,
  completeFirebaseVerification,
  getProfile,
  updateProfile,
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");
const validateRequest = require("../middleware/validateRequest");
const { authLimiter } = require("../middleware/rateLimiter");

const router = express.Router();

// Normal register
router.post(
  "/register",
  authLimiter,
  [
    body("name")
      .trim()
      .notEmpty()
      .withMessage("Name is required"),

    body("email")
      .isEmail()
      .withMessage("Valid email is required"),

    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),
  ],
  validateRequest,
  register
);

// Normal login
router.post(
  "/login",
  authLimiter,
  [
    body("email")
      .isEmail()
      .withMessage("Valid email is required"),

    body("password")
      .notEmpty()
      .withMessage("Password is required"),
  ],
  validateRequest,
  login
);

// Firebase login after email verification
router.post(
  "/firebase",
  authLimiter,
  [
    body("idToken")
      .notEmpty()
      .withMessage("Firebase ID token is required"),
  ],
  validateRequest,
  firebaseLogin
);

// Firebase registration initialization
router.post(
  "/firebase/register",
  authLimiter,
  [
    body("idToken")
      .notEmpty()
      .withMessage("Firebase ID token is required"),

    body("name")
      .trim()
      .notEmpty()
      .withMessage("Name is required"),
  ],
  validateRequest,
  createFirebaseRegistration
);

// Firebase email verification completion
router.post(
  "/firebase/complete",
  authLimiter,
  [
    body("verificationToken")
      .notEmpty()
      .withMessage("Verification token is required"),
  ],
  validateRequest,
  completeFirebaseVerification
);

// Profile
router.get(
  "/profile",
  protect,
  getProfile
);

router.put(
  "/profile",
  protect,
  [
    body("name")
      .optional()
      .trim()
      .notEmpty(),
  ],
  validateRequest,
  updateProfile
);

module.exports = router;