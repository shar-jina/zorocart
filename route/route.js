const express=require("express")
const usercontroller=require('../controller/usercontroller')
const paymentcontroller=require('../controller/paymentcontroller')
const { verifyAdmin } = require("../middleware/authMiddleware");

const router=express.Router()

router.post('/users/register',usercontroller.registerUser)
router.post("/users/payment/create-order", paymentcontroller.createOrder);
router.post("/users/payment/verify", paymentcontroller.verifyPayment);
router.get('/admin/users',verifyAdmin,usercontroller.getAllregister)
router.get("/admin/users/:id", verifyAdmin, usercontroller.getOnereg);
router.delete("/admin/users/:id", verifyAdmin, usercontroller.deleteUser);
router.put("/updateuser/:id", verifyAdmin, usercontroller.updateUser);
router.patch("/admin/users/:id/payment",verifyAdmin,usercontroller.updatePaymentStatus);

router.post('/admin/register',usercontroller.adminregister)
router.post('/admin/login',usercontroller.adminLogin)




module.exports=router