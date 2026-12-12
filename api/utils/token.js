const config = require("../config")

const readToken = (req) => {
    const header = req.headers.authorization
    if (header && header.startsWith("Bearer ")) {
        return header.slice(7).trim()
    }
    return req.cookies?.token
}

const readCustomerToken = (req) => {
    const header = req.headers.authorization
    if (header && header.startsWith("Bearer ")) {
        return header.slice(7).trim()
    }
    return req.cookies?.customer_token
}

const isProduction = () => config.NODE_ENVL === "production"

const cookieOptions = (maxAge) => ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: isProduction() ? "none" : "lax",
    path: "/",
    ...(maxAge ? { maxAge } : {}),
})

module.exports = { readToken, readCustomerToken, cookieOptions, isProduction }
