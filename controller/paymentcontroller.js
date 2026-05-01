const Razorpay = require("razorpay");
const crypto = require("crypto");
const User = require("../model/user");
const Payment = require("../model/payment");


/* Razorpay instance */
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

/* ===============================
   CREATE ORDER
================================ */
exports.createOrder = async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount) {
      return res.status(400).json({
        message: "Amount is required"
      });
    }

    // 🛑 VULNERABILITY FIX: Prevent Price Manipulation
    // Enforce that the requested payment amount is exactly 999 INR.
    if (Number(amount) !== 999) {
      console.warn(`🚨 Price Manipulation Attempt Blocked! Requested amount: ${amount}`);
      return res.status(403).json({
        message: "Invalid payment amount. The registration fee is strictly 999 INR."
      });
    }

    const options = {
      amount: amount * 100, // convert to paise
      currency: "INR",
      receipt: `receipt_${Date.now()}`
    };

    const order = await razorpay.orders.create(options);

    res.status(200).json(order);
  } catch (error) {
    console.error("Razorpay Error:", error);
    res.status(500).json({
      message: "Order creation failed"
    });
  }
};

/* ===============================
   VERIFY PAYMENT (SIGNATURE)
================================ */
exports.verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing payment details" });
    }

    // ✅ Verify Razorpay signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    // ✅ Save / update payment record
    const payment = await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      {
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        paymentDone: true
      },
      { upsert: true, new: true }
    );

    res.status(200).json({
      message: "Payment verified successfully",
      payment
    });

  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
};

/* ===============================
   VERIFY AND REGISTER (UNIFIED)
================================ */
exports.verifyAndRegister = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      accountType,
      videoUrl,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    // 1. Basic Validation
    if (!firstName || !lastName || !email || !phone || !accountType || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing required registration or payment details" });
    }

    // 2. Verify Razorpay Signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: "Invalid payment signature" });
    }

    // 3. User Collision Check
    const cleanEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: cleanEmail, isDeleted: false });
    if (existingUser) {
      return res.status(409).json({ message: "User with this email already exists" });
    }

    // 🛑 VULNERABILITY FIX: Prevent Payment Replay Attacks
    const paymentAlreadyUsed = await User.findOne({ razorpayOrderId: razorpay_order_id });
    if (paymentAlreadyUsed) {
      console.warn(`🚨 Payment Replay Attempt Blocked! Order ID: ${razorpay_order_id}`);
      return res.status(409).json({ message: "This payment receipt has already been used to register an account." });
    }

    // 4. Save Payment Record
    const payment = await Payment.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      {
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        paymentDone: true
      },
      { upsert: true, new: true }
    );

    // 5. Create User Record
    const user = await User.create({
      firstName,
      lastName,
      email: cleanEmail,
      phone,
      accountType,
      videoUrl,
      paymentDone: true,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id
    });

    res.status(201).json({
      message: "Payment verified and user registered successfully",
      user,
      payment
    });

  } catch (error) {
    console.error("verifyAndRegister Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};