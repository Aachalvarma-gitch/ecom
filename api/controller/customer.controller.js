const config = require("../config")
const { eq, or } = require("drizzle-orm")
const db = require("../config/db")
const customer = require("../models/customer")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const { asTrimmedString, normalizeEmail, normalizeMobile, isEmail, isMobile, parsePositiveInt } = require("../utils/validation")
const { logAdminAction } = require("../utils/audit")

// ---------- register ----------
const customerRegister = async (req, res) => {
    try {
        const payload = req.body || {}

        const name = asTrimmedString(payload.name)
        const email = asTrimmedString(payload.email)
        const mobile = asTrimmedString(payload.mobile)
        const password = asTrimmedString(payload.password)
        const address = asTrimmedString(payload.address)
        const gender = asTrimmedString(payload.gender).toLowerCase()

        const errors = []
        if (!name) errors.push("Name is required")
        if (!isEmail(email)) errors.push("Valid email is required")
        if (!isMobile(mobile)) errors.push("Valid phone number is required")
        if (address.length < 5) errors.push("Address is required (min 5 chars)")
        if (!isGender(gender)) errors.push("Gender must be male or female")
        if (!password || password.length < 8) errors.push("Password must be at least 8 characters")

        if (errors.length) {
            return res.status(400).json({ message: errors[0], errors })
        }

        // Check if a customer record already exists with this email OR mobile
        const existingByEmail = await db
            .select({ id: customer.id, status: customer.status, password: customer.password })
            .from(customer)
            .where(eq(customer.email, email))
        const existingByMobile = await db
            .select({ id: customer.id, status: customer.status, password: customer.password })
            .from(customer)
            .where(eq(customer.mobile, mobile))

        let existingId, existingStatus, existingPassword

        if (existingByEmail.length) {
            existingId = existingByEmail[0].id
            existingStatus = existingByEmail[0].status
            existingPassword = existingByEmail[0].password
        } else if (existingByMobile.length) {
            existingId = existingByMobile[0].id
            existingStatus = existingByMobile[0].status
            existingPassword = existingByMobile[0].password
        }

        // ---------- case 1: record exists with a password ----------
        if (existingId && existingPassword) {
            if (existingStatus === "blocked") {
                return res.status(403).json({ message: "Your account has been blocked." })
            }
            return res.status(409).json({ message: "Email or phone already registered. Use login instead." })
        }

        // ---------- case 2: record exists without a password (guest) ----------
        if (existingId && !existingPassword) {
            // Claim the existing record and set a password
            await db
                .update(customer)
                .set({ password: await bcrypt.hash(password, 10), name, address, gender })
                .where(eq(customer.id, existingId))
            // after claiming, treat as new login; sign token
            const token = jwt.sign(
                { id: existingId, role: "customer", tokenVersion: 0 },
                config.JWT_SECRET,
                { expiresIn: "7d" },
            )
            const customerRow = await db
                .select({ id: customer.id, name: customer.name, email: customer.email, mobile: customer.mobile, status: customer.status })
                .from(customer)
                .where(eq(customer.id, existingId))
            return res.status(201).json({
                message: "account created and logged in",
                result: customerRow[0],
                token,
            })
        }

        // ---------- case 3: no existing record – create fresh ----------
        const hashed = await bcrypt.hash(password, 10)
        const [created] = await db
            .insert(customer)
            .values({ name, email, mobile, password: hashed, address, gender, status: "active", tokenVersion: 0 })
            .returning({ id: customer.id, name: customer.name, email: customer.email, mobile: customer.mobile, status: customer.status })

        const token = jwt.sign(
            { id: created.id, role: "customer", tokenVersion: 0 },
            config.JWT_SECRET,
            { expiresIn: "7d" },
        )

        return res.status(201).json({
            message: "customer registered and logged in",
            result: created,
            token,
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to register customer" })
    }
}

// ---------- signin ----------
const customerSignin = async (req, res) => {
    try {
        const payload = req.body || {}
        const identifier = asTrimmedString(payload.identifier || payload.email || payload.mobile)
        const password = asTrimmedString(payload.password)

        if (!identifier || !password) {
            return res.status(400).json({ message: "identifier and password are required" })
        }

        // find by email (lowercase) or mobile (trimmed)
        const [customerRow] = await db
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
                    eq(customer.email, identifier.toLowerCase()),
                    eq(customer.mobile, identifier),
                ),
            )

        if (!customerRow) {
            // generic failure – do not reveal whether email or password was wrong
            return res.status(401).json({ message: "invalid credentials" })
        }

        if (customerRow.status === "blocked") {
            return res.status(403).json({ message: "Your account has been blocked." })
        }

        const verify = await bcrypt.compare(password, customerRow.password)
        if (!verify) {
            return res.status(401).json({ message: "invalid credentials" })
        }

        // token version check – if the DB version differs, token is stale
        if (customerRow.tokenVersion !== payload?.tokenVersion) {
            return res.status(401).json({ message: "token revoked, please login again" })
        }

        // sign new token with fresh version
        const newVersion = customerRow.tokenVersion + 1
        const token = jwt.sign(
            { id: customerRow.id, role: "customer", tokenVersion: newVersion },
            config.JWT_SECRET,
            { expiresIn: "7d" },
        )

        // Increment version so the old token becomes invalid on next call
        await db
            .update(customer)
            .set({ tokenVersion: newVersion })
            .where(eq(customer.id, customerRow.id))

        // remove old password from response
        const safe = {
            id: customerRow.id,
            name: customerRow.name,
            email: customerRow.email,
            mobile: customerRow.mobile,
            status: customerRow.status,
        }

        return res.status(200).json({
            message: "login success",
            result: safe,
            token,
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to login" })
    }
}

// ---------- profile ----------
const customerProfile = async (req, res) => {
    try {
        if (!req.customer) {
            return res.status(401).json({ message: "unauthorized" })
        }
        const safe = {
            id: req.customer.id,
            name: req.customer.name,
            email: req.customer.email,
            mobile: req.customer.mobile,
            address: req.customer.address,
            gender: req.customer.gender,
            status: req.customer.status,
        }
        return res.status(200).json({ message: "profile success", result: safe })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to fetch profile" })
    }
}

// ---------- logout ----------
const customerLogout = async (req, res) => {
    try {
        if (req.customer) {
            const newVersion = (req.customer.tokenVersion || 0) + 1
            await db
                .update(customer)
                .set({ tokenVersion: newVersion })
                .where(eq(customer.id, req.customer.id))
        }
        // clear the cookie regardless
        res.clearCookie("customer_token", {
            httpOnly: true,
            secure: config.NODE_ENVL === "production",
            sameSite: config.NODE_ENVL === "production" ? "none" : "lax",
            path: "/",
        })
        return res.status(200).json({ message: "logout success" })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to logout" })
    }
}

module.exports = { customerRegister, customerSignin, customerProfile, customerLogout }
