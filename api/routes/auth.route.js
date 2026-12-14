const { Router } = require("express")
const { adminLogin, adminLogout, adminChangePAssword } = require("../controller/auth.controller")
const {
    sendCustomerOtp,
    verifyCustomerOtp,
} = require("../controller/customer.controller")
const router = Router()

router
    .post("/admin/signin", adminLogin)
    .post("/admin/signout", adminLogout)
    .post("/admin/change-password", adminChangePAssword)
    // Legacy aliases for the OTP endpoints – the canonical routes live under
    // /customer. They share the exact same controller to avoid duplication.
    .post("/customer/send-otp", sendCustomerOtp)
    .post("/customer/verify-otp", verifyCustomerOtp)

module.exports = router
