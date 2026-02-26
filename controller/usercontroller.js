const User = require("../model/user");

const Admin = require("../model/admin");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");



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


exports.registerUser = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      accountType,
      videoFile, // optional: sent from frontend
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature,
    } = req.body;

    // ✅ Required fields
    if (!firstName || !lastName || !email || !phone || !accountType) {
      return res.status(400).json({ message: "All required fields must be filled" });
    }

    if (!["agent", "vendor"].includes(accountType)) {
      return res.status(400).json({ message: "Invalid account type" });
    }

    // ✅ Verify payment
    if (!verifyPayment({ razorpay_order_id: razorpayOrderId, razorpay_payment_id: razorpayPaymentId, razorpay_signature: razorpaySignature })) {
      return res.status(400).json({ message: "Payment verification failed" });
    }

    // ✅ Upload video if provided
    let videoUrl = "";
    if (videoFile) {
      const uploadResult = await uploadVideoToCloudinary(videoFile);
      videoUrl = uploadResult.secure_url;
    }

    const cleanEmail = email.trim().toLowerCase();

    // 1️⃣ Check active user
    const activeUser = await User.findOne({ email: cleanEmail, isDeleted: false });
    if (activeUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    // 2️⃣ Check deleted user (restore)
    const deletedUser = await User.findOne({ email: cleanEmail, isDeleted: true });
    if (deletedUser) {
      deletedUser.firstName = firstName;
      deletedUser.lastName = lastName;
      deletedUser.phone = phone;
      deletedUser.videoUrl = videoUrl;
      deletedUser.accountType = accountType;
      deletedUser.paymentDone = true; // after successful payment
      deletedUser.isDeleted = false;
      deletedUser.razorpayPaymentId = razorpayPaymentId;
      deletedUser.razorpayOrderId = razorpayOrderId;
      deletedUser.razorpaySignature = razorpaySignature;

      await deletedUser.save();

      return res.status(200).json({ message: "User restored successfully", user: deletedUser });
    }

    // 3️⃣ Create new user
    const user = await User.create({
      firstName,
      lastName,
      email: cleanEmail,
      phone,
      accountType,
      videoUrl,
      paymentDone: true,
      razorpayPaymentId,
      razorpayOrderId,
      razorpaySignature,
    });

    res.status(201).json({ message: "User registered successfully", user });

  } catch (error) {
    // Duplicate key error handling
    if (error.code === 11000) {
      return res.status(409).json({ message: "User already exists" });
    }

    res.status(500).json({ message: error.message });
  }
};



exports.getAllregister = async (req, res) => {
  try {
    const users = await User.find({ isDeleted: false });

    res.status(200).json({
      count: users.length,
      users
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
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
      message: error.message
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
      message: error.message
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
      message: error.message
    });
  }
};


exports.adminregister = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required" });
    }

    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(409).json({ message: "Admin already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const admin = await Admin.create({
      email,
      password: hashedPassword
    });

    res.status(201).json({
      message: "Admin created successfully",
      admin
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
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
      message: error.message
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
      message: error.message
    });
  }
};



