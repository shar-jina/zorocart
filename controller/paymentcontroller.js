const Razorpay = require("razorpay");
const crypto = require("crypto");
const User = require("../model/user");
const Payment = require("../model/payment"); // create this model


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
// exports.verifyPayment = (req, res) => {

//   try {
//     const {
//       razorpay_order_id,
//       razorpay_payment_id,
//       razorpay_signature
//     } = req.body;

//     const body = razorpay_order_id + "|" + razorpay_payment_id;

//     const expectedSignature = crypto
//       .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
//       .update(body)
//       .digest("hex");

//     if (expectedSignature === razorpay_signature) {
//       return res.status(200).json({
//         message: "Payment verified successfully",
//         verified: true
//       });
//     }

//     return res.status(400).json({
//       message: "Invalid payment signature",
//       verified: false
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: error.message
//     });
//   }
// };




// paymentcontroller.js


// exports.verifyPayment = async (req, res) => {
//   try {
//     const {
//       razorpay_order_id,
//       razorpay_payment_id,
//       razorpay_signature
//     } = req.body;

//     if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
//       return res.status(400).json({ message: "Missing payment details" });
//     }

//     // ✅ Verify Razorpay signature
//     const body = razorpay_order_id + "|" + razorpay_payment_id;

//     const expectedSignature = crypto
//       .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
//       .update(body)
//       .digest("hex");

//     if (expectedSignature !== razorpay_signature) {
//       return res.status(400).json({ message: "Invalid payment signature" });
//     }

//     // ✅ Save / update payment record
//     const payment = await Payment.findOneAndUpdate(
//       { razorpayOrderId: razorpay_order_id },
//       {
//         razorpayOrderId: razorpay_order_id,
//         razorpayPaymentId: razorpay_payment_id,
//         razorpaySignature: razorpay_signature,
//         paymentDone: true
//       },
//       { upsert: true, new: true }
//     );

//     res.status(200).json({
//       message: "Payment verified successfully",
//       payment
//     });

//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };


exports.verifyPayment = async (req, res) => {
  try {
    const {
      userId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    if (!userId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ message: "Missing payment details" });
    }

    // ⚠️ DEV ONLY: skip signature check
    const isDev = process.env.NODE_ENV !== "production";
    if (!isDev) {
      const body = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest("hex");

      if (expectedSignature !== razorpay_signature) {
        return res.status(400).json({ message: "Invalid payment signature" });
      }
    }

    // ✅ Update DB
    const user = await User.findByIdAndUpdate(
      userId,
      {
        paymentDone: true,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature
      },
      { new: true }
    );

    if (!user) return res.status(404).json({ message: "User not found" });

    res.status(200).json({
      message: "Payment verified & user updated (DEV MODE)",
      user
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};