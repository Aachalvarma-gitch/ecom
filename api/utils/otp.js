const crypto = require("crypto")
const config = require("../config")

// OTP policy is fully driven by environment configuration with safe defaults.
const OTP_LENGTH = Math.min(8, Math.max(4, config.OTP_LENGTH || 6))
const OTP_EXPIRY_MINUTES = Math.max(1, config.OTP_EXPIRY_MINUTES || 10)
const OTP_RESEND_COOLDOWN = Math.max(0, config.OTP_RESEND_COOLDOWN || 60)
const OTP_MAX_ATTEMPTS = Math.max(1, config.OTP_MAX_ATTEMPTS || 5)

/**
 * Generate a numeric OTP using a cryptographically secure RNG.
 * Uses crypto.randomInt which is uniform and impossible to predict.
 */
const generateOtp = () => {
    const min = 10 ** (OTP_LENGTH - 1)
    const max = 10 ** OTP_LENGTH
    return String(crypto.randomInt(min, max))
}

/**
 * OTPs are never stored in plaintext. We keep an HMAC-SHA256 digest keyed with
 * the server secret so a database leak alone cannot reveal or forge a code.
 */
const hashOtp = (otp) =>
    crypto.createHmac("sha256", config.JWT_SECRET).update(String(otp)).digest("hex")

/** Constant-time comparison of a candidate OTP against the stored digest. */
const verifyOtpValue = (otp, storedHash) => {
    if (!otp || !storedHash) return false
    const candidate = Buffer.from(hashOtp(otp))
    const stored = Buffer.from(String(storedHash))
    if (candidate.length !== stored.length) return false
    return crypto.timingSafeEqual(candidate, stored)
}

/** Absolute expiry timestamp for a freshly generated OTP. */
const otpExpiryDate = () => new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000)

module.exports = {
    OTP_LENGTH,
    OTP_EXPIRY_MINUTES,
    OTP_RESEND_COOLDOWN,
    OTP_MAX_ATTEMPTS,
    generateOtp,
    hashOtp,
    verifyOtpValue,
    otpExpiryDate,
}
