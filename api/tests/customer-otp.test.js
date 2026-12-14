// Customer OTP authentication – integration tests.
//
// Runs the real Express app against the real database. Gmail delivery is the
// only thing stubbed: the email helper is replaced in-process so the tests can
// read the generated OTP without sending mail. Everything else (hashing,
// expiry, attempt limits, cookies, ownership checks) runs for real.
//
//   npm test            (from /api)
//
// Set OTP_TEST_SEND_EMAIL=1 to additionally exercise a real Gmail delivery
// through the existing Nodemailer transport.

const { test, before, after } = require("node:test")
const assert = require("node:assert/strict")
const { eq, inArray } = require("drizzle-orm")

const app = require("../index")
const db = require("../config/db")
const { customer, order, product, admin } = require("../models")
const email = require("../utils/email")
const otpUtil = require("../utils/otp")

let server
let base
let lastOtp = null
let counter = 0

const realSendOtpEmail = email.sendOtpEmail

const api = async (method, path, { body, token, cookie } = {}) => {
    const headers = {}
    if (body !== undefined) headers["Content-Type"] = "application/json"
    if (token) headers.Authorization = `Bearer ${token}`
    if (cookie) headers.Cookie = cookie

    const res = await fetch(`${base}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
    })

    const text = await res.text()
    let json = null
    try {
        json = text ? JSON.parse(text) : null
    } catch {
        json = text
    }

    const setCookies = res.headers.getSetCookie
        ? res.headers.getSetCookie()
        : [res.headers.get("set-cookie")].filter(Boolean)

    return { status: res.status, json, headers: res.headers, setCookies }
}

const createCustomerRow = async (overrides = {}) => {
    counter += 1
    const stamp = `${Date.now()}${counter}`
    const row = {
        name: overrides.name || "OTP Tester",
        email: overrides.email || `otp.test.${stamp}@example.com`,
        mobile: overrides.mobile || `9${stamp.slice(-9)}`,
        address: "221B Test Street, Testville",
        gender: "male",
        status: overrides.status || "active",
    }
    const [created] = await db.insert(customer).values(row).returning()
    return created
}

const loginWithOtp = async (row) => {
    const send = await api("POST", "/customer/send-otp", { body: { email: row.email } })
    assert.equal(send.status, 200, JSON.stringify(send.json))
    assert.ok(lastOtp, "expected an OTP to be captured by the stub")
    const verify = await api("POST", "/customer/verify-otp", {
        body: { email: row.email, otp: lastOtp },
    })
    assert.equal(verify.status, 200, JSON.stringify(verify.json))
    return {
        token: verify.json.token,
        cookie: verify.setCookies
            .find((c) => c.startsWith("customer_token="))
            ?.split(";")[0],
    }
}

before(async () => {
    // Stub the mailer; keep a handle on the generated code.
    email.sendOtpEmail = async ({ otp }) => {
        lastOtp = otp
        return { messageId: "stub" }
    }

    server = app.listen(0)
    await new Promise((resolve) => server.once("listening", resolve))
    base = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
    email.sendOtpEmail = realSendOtpEmail

    // Clean up only the rows this suite created.
    const ids = tracked.map((row) => row.id)
    if (ids.length) {
        await db.delete(order).where(inArray(order.customer_id, ids))
        await db.delete(customer).where(inArray(customer.id, ids))
    }

    await new Promise((resolve) => server.close(resolve))
})

// Track every test customer for cleanup.
const tracked = []
const makeCustomer = async (overrides) => {
    const row = await createCustomerRow(overrides)
    tracked.push(row)
    return row
}

test("unauthenticated protected endpoints return 401", async () => {
    for (const path of ["/customer/me", "/customer/dashboard", "/customer/orders"]) {
        const res = await api("GET", path)
        assert.equal(res.status, 401, path)
    }
    const put = await api("PUT", "/customer/profile", {
        body: { name: "X", mobile: "9876543210", address: "abcdefg", gender: "male" },
    })
    assert.equal(put.status, 401)
})

test("check-auth reports anonymous state without an error", async () => {
    const res = await api("GET", "/customer/check-auth")
    assert.equal(res.status, 200)
    assert.equal(res.json.authenticated, false)
})

test("send-otp validates the email format", async () => {
    const res = await api("POST", "/customer/send-otp", { body: { email: "not-an-email" } })
    assert.equal(res.status, 400)
})

test("send-otp does not email a non-registered address", async () => {
    lastOtp = null
    const res = await api("POST", "/customer/send-otp", {
        body: { email: `nobody.${Date.now()}@example.com` },
    })
    assert.equal(res.status, 404)
    assert.equal(lastOtp, null)
})

test("correct OTP authenticates, sets a cookie and cannot be reused", async () => {
    const row = await makeCustomer()
    const { token, cookie } = await loginWithOtp(row)
    assert.ok(token)
    assert.ok(cookie, "expected an httpOnly customer_token cookie")

    const me = await api("GET", "/customer/me", { cookie })
    assert.equal(me.status, 200)
    assert.equal(me.json.result.email, row.email)
    assert.equal(me.json.result.password, undefined)

    const reused = await api("POST", "/customer/verify-otp", {
        body: { email: row.email, otp: lastOtp },
    })
    assert.equal(reused.status, 400)
})

test("incorrect OTP is rejected and attempts are limited", async () => {
    const row = await makeCustomer()
    await api("POST", "/customer/send-otp", { body: { email: row.email } })
    const wrong = lastOtp === "000000" ? "111111" : "000000"

    let lastStatus = 0
    for (let i = 0; i < otpUtil.OTP_MAX_ATTEMPTS; i += 1) {
        const res = await api("POST", "/customer/verify-otp", {
            body: { email: row.email, otp: wrong },
        })
        lastStatus = res.status
    }
    assert.equal(lastStatus, 401, "final wrong attempt before exhaustion is a 401")

    // Attempts exhausted -> challenge cleared.
    const exhausted = await api("POST", "/customer/verify-otp", {
        body: { email: row.email, otp: wrong },
    })
    assert.equal(exhausted.status, 400)
})

test("expired OTP is rejected", async () => {
    const row = await makeCustomer()
    await db
        .update(customer)
        .set({
            otp: otpUtil.hashOtp("123456"),
            otpExpiry: new Date(Date.now() - 60_000),
            otpAttempts: 0,
        })
        .where(eq(customer.id, row.id))

    const res = await api("POST", "/customer/verify-otp", {
        body: { email: row.email, otp: "123456" },
    })
    assert.equal(res.status, 400)
    assert.match(res.json.message, /expired/i)
})

test("resend cooldown is enforced", async () => {
    const row = await makeCustomer()
    await api("POST", "/customer/send-otp", { body: { email: row.email } })
    const resend = await api("POST", "/customer/resend-otp", { body: { email: row.email } })
    assert.equal(resend.status, 429)
    assert.ok(resend.json.retryAfter > 0)
})

test("email delivery failure is surfaced and the challenge is cleared", async () => {
    const row = await makeCustomer()
    const original = email.sendOtpEmail
    email.sendOtpEmail = async () => {
        throw new Error("smtp down")
    }
    const res = await api("POST", "/customer/send-otp", { body: { email: row.email } })
    email.sendOtpEmail = original
    assert.equal(res.status, 502)

    const [stored] = await db
        .select({ otp: customer.otp })
        .from(customer)
        .where(eq(customer.id, row.id))
    assert.equal(stored.otp, null)
})

test("dashboard and orders return real, customer-scoped data", async () => {
    const row = await makeCustomer()
    const { token } = await loginWithOtp(row)
    const [prod] = await db.select().from(product).limit(1)

    if (prod) {
        await db.insert(order).values([
            { customer_id: row.id, product_id: prod.id, qty: 2, status: "delivered" },
            { customer_id: row.id, product_id: prod.id, qty: 1, status: "placed" },
        ])
    }

    const dashboard = await api("GET", "/customer/dashboard", { token })
    assert.equal(dashboard.status, 200)
    const stats = dashboard.json.result.stats
    assert.equal(stats.totalOrders, prod ? 2 : 0)
    assert.equal(stats.completedOrders, prod ? 1 : 0)
    assert.equal(stats.pendingOrders, prod ? 1 : 0)
    assert.equal(typeof stats.totalSpent, "number")

    const orders = await api("GET", "/customer/orders?page=1&limit=10", { token })
    assert.equal(orders.status, 200)
    assert.ok(Array.isArray(orders.json.result))
    assert.ok(orders.json.pagination)
})

test("a customer cannot read another customer's order", async () => {
    const a = await makeCustomer()
    const b = await makeCustomer()
    const { token: tokenA } = await loginWithOtp(a)

    const [prod] = await db.select().from(product).limit(1)
    if (!prod) return

    const [orderB] = await db
        .insert(order)
        .values({ customer_id: b.id, product_id: prod.id, qty: 1, status: "placed" })
        .returning()

    const res = await api("GET", `/customer/orders/${orderB.id}`, { token: tokenA })
    assert.equal(res.status, 404)

    const own = await api("GET", `/customer/orders/${orderB.id}`, {
        token: (await loginWithOtp(b)).token,
    })
    assert.equal(own.status, 200)
})

test("profile update validates and persists, logout revokes the session", async () => {
    const row = await makeCustomer()
    const { token, cookie } = await loginWithOtp(row)

    const invalid = await api("PUT", "/customer/profile", {
        token,
        body: { name: "", mobile: "abc", address: "x", gender: "male" },
    })
    assert.equal(invalid.status, 400)

    const updated = await api("PUT", "/customer/profile", {
        token,
        body: {
            name: "Updated Name",
            mobile: row.mobile,
            address: "New address 12345",
            gender: "female",
        },
    })
    assert.equal(updated.status, 200)
    assert.equal(updated.json.result.name, "Updated Name")
    assert.equal(updated.json.result.gender, "female")

    const logout = await api("POST", "/customer/logout", { token })
    assert.equal(logout.status, 200)

    const me = await api("GET", "/customer/me", { cookie })
    assert.equal(me.status, 401)
})

test("admin authentication remains available", async () => {
    const res = await api("POST", "/auth/admin/signin", {
        body: { email: "definitely-not-admin@example.com", password: "wrong" },
    })
    // 401 when there is no such admin, but never a crash/500.
    assert.ok([401, 200].includes(res.status), `unexpected status ${res.status}`)
    const [anyAdmin] = await db.select({ id: admin.id }).from(admin).limit(1)
    assert.ok(anyAdmin !== undefined)
})

test("legacy /auth/customer/send-otp alias behaves identically", async () => {
    const row = await makeCustomer()
    lastOtp = null
    const res = await api("POST", "/auth/customer/send-otp", { body: { email: row.email } })
    assert.equal(res.status, 200)
    assert.ok(lastOtp)
})

// Optional: prove the real Gmail transport works end to end. Opt in explicitly
// so the default test run never sends mail.
if (process.env.OTP_TEST_SEND_EMAIL === "1" && realSendOtpEmail) {
    test("real Gmail delivery through the shared transporter", async () => {
        email.sendOtpEmail = realSendOtpEmail
        const info = await email.sendOtpEmail({
            to: require("../config").EMAIL,
            name: "OTP Test",
            otp: "123456",
            expiresInMinutes: 10,
        })
        assert.ok(info?.messageId || info?.accepted)
        email.sendOtpEmail = async ({ otp }) => {
            lastOtp = otp
            return { messageId: "stub" }
        }
    })
}
