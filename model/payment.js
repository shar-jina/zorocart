const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true
    },

    razorpayPaymentId: {
      type: String,
      required: true
    },

    razorpaySignature: {
      type: String,
      required: true
    },

    amount: {
      type: Number // in paise or rupees (your choice)
    },

    currency: {
      type: String,
      default: "INR"
    },

    paymentDone: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);