const config = require("../config")
const { readCustomerToken } = require("../utils/token")
const db = require("../config/db")
const customer = require("../models/customer")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const { asTrimmedString, isEmail, isMobile, parsePositiveInt } = require("../utils/validation")

// Extract and optionally verify the JWT. If verification fails and a token was sent,
// respond 401 so the client can clear stale tokens. If no token, call next().
const readAndVerifyCustomerToken = async (req, verify = true) => {
    const token = readCustomerToken(req)
    if (!token) return null

    let payload
    try {
        payload = jwt.verify(token, config.JWT_SECRET)
    } catch (error) {
        // Invalid token
        return { error: "unauthorized", payload: null }
    }

    if (!verify) return payload

    // ---- verify against DB -------------------------------------------------
    const [result] = await db
        .select({
            id: customer.id,
            name: customer.name,
            email: customer.email,
            mobile: customer.mobile,
            password: customer.password,
            status: customer.status,
            tokenVersion: customer.tokenVersion,
        })
        .from(customer)
        .where(
            or(
                eq(customer.email, payload.email ?? ""),
                eq(customer.mobile, payload.mobile ?? ""),
            ),
        )

    if (!result) return { error: "unauthorized", payload: null }

    if (result.status === "blocked") return { error: "blocked", payload: null }

    // token version mismatch => token revoked
    if (result.tokenVersion !== payload.tokenVersion)
        return { error: "unauthorized", payload: null }

    return { error: null, payload: result }
}

/** Guard that requires a valid, non‑expired customer JWT. */
const requireCustomer = async (req, res, next) => {
    const { error, payload } = await readAndVerifyCustomerToken(req, true)
    if (error) return res.status(401).json({ message: error })
    req.customer = payload
    return next()
}

/** Optional guard: continues if no token or if token is valid. */
const optionalCustomer = async (req, res, next) => {
    const { error, payload } = await readAndVerifyCustomerToken(req, false)
    if (error) {
        // No valid token – we simply treat the request as guest.
        // req.customer remains undefined and the downstream handler can decide.
        req.customer = undefined
        return next()
    }
    if (payload && payload.error) return res.status(401).json({ message: payload.error })
    req.customer = payload
    return next()
}

module.exports = { requireCustomer, optionalCustomer, readAndVerifyCustomerToken }
