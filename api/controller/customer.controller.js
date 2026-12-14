const config = require("../config")
const { eq, ne, and, or, desc, sql } = require("drizzle-orm")
const db = require("../config/db")
const { customer, order, product } = require("../models")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const sendEmail = require("../utils/email")
const { cookieOptions } = require("../utils/token")
const { readAndVerifyCustomerToken } = require("../middleware/customer.middleware")
const {
    asTrimmedString,
    normalizeEmail,
    normalizeMobile,
    isEmail,
    isMobile,
    isGender,
} = require("../utils/validation")
const {
    OTP_EXPIRY_MINUTES,
    OTP_RESEND_COOLDOWN,
    OTP_MAX_ATTEMPTS,
    generateOtp,
    hashOtp,
    verifyOtpValue,
    otpExpiryDate,
} = require("../utils/otp")
const { calcShipping, isValidOrderStatus } = require("../utils/orders")

const CUSTOMER_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

// Never select/return password, otp or tokenVersion to clients.
const PUBLIC_FIELDS = {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    mobile: customer.mobile,
    address: customer.address,
    gender: customer.gender,
    status: customer.status,
    createdAt: customer.createdAt,
}

const toPublicCustomer = (row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    mobile: row.mobile,
    address: row.address,
    gender: row.gender,
    status: row.status,
    createdAt: row.createdAt,
})

const parseId = (value) => {
    const id = Number.parseInt(value, 10)
    return Number.isInteger(id) && id > 0 ? id : null
}

const parsePagination = (query = {}) => {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1)
    const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10))
    return { page, limit, offset: (page - 1) * limit }
}

const paginationMeta = ({ page, limit }, total) => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
})

const signCustomerToken = (row, tokenVersion) =>
    jwt.sign(
        { id: row.id, email: row.email, role: "customer", tokenVersion },
        config.JWT_SECRET,
        { expiresIn: "7d" },
    )

const setCustomerCookie = (res, token) =>
    res.cookie("customer_token", token, cookieOptions(CUSTOMER_TOKEN_TTL_MS))

const clearOtpChallenge = (customerId) =>
    db
        .update(customer)
        .set({
            otp: null,
            otpExpiry: null,
            otpAttempts: 0,
            otpLastSentAt: null,
        })
        .where(eq(customer.id, customerId))

const orderSelect = {
    id: order.id,
    status: order.status,
    qty: order.qty,
    createdAt: order.created_id,
    productId: product.id,
    productName: product.name,
    productImage: product.images,
    productPrice: product.price,
}

const toOrderSummary = (row) => {
    const unitPrice = row.productPrice || 0
    const subtotal = unitPrice * row.qty
    const shipping = calcShipping(subtotal)

    return {
        id: row.id,
        status: row.status,
        qty: row.qty,
        createdAt: row.createdAt,
        product: row.productId
            ? {
                  id: row.productId,
                  name: row.productName,
                  images: row.productImage,
                  price: row.productPrice,
              }
            : null,
        subtotal,
        shipping,
        total: subtotal + shipping,
        payment: { method: "Cash on Delivery", status: "Pending" },
    }
}

// ---------------------------------------------------------------------------
// Email OTP authentication
// ---------------------------------------------------------------------------

/**
 * Shared OTP issuing logic for both the initial request and the resend action.
 * The raw OTP only ever exists in memory long enough to be hashed and emailed.
 */
const issueOtp = async (req, res, { resend = false } = {}) => {
    try {
        const email = normalizeEmail(req.body?.email)
        if (!isEmail(email)) {
            return res.status(400).json({ message: "Enter a valid email address" })
        }

        const [row] = await db
            .select({
                id: customer.id,
                name: customer.name,
                email: customer.email,
                status: customer.status,
                otpLastSentAt: customer.otpLastSentAt,
            })
            .from(customer)
            .where(eq(customer.email, email))

        // Only registered customers can receive an OTP. This keeps the OTP flow
        // from being used to sign up or probe unknown accounts.
        if (!row) {
            return res.status(404).json({
                message: "No account is registered with this email address",
            })
        }

        if (row.status === "blocked") {
            return res.status(403).json({
                message: "Your account has been blocked. Please contact support.",
            })
        }

        const now = Date.now()
        if (resend && row.otpLastSentAt) {
            const elapsedSeconds =
                (now - new Date(row.otpLastSentAt).getTime()) / 1000
            if (elapsedSeconds < OTP_RESEND_COOLDOWN) {
                const retryAfter = Math.ceil(OTP_RESEND_COOLDOWN - elapsedSeconds)
                res.setHeader("Retry-After", String(retryAfter))
                return res.status(429).json({
                    message: `Please wait ${retryAfter}s before requesting another code`,
                    retryAfter,
                })
            }
        }

        const otp = generateOtp()
        // Store only the keyed hash; generating a new code invalidates any
        // previous one and resets the attempt counter.
        await db
            .update(customer)
            .set({
                otp: hashOtp(otp),
                otpExpiry: otpExpiryDate(),
                otpAttempts: 0,
                otpLastSentAt: new Date(now),
            })
            .where(eq(customer.id, row.id))

        try {
            // Resolves only once Gmail accepts the message.
            await sendEmail.sendOtpEmail({
                to: row.email,
                name: row.name,
                otp,
                expiresInMinutes: OTP_EXPIRY_MINUTES,
            })
        } catch (error) {
            console.error("OTP email delivery failed:", error.message)
            // Never report success for a mail that was not sent. Clear the
            // half-created challenge so no valid OTP remains.
            await db
                .update(customer)
                .set({ otp: null, otpExpiry: null, otpAttempts: 0 })
                .where(eq(customer.id, row.id))
            return res.status(502).json({
                message: "Unable to send the verification email right now. Please try again.",
            })
        }

        return res.status(200).json({
            message: "A verification code has been sent to your registered email address",
            expiresInMinutes: OTP_EXPIRY_MINUTES,
            resendCooldown: OTP_RESEND_COOLDOWN,
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to send otp" })
    }
}

const sendCustomerOtp = (req, res) => issueOtp(req, res, { resend: false })
const resendCustomerOtp = (req, res) => issueOtp(req, res, { resend: true })

const verifyCustomerOtp = async (req, res) => {
    try {
        const email = normalizeEmail(req.body?.email)
        const otp = asTrimmedString(req.body?.otp)

        if (!isEmail(email)) {
            return res.status(400).json({ message: "Enter a valid email address" })
        }
        if (!/^\d{4,8}$/.test(otp)) {
            return res.status(400).json({
                message: "Enter the verification code sent to your email",
            })
        }

        const [row] = await db
            .select({
                id: customer.id,
                name: customer.name,
                email: customer.email,
                mobile: customer.mobile,
                address: customer.address,
                gender: customer.gender,
                status: customer.status,
                createdAt: customer.createdAt,
                tokenVersion: customer.tokenVersion,
                otp: customer.otp,
                otpExpiry: customer.otpExpiry,
                otpAttempts: customer.otpAttempts,
            })
            .from(customer)
            .where(eq(customer.email, email))

        if (!row) {
            return res.status(400).json({
                message: "Invalid or expired verification code",
            })
        }
        if (row.status === "blocked") {
            return res.status(403).json({
                message: "Your account has been blocked. Please contact support.",
            })
        }

        // No active challenge, already used, or expired.
        if (!row.otp || !row.otpExpiry) {
            return res.status(400).json({
                message: "Invalid or expired verification code",
            })
        }

        if (new Date(row.otpExpiry).getTime() < Date.now()) {
            await clearOtpChallenge(row.id)
            return res.status(400).json({
                message: "This verification code has expired. Please request a new one.",
            })
        }

        if ((row.otpAttempts || 0) >= OTP_MAX_ATTEMPTS) {
            await clearOtpChallenge(row.id)
            return res.status(429).json({
                message: "Too many incorrect attempts. Please request a new code.",
            })
        }

        if (!verifyOtpValue(otp, row.otp)) {
            const attempts = (row.otpAttempts || 0) + 1
            const exhausted = attempts >= OTP_MAX_ATTEMPTS

            await db
                .update(customer)
                .set(
                    exhausted
                        ? { otp: null, otpExpiry: null, otpAttempts: 0 }
                        : { otpAttempts: attempts },
                )
                .where(eq(customer.id, row.id))

            const attemptsRemaining = Math.max(0, OTP_MAX_ATTEMPTS - attempts)
            res.setHeader("X-OTP-Attempts-Remaining", String(attemptsRemaining))
            return res.status(401).json({
                message: exhausted
                    ? "Too many incorrect attempts. Please request a new code."
                    : "Incorrect verification code",
                attemptsRemaining,
            })
        }

        // Successful verification: consume the OTP (one-time use) and rotate the
        // session version so any previously issued token becomes invalid.
        const newVersion = (row.tokenVersion || 0) + 1
        const [updated] = await db
            .update(customer)
            .set({
                otp: null,
                otpExpiry: null,
                otpAttempts: 0,
                otpLastSentAt: null,
                tokenVersion: newVersion,
            })
            .where(eq(customer.id, row.id))
            .returning(PUBLIC_FIELDS)

        const token = signCustomerToken(updated, newVersion)
        setCustomerCookie(res, token)

        return res.status(200).json({
            message: "login success",
            result: toPublicCustomer(updated),
            token,
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to verify otp" })
    }
}

// ---------------------------------------------------------------------------
// Session / profile
// ---------------------------------------------------------------------------

const getCustomerMe = async (req, res) => {
    try {
        const [row] = await db
            .select(PUBLIC_FIELDS)
            .from(customer)
            .where(eq(customer.id, req.customer.id))

        if (!row) {
            return res.status(404).json({ message: "customer not found" })
        }

        return res.status(200).json({ message: "profile success", result: toPublicCustomer(row) })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to fetch profile" })
    }
}

const checkCustomerAuth = async (req, res) => {
    try {
        const { error, payload } = await readAndVerifyCustomerToken(req, true)
        if (error || !payload) {
            return res.status(200).json({
                message: "not authenticated",
                authenticated: false,
                result: null,
            })
        }

        const [row] = await db
            .select(PUBLIC_FIELDS)
            .from(customer)
            .where(eq(customer.id, payload.id))

        if (!row) {
            return res.status(200).json({
                message: "not authenticated",
                authenticated: false,
                result: null,
            })
        }

        return res.status(200).json({
            message: "authenticated",
            authenticated: true,
            result: toPublicCustomer(row),
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to check authentication" })
    }
}

const getCustomerDashboard = async (req, res) => {
    try {
        const customerId = req.customer.id

        const [row] = await db
            .select(PUBLIC_FIELDS)
            .from(customer)
            .where(eq(customer.id, customerId))

        if (!row) {
            return res.status(404).json({ message: "customer not found" })
        }

        // All order statistics are computed from the database for this customer.
        const [stats] = await db
            .select({
                totalOrders: sql`count(*)`.mapWith(Number),
                pendingOrders:
                    sql`count(*) filter (where ${order.status} in ('placed','confirmed','shipped'))`.mapWith(
                        Number,
                    ),
                completedOrders:
                    sql`count(*) filter (where ${order.status} = 'delivered')`.mapWith(
                        Number,
                    ),
                cancelledOrders:
                    sql`count(*) filter (where ${order.status} = 'cancelled')`.mapWith(
                        Number,
                    ),
                totalSpent:
                    sql`coalesce(sum(case when ${order.status} <> 'cancelled' then ${order.qty} * coalesce(${product.price}, 0) else 0 end), 0)`.mapWith(
                        Number,
                    ),
            })
            .from(order)
            .leftJoin(product, eq(order.product_id, product.id))
            .where(eq(order.customer_id, customerId))

        const recentOrders = await db
            .select(orderSelect)
            .from(order)
            .leftJoin(product, eq(order.product_id, product.id))
            .where(eq(order.customer_id, customerId))
            .orderBy(desc(order.id))
            .limit(5)

        return res.status(200).json({
            message: "customer dashboard success",
            result: {
                customer: toPublicCustomer(row),
                stats: {
                    totalOrders: stats.totalOrders,
                    pendingOrders: stats.pendingOrders,
                    completedOrders: stats.completedOrders,
                    cancelledOrders: stats.cancelledOrders,
                    totalSpent: stats.totalSpent,
                },
                recentOrders: recentOrders.map(toOrderSummary),
            },
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to fetch dashboard" })
    }
}

const getCustomerOrders = async (req, res) => {
    try {
        const { page, limit, offset } = parsePagination(req.query)
        const status = String(req.query.status || "").toLowerCase()

        if (status && !isValidOrderStatus(status)) {
            return res.status(400).json({ message: "invalid order status" })
        }

        // Scoped to the authenticated customer – a client-supplied id is never trusted.
        const conditions = [eq(order.customer_id, req.customer.id)]
        if (status) conditions.push(eq(order.status, status))
        const where = and(...conditions)

        const [{ total }] = await db
            .select({ total: sql`count(*)`.mapWith(Number) })
            .from(order)
            .where(where)

        const rows = await db
            .select(orderSelect)
            .from(order)
            .leftJoin(product, eq(order.product_id, product.id))
            .where(where)
            .orderBy(desc(order.id))
            .limit(limit)
            .offset(offset)

        return res.status(200).json({
            message: "my orders success",
            result: rows.map(toOrderSummary),
            pagination: paginationMeta({ page, limit }, total),
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to get orders" })
    }
}

const getCustomerOrder = async (req, res) => {
    try {
        const id = parseId(req.params.id)
        if (!id) {
            return res.status(400).json({ message: "invalid order id" })
        }

        // The customer_id predicate guarantees customers only ever see their
        // own orders, even if they guess another order's id.
        const [row] = await db
            .select({
                id: order.id,
                status: order.status,
                qty: order.qty,
                createdAt: order.created_id,
                productId: product.id,
                productName: product.name,
                productImage: product.images,
                productPrice: product.price,
                productSize: product.size,
                productColor: product.color,
                productCategory: product.category,
                productMaterial: product.material,
                productBrand: product.brand,
            })
            .from(order)
            .leftJoin(product, eq(order.product_id, product.id))
            .where(and(eq(order.id, id), eq(order.customer_id, req.customer.id)))

        if (!row) {
            return res.status(404).json({ message: "order not found" })
        }

        const unitPrice = row.productPrice || 0
        const subtotal = unitPrice * row.qty
        const shipping = calcShipping(subtotal)

        return res.status(200).json({
            message: "my order success",
            result: {
                id: row.id,
                status: row.status,
                qty: row.qty,
                createdAt: row.createdAt,
                item: row.productId
                    ? {
                          id: row.productId,
                          name: row.productName,
                          images: row.productImage,
                          price: row.productPrice,
                          size: row.productSize,
                          color: row.productColor,
                          category: row.productCategory,
                          material: row.productMaterial,
                          brand: row.productBrand,
                      }
                    : null,
                pricing: { subtotal, shipping, taxes: 0, total: subtotal + shipping },
                payment: { method: "Cash on Delivery", status: "Pending" },
            },
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to get order" })
    }
}

const updateCustomerProfile = async (req, res) => {
    try {
        const payload = req.body || {}

        const name = asTrimmedString(payload.name)
        const mobile = normalizeMobile(payload.mobile)
        const address = asTrimmedString(payload.address)
        const gender = asTrimmedString(payload.gender).toLowerCase()

        const errors = []
        if (!name) errors.push("Name is required")
        if (!isMobile(mobile)) errors.push("Valid phone number is required")
        if (address.length < 5) errors.push("Address is required (min 5 chars)")
        if (!isGender(gender)) errors.push("Gender must be male or female")

        if (errors.length) {
            return res.status(400).json({ message: errors[0], errors })
        }

        const [conflict] = await db
            .select({ id: customer.id })
            .from(customer)
            .where(and(eq(customer.mobile, mobile), ne(customer.id, req.customer.id)))

        if (conflict) {
            return res.status(409).json({
                message: "This mobile number is already in use",
            })
        }

        const [updated] = await db
            .update(customer)
            .set({ name, mobile, address, gender })
            .where(eq(customer.id, req.customer.id))
            .returning(PUBLIC_FIELDS)

        if (!updated) {
            return res.status(404).json({ message: "customer not found" })
        }

        return res.status(200).json({
            message: "profile updated successfully",
            result: toPublicCustomer(updated),
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to update profile" })
    }
}

const customerLogout = async (req, res) => {
    try {
        // Resolve the customer from the guarded request, or fall back to the raw
        // token payload so logout still revokes even a stale session.
        let customerId = req.customer?.id
        if (!customerId) {
            const { payload } = await readAndVerifyCustomerToken(req, false)
            customerId = payload?.id
        }

        // Revoke every token issued to this customer.
        if (customerId) {
            await db
                .update(customer)
                .set({ tokenVersion: sql`${customer.tokenVersion} + 1` })
                .where(eq(customer.id, customerId))
        }

        res.clearCookie("customer_token", cookieOptions())

        return res.status(200).json({ message: "logout success" })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to logout" })
    }
}

// ---------------------------------------------------------------------------
// Legacy password flows (kept working, now also issue the web cookie)
// ---------------------------------------------------------------------------

const customerRegister = async (req, res) => {
    try {
        const payload = req.body || {}

        const name = asTrimmedString(payload.name)
        const email = normalizeEmail(payload.email)
        const mobile = normalizeMobile(payload.mobile)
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

        const existingByEmail = await db
            .select({
                id: customer.id,
                status: customer.status,
                password: customer.password,
                tokenVersion: customer.tokenVersion,
            })
            .from(customer)
            .where(eq(customer.email, email))
        const existingByMobile = await db
            .select({
                id: customer.id,
                status: customer.status,
                password: customer.password,
                tokenVersion: customer.tokenVersion,
            })
            .from(customer)
            .where(eq(customer.mobile, mobile))

        const existing = existingByEmail[0] || existingByMobile[0]

        if (existing && existing.password) {
            if (existing.status === "blocked") {
                return res.status(403).json({ message: "Your account has been blocked." })
            }
            return res.status(409).json({
                message: "Email or phone already registered. Use login instead.",
            })
        }

        const hashed = await bcrypt.hash(password, 10)

        let row
        if (existing) {
            ;[row] = await db
                .update(customer)
                .set({ password: hashed, name, address, gender })
                .where(eq(customer.id, existing.id))
                .returning(PUBLIC_FIELDS)
        } else {
            ;[row] = await db
                .insert(customer)
                .values({ name, email, mobile, password: hashed, address, gender, status: "active", tokenVersion: 0 })
                .returning(PUBLIC_FIELDS)
        }

        const tokenVersion = (row.tokenVersion || 0) + 1
        await db.update(customer).set({ tokenVersion }).where(eq(customer.id, row.id))
        const token = signCustomerToken(row, tokenVersion)
        setCustomerCookie(res, token)

        return res.status(201).json({
            message: "customer registered and logged in",
            result: toPublicCustomer(row),
            token,
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to register customer" })
    }
}

const customerSignin = async (req, res) => {
    try {
        const payload = req.body || {}
        const identifier = asTrimmedString(payload.identifier || payload.email || payload.mobile)
        const password = asTrimmedString(payload.password)

        if (!identifier || !password) {
            return res.status(400).json({ message: "identifier and password are required" })
        }

        const [row] = await db
            .select({
                id: customer.id,
                name: customer.name,
                email: customer.email,
                mobile: customer.mobile,
                address: customer.address,
                gender: customer.gender,
                password: customer.password,
                status: customer.status,
                createdAt: customer.createdAt,
                tokenVersion: customer.tokenVersion,
            })
            .from(customer)
            .where(
                or(
                    eq(customer.email, identifier.toLowerCase()),
                    eq(customer.mobile, identifier),
                ),
            )

        // Generic failure – do not reveal whether the account exists.
        if (!row || !row.password) {
            return res.status(401).json({ message: "invalid credentials" })
        }

        if (row.status === "blocked") {
            return res.status(403).json({ message: "Your account has been blocked." })
        }

        const verified = await bcrypt.compare(password, row.password)
        if (!verified) {
            return res.status(401).json({ message: "invalid credentials" })
        }

        const tokenVersion = (row.tokenVersion || 0) + 1
        await db.update(customer).set({ tokenVersion }).where(eq(customer.id, row.id))
        const token = signCustomerToken(row, tokenVersion)
        setCustomerCookie(res, token)

        return res.status(200).json({
            message: "login success",
            result: toPublicCustomer(row),
            token,
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to login" })
    }
}

module.exports = {
    sendCustomerOtp,
    resendCustomerOtp,
    verifyCustomerOtp,
    checkCustomerAuth,
    getCustomerMe,
    customerProfile: getCustomerMe,
    getCustomerDashboard,
    getCustomerOrders,
    getCustomerOrder,
    updateCustomerProfile,
    customerLogout,
    customerRegister,
    customerSignin,
}
