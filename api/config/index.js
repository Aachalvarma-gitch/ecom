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
}

if (!config.JWT_SECRET) {
    throw new Error("JWT_SECRET is required")
}

module.exports = config
