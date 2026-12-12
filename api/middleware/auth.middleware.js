const jwt = require("jsonwebtoken")
const { eq } = require("drizzle-orm")
const config = require("../config")
const db = require("../config/db")
const admin = require("../models/admin")

const readToken = (req) => {
    const header = req.headers.authorization
    if (header && header.startsWith("Bearer ")) {
        return header.slice(7).trim()
    }
    return req.cookies?.token
}

// Admin-only guard. Accepts the httpOnly login cookie or a Bearer token so the
// same authentication works for the browser and other clients.
const requireAdmin = async (req, res, next) => {
    try {
        const token = readToken(req)
        if (!token) {
            return res.status(401).json({ message: "unauthorized" })
        }

        let payload
        try {
            payload = jwt.verify(token, config.JWT_SECRET)
        } catch (error) {
            return res.status(401).json({ message: "unauthorized" })
        }

        const [result] = await db
            .select({ id: admin.id, name: admin.name, email: admin.email, tokenVersion: admin.tokenVersion })
            .from(admin)
            .where(eq(admin.id, payload.id))

        if (!result) {
            return res.status(401).json({ message: "unauthorized" })
        }

        if (result.tokenVersion !== payload.tokenVersion) {
            return res.status(401).json({ message: "unauthorized - token revoked" })
        }

        req.admin = result
        return next()
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to authenticate" })
    }
}

module.exports = requireAdmin
