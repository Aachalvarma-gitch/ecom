require("dotenv").config({})

const nodeEnv = process.env.NODE_ENVL || process.env.NODE_ENV || "development"

const config = {
    FRONTEND_LIVE_URL: process.env.FRONTEND_LIVE_URL,
    FRONTEND_LOCAL_URL: process.env.FRONTEND_LOCAL_URL,
    NODE_ENVL: nodeEnv,
    NODE_ENV: nodeEnv,
    PORT: Number.parseInt(process.env.PORT, 10) || 5000,
    DATABASE_URL: process.env.DATABASE_URL,
    FRONTEND_URL:
        nodeEnv === "development"
            ? process.env.FRONTEND_LOCAL_URL
            : process.env.FRONTEND_LIVE_URL,
    ADMIN_NAME: process.env.ADMIN_NAME,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    JWT_SECRET: process.env.JWT_SECRET,

    CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
    CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,

    EMAIL:process.env.EMAIL,
    EMAIL_PASS:process.env.EMAIL_PASS,

    // ---- Customer OTP authentication ----
    APP_NAME: process.env.APP_NAME || "ShopEase",
    OTP_LENGTH: Number.parseInt(process.env.OTP_LENGTH, 10) || 6,
    OTP_EXPIRY_MINUTES: Number.parseInt(process.env.OTP_EXPIRY_MINUTES, 10) || 10,
    OTP_RESEND_COOLDOWN: Number.parseInt(process.env.OTP_RESEND_COOLDOWN, 10) || 60,
    OTP_MAX_ATTEMPTS: Number.parseInt(process.env.OTP_MAX_ATTEMPTS, 10) || 5,
}

if (!config.JWT_SECRET) {
    throw new Error("JWT_SECRET is required")
}

module.exports = config
