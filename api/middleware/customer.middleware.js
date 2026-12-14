const config = require("../config")
const { eq } = require("drizzle-orm")
const { readCustomerToken } = require("../utils/token")
const db = require("../config/db")
const customer = require("../models/customer")
const jwt = require("jsonwebtoken")

// Extract and optionally verify the customer JWT. If verification fails and a
// token was sent, respond 401 so the client can clear stale tokens. If no token
// is present, return a null payload and let the caller decide.
const readAndVerifyCustomerToken = async (req, verify = true) => {
    const token = readCustomerToken(req)
    if (!token) return { error: null, payload: null }

    let payload
    try {
        payload = jwt.verify(token, config.JWT_SECRET)
    } catch (error) {
        return { error: "unauthorized", payload: null }
    }

    // Role separation: an admin token (or any other token) must never be
    // accepted here, even if its numeric id happens to match a customer id.
    if (payload.role !== "customer") {
        return { error: "unauthorized", payload: null }
    }

    if (!verify) return { error: null, payload }

    const [result] = await db
        .select({
            id: customer.id,
            name: customer.name,
            email: customer.email,
            mobile: customer.mobile,
            address: customer.address,
            gender: customer.gender,
            status: customer.status,
            tokenVersion: customer.tokenVersion,
        })
        .from(customer)
        .where(eq(customer.id, payload.id))

    if (!result) return { error: "unauthorized", payload: null }

    if (result.status === "blocked") return { error: "blocked", payload: null }

    // token version mismatch => token revoked
    if (result.tokenVersion !== payload.tokenVersion) {
        return { error: "unauthorized", payload: null }
    }

    return { error: null, payload: result }
}

/** Guard that requires a valid, non-expired customer session. */
const requireCustomer = async (req, res, next) => {
    try {
        const { error, payload } = await readAndVerifyCustomerToken(req, true)
        if (error || !payload) {
            return res
                .status(error === "blocked" ? 403 : 401)
                .json({ message: error === "blocked" ? "blocked" : "unauthorized" })
        }
        req.customer = payload
        return next()
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to authenticate" })
    }
}

/** Optional guard: continues as a guest when no valid token is present. */
const optionalCustomer = async (req, res, next) => {
    try {
        const { error, payload } = await readAndVerifyCustomerToken(req, true)
        // Invalid/expired/absent token simply means "not signed in".
        req.customer = error ? undefined : payload || undefined
        return next()
    } catch (error) {
        console.error(error)
        req.customer = undefined
        return next()
    }
}

module.exports = { requireCustomer, optionalCustomer, readAndVerifyCustomerToken }
