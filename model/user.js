const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true
    },
    lastName: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true
    },
    phone: {
      type: String,
      required: true
    },
    videoUrl: {
      type: String
    },
    accountType: {
      type: String,
      enum: ["agent", "vendor"],
      required: true
    },
    isDeleted: {
      type: Boolean,
      default: false
    },
    razorpayPaymentId: {
      type: String,
      unique: true,
      sparse: true
    },
    razorpayOrderId: {
      type: String,
      unique: true,
      sparse: true
    },
    paymentDone: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
