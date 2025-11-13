// controllers/authController.js
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const sendEmail = require("../utils/sendEmail.js");
const generateJWT = require("../utils/generateToken.js");

// ================= Signup =================
const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user exists
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ message: "Email already in use" });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    // Create user
    user = await User.create({ name, email, password: hashed });

    // Generate token
    const token = generateJWT(user);

    res.status(201).json({
      user: { id: user._id, email: user.email, name: user.name },
      token,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// ================= Login =================
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    // Compare password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    const token = generateJWT(user);

    res.json({
      user: { id: user._id, email: user.email, name: user.name },
      token,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// ================= Forgot Password =================
const forgotPassword = async (req, res) => {
  try {
    console.log('Forgot password endpoint hit');
    console.log('Request body:', req.body);
    
    const { email } = req.body;

    // Validate email is provided
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    console.log('Looking for user with email:', email);
    const user = await User.findOne({ email });
    console.log('User found:', user ? 'Yes' : 'No');
    if (!user)
      return res
        .status(404)
        .json({ message: "If that email is registered, a reset link has been sent." });

    // Check if JWT_SECRET is set
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured");
    }

    // Generate reset token (JWT)
    const resetToken = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "15m" });

    const resetUrl = `http://localhost:5173/reset-password/${resetToken}`;

    const html = `
      <h2>Password Reset Request</h2>
      <p>Click the link below to reset your password:</p>
      <a href="${resetUrl}">${resetUrl}</a>
    `;

    console.log('Sending email to:', user.email);
    await sendEmail(user.email, "Password Reset", html);
    console.log('Email sent successfully');

    res.json({ message: "If that email is registered, a reset link has been sent." });
  } catch (error) {
    console.error("Forgot password error:", error);
    console.error("Error stack:", error.stack);
    // Provide more specific error message
    const errorMessage = process.env.NODE_ENV === "production" 
      ? "Server error" 
      : error.message || "Server error";
    res.status(500).json({ 
      message: errorMessage,
      ...(process.env.NODE_ENV !== "production" && { details: error.stack })
    });
  }
};

// ================= Reset Password =================
const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    // Hash new password before saving
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    await user.save();

    // Send success email
    await sendEmail(user.email, "Password Reset Successful", "<p>Your password has been reset successfully.</p>");

    res.json({ message: "Password reset successful" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Invalid or expired token" });
  }
};

module.exports = {
  signup,
  login,
  forgotPassword,
  resetPassword,
};
