const { Router } = require("express")
const rateLimit = require("../middleware/rateLimit.middleware")
const { requireCustomer } = require("../middleware/customer.middleware")
const { normalizeEmail } = require("../utils/validation")
const {
    sendCustomerOtp,
    resendCustomerOtp,
    verifyCustomerOtp,
    checkCustomerAuth,
    getCustomerMe,
    getCustomerDashboard,
    getCustomerOrders,
    getCustomerOrder,
    updateCustomerProfile,
    customerLogout,
    customerRegister,
    customerSignin,
} = require("../controller/customer.controller")

const router = Router()

const emailKey = (req) =>
    `${req.ip || "unknown"}:${normalizeEmail(req.body?.email) || "anonymous"}`

// Dedicated throttles for the OTP surface so brute-force and enumeration are
// expensive. Layered on top of the global limiter.
const otpRequestLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    keyPrefix: "otp-send",
    keyGenerator: emailKey,
    message: "too many otp requests, please try again later",
})

const otpVerifyLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    keyPrefix: "otp-verify",
    keyGenerator: emailKey,
    message: "too many verification attempts, please try again later",
})

// ---- public OTP authentication ----
router.post("/send-otp", otpRequestLimit, sendCustomerOtp)
router.post("/resend-otp", otpRequestLimit, resendCustomerOtp)
router.post("/verify-otp", otpVerifyLimit, verifyCustomerOtp)
router.get("/check-auth", checkCustomerAuth)

// Legacy password endpoints (kept working).
router.post("/register", customerRegister)
router.post("/signin", customerSignin)

// ---- authenticated customer area (always scoped to the session customer) ----
router.get("/me", requireCustomer, getCustomerMe)
router.get("/profile", requireCustomer, getCustomerMe)
router.put("/profile", requireCustomer, updateCustomerProfile)
router.get("/dashboard", requireCustomer, getCustomerDashboard)
router.get("/orders", requireCustomer, getCustomerOrders)
router.get("/orders/:id", requireCustomer, getCustomerOrder)
router.post("/logout", customerLogout)
router.post("/signout", customerLogout)

module.exports = router
