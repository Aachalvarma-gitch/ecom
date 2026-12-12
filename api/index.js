const express = require("express")
const config = require("./config")
const cookieParser = require("cookie-parser")
const cors = require("cors")
const rateLimit = require("./middleware/rateLimit.middleware")
const {
    securityHeaders,
    notFound,
    errorHandler,
} = require("./middleware/security.middleware")

const app = express()

const allowedOrigins = [
    config.FRONTEND_URL,
    config.FRONTEND_LOCAL_URL,
    config.FRONTEND_LIVE_URL,
]
    .filter(Boolean)
    .map((origin) => origin.replace(/\/$/, ""))

app.disable("x-powered-by")
app.set("trust proxy", 1)

// API responses are dynamic. Disable ETag/304 revalidation so clients never
// serve stale JSON (e.g. products cached before images were added).
app.set("etag", false)
app.use((req, res, next) => {
    res.set("Cache-Control", "no-store")
    next()
})

app.use(securityHeaders)
app.use(
    cors({
        origin: (origin, callback) => {
            // Native apps and server-to-server calls have no Origin header.
            if (!origin) return callback(null, true)
            const normalized = origin.replace(/\/$/, "")
            if (allowedOrigins.includes(normalized)) {
                return callback(null, true)
            }
            return callback(new Error("Origin not allowed"))
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        maxAge: 600,
    }),
)
app.use(cookieParser())
app.use(express.json({ limit: "1mb" }))
app.use(express.urlencoded({ extended: false, limit: "1mb" }))
app.use(
    rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 1000,
        keyPrefix: "global",
    }),
)

app.get("/health", async (req, res) => {
    return res.json({
        message: "server running",
        envirment: config.NODE_ENVL,
        frontend: config.FRONTEND_URL,
    })
})

app.use("/auth", require("./routes/auth.route"))
app.use("/admin", require("./routes/admin.route"))
app.use("/customer", require("./routes/customer.route"))
app.use("/public", require("./routes/public.route"))

app.use(notFound)
app.use(errorHandler)

if (require.main === module) {
    app.listen(config.PORT, () => {
        console.log(`app running on port ${config.PORT}`)
    })
}

module.exports = app
