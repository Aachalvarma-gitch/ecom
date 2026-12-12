const config = require("../config")

const securityHeaders = (req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff")
    res.setHeader("X-Frame-Options", "DENY")
    res.setHeader("Referrer-Policy", "no-referrer")
    res.setHeader(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=()",
    )
    res.setHeader("Cross-Origin-Resource-Policy", "same-site")
    res.setHeader("X-DNS-Prefetch-Control", "off")
    if (config.NODE_ENVL === "production") {
        res.setHeader(
            "Strict-Transport-Security",
            "max-age=31536000; includeSubDomains",
        )
    }
    next()
}

const notFound = (req, res) => {
    return res.status(404).json({ message: "route not found" })
}

const errorHandler = (error, req, res, next) => {
    if (res.headersSent) return next(error)

    console.error(error)

    if (error?.type === "entity.too.large") {
        return res.status(413).json({ message: "request body too large" })
    }

    if (error?.name === "MulterError") {
        return res.status(400).json({ message: error.message })
    }

    if (error?.message === "Only image files are allowed") {
        return res.status(400).json({ message: error.message })
    }

    if (error?.message === "Origin not allowed") {
        return res.status(403).json({ message: "origin not allowed" })
    }

    return res.status(500).json({ message: "internal server error" })
}

module.exports = { securityHeaders, notFound, errorHandler }
