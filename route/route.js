const express = require("express")
const usercontroller = require('../controller/usercontroller')
const paymentcontroller = require('../controller/paymentcontroller')
const { verifyAdmin } = require("../middleware/authMiddleware");
const rateLimit = require('express-rate-limit');

// 🛑 SECURITY FIX: Brute Force Protection for Authentication
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 mins
    max: 10, // 5 attempts per IP
    message: { message: "Too many login attempts, please try again later" },
});

const router = express.Router()

router.post('/users/register', usercontroller.registerUser)
router.post("/users/payment/create-order", paymentcontroller.createOrder);
router.post("/users/payment/verify", paymentcontroller.verifyPayment);
router.post("/users/register-with-payment", paymentcontroller.verifyAndRegister);
router.get('/admin/users', verifyAdmin, usercontroller.getAllregister)
router.get("/admin/users/:id", verifyAdmin, usercontroller.getOnereg);
router.delete("/admin/users/:id", verifyAdmin, usercontroller.deleteUser);
router.put("/updateuser/:id", verifyAdmin, usercontroller.updateUser);
router.patch("/admin/users/:id/payment", verifyAdmin, usercontroller.updatePaymentStatus);

router.post('/admin/login', loginLimiter, usercontroller.adminLogin)




module.exports = router