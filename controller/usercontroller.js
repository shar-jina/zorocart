const User = require("../model/user");

const Admin = require("../model/admin");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const Payment = require("../model/payment");




// Upload video to Cloudinary
const uploadVideoToCloudinary = async (file) => {
  const data = new FormData();
  data.append("file", file);
  data.append("upload_preset", "ecommerce_videos");

  const res = await fetch("https://api.cloudinary.com/v1_1/daj8zz425/video/upload", {
    method: "POST",
    body: data,
  });

  if (!res.ok) throw new Error("Video upload failed");
  return res.json();
};

// Verify Razorpay payment signature


// usercontroller.js


exports.registerUser = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      accountType,
      videoFile,
      razorpayOrderId
    } = req.body;

    // ✅ Required fields
    if (!firstName || !lastName || !email || !phone || !accountType || !razorpayOrderId) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (!["agent", "vendor"].includes(accountType)) {
      return res.status(400).json({ message: "Invalid account type" });
    }

    // ✅ Check verified payment in DB
    const payment = await Payment.findOne({
      razorpayOrderId,
      paymentDone: true
    });

    if (!payment) {
      return res.status(400).json({ message: "Payment not verified" });
    }

    // 🛑 VULNERABILITY FIX: Prevent Payment Replay Attacks
    // Ensure this specific razorpayOrderId hasn't already been used by another user to register
    const paymentAlreadyUsed = await User.findOne({ razorpayOrderId });
    if (paymentAlreadyUsed) {
      console.warn(`🚨 Payment Replay Attempt Blocked! Order ID: ${razorpayOrderId}`);
      return res.status(409).json({ message: "This payment receipt has already been used to register an account." });
    }

    const cleanEmail = email.trim().toLowerCase();

    // ✅ Prevent duplicate users
    const existingUser = await User.findOne({ email: cleanEmail, isDeleted: false });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    // ✅ Upload video (optional)
    let videoUrl = "";
    if (videoFile) {
      const uploadResult = await uploadVideoToCloudinary(videoFile);
      videoUrl = uploadResult.secure_url;
    }

    // ✅ Create user
    const user = await User.create({
      firstName,
      lastName,
      email: cleanEmail,
      phone,
      accountType,
      videoUrl,
      paymentDone: true,
      razorpayOrderId: payment.razorpayOrderId,
      razorpayPaymentId: payment.razorpayPaymentId
    });

    res.status(201).json({
      message: "User registered successfully",
      user
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "User already exists" });
    }
    res.status(500).json({ message: "Internal Server Error" });
  }
};


// exports.registerUser = async (req, res) => {
//   try {
//     const {
//       firstName,
//       lastName,
//       email,
//       phone,
//       accountType,
//       videoFile, // optional
//       razorpayPaymentId,
//       razorpayOrderId,
//       razorpaySignature,
//     } = req.body;

//     // ✅ Required fields
//     if (!firstName || !lastName || !email || !phone || !accountType) {
//       return res.status(400).json({ message: "Missing required fields" });
//     }

//     if (!["agent", "vendor"].includes(accountType)) {
//       return res.status(400).json({ message: "Invalid account type" });
//     }

//     // 🔹 Dev Mode: Skip real Razorpay verification
//     let paymentVerified = true;

//     // Uncomment this line when using real Razorpay verification
//     // paymentVerified = verifyPayment({ razorpay_order_id: razorpayOrderId, razorpay_payment_id: razorpayPaymentId, razorpay_signature: razorpaySignature });

//     if (!paymentVerified) {
//       return res.status(400).json({ message: "Payment verification failed" });
//     }

//     // ✅ Upload video if provided
//     let videoUrl = "";
//     if (videoFile) {
//       const uploadResult = await uploadVideoToCloudinary(videoFile);
//       videoUrl = uploadResult.secure_url;
//     }

//     const cleanEmail = email.trim().toLowerCase();

//     // 1️⃣ Check active user
//     const activeUser = await User.findOne({ email: cleanEmail, isDeleted: false });
//     if (activeUser) {
//       return res.status(409).json({ message: "User already exists" });
//     }

//     // 2️⃣ Check deleted user (restore)
//     const deletedUser = await User.findOne({ email: cleanEmail, isDeleted: true });
//     if (deletedUser) {
//       deletedUser.firstName = firstName;
//       deletedUser.lastName = lastName;
//       deletedUser.phone = phone;
//       deletedUser.videoUrl = videoUrl;
//       deletedUser.accountType = accountType;
//       deletedUser.paymentDone = true; // Dev Mode: mark payment done
//       deletedUser.isDeleted = false;
//       deletedUser.razorpayPaymentId = razorpayPaymentId || "dev_payment";
//       deletedUser.razorpayOrderId = razorpayOrderId || "dev_order";
//       deletedUser.razorpaySignature = razorpaySignature || "dev_signature";

//       await deletedUser.save();

//       return res.status(200).json({ message: "User restored successfully", user: deletedUser });
//     }

//     // 3️⃣ Create new user
//     const user = await User.create({
//       firstName,
//       lastName,
//       email: cleanEmail,
//       phone,
//       accountType,
//       videoUrl,
//       paymentDone: true, // Dev Mode
//       razorpayPaymentId: razorpayPaymentId || "dev_payment",
//       razorpayOrderId: razorpayOrderId || "dev_order",
//       razorpaySignature: razorpaySignature || "dev_signature",
//     });

//     res.status(201).json({ message: "User registered successfully (Dev Mode)", user });

//   } catch (error) {
//     if (error.code === 11000) {
//       return res.status(409).json({ message: "User already exists" });
//     }
//     res.status(500).json({ message: "Internal Server Error" });
//   }
// };

exports.getAllregister = async (req, res) => {
  try {
    const users = await User.find({ isDeleted: false });

    res.status(200).json({
      count: users.length,
      users
    });
  } catch (error) {
    res.status(500).json({ message: "Internal Server Error" });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      { isDeleted: true },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      message: "User deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: "Internal Server Error"
    });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;

  const {
      firstName,
      lastName,
      phone,
      videoUrl,
      accountType,
      paymentDone
    } = req.body;

    const user = await User.findOneAndUpdate(
      { _id: id, isDeleted: false },   // 👈 important
      {
        firstName,
        lastName,
        phone,
        videoUrl,
        accountType,
        paymentDone
      },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found or already deleted"
      });
    }

    res.status(200).json({
      message: "User updated successfully",
      user
    });

  } catch (error) {
    res.status(500).json({
      message: "Internal Server Error"
    });
  }
};

exports.updatePaymentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentDone } = req.body;

    // validation
    if (typeof paymentDone !== "boolean") {
      return res.status(400).json({
        message: "paymentDone must be true or false"
      });
    }

    const user = await User.findOneAndUpdate(
      { _id: id, isDeleted: false },   // only active users
      { paymentDone },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found or already deleted"
      });
    }

    res.status(200).json({
      message: "Payment status updated successfully",
      paymentDone: user.paymentDone
    });

  } catch (error) {
    res.status(500).json({
      message: "Internal Server Error"
    });
  }
};




exports.getOnereg = async (req, res) => {
  try {
    const { id } = req.params;

    // find user by id
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      message: "User fetched successfully",
      user
    });

  } catch (error) {
    res.status(500).json({
      message: "Internal Server Error"
    });
  }
};




exports.adminLogin = async (req, res) => {
  console.log("LOGIN BODY:", req.body);
  try {
    const { email, password } = req.body;

    // validation
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password required"
      });
    }

    // check admin exists
    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // compare password
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // generate token
    const token = jwt.sign(
      { adminId: admin._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    // success
    res.status(200).json({
      message: "Admin login successful",
      token
    });

  } catch (error) {
    res.status(500).json({
      message: "Internal Server Error"
    });
  }
};



