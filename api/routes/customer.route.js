const { Router } = require("express")
const {
    eq,
    and,
    desc,
    sql,
} = require("drizzle-orm")
const { order, product } = require("../models")
const { requireCustomer, optionalCustomer } = require("../middleware/customer.middleware")
const router = Router()

// Guest-optional endpoints – work without a token
router.post("/register", async (req, res) => {
    // TODO: forward to customer controller after separation
    return res.status(501).json({ message: "not implemented yet" })
})
router.post("/signin", async (req, res) => {
    return res.status(501).json({ message: "not implemented yet" })
})

// Authenticated-only endpoints – require a valid customer JWT
router.post("/signout", async (req, res) => {
    return res.status(501).json({ message: "not implemented yet" })
})
router.get("/profile", async (req, res) => {
    return res.status(501).json({ message: "not implemented yet" })
})

// Order history – authenticated only, always bound to the signed‑in customer
router.get("/orders", requireCustomer, async (req, res) => {
    try {
        const { page = 1, limit = 20, status } = req.query
        const pageNum = Math.max(1, Number.parseInt(page, 10))
        const limitNum = Math.min(100, Math.max(1, Number.parseInt(limit, 10)))
        const offset = (pageNum - 1) * limitNum

        const where = status
            ? and(eq(order.customer_id, req.customer.id), eq(order.status, status))
            : eq(order.customer_id, req.customer.id)

        let countQuery = db
            .select({ total: sql`count(*)`.mapWith(Number) })
            .from(order)
        if (where) countQuery = countQuery.where(where)
        const [{ total }] = await countQuery

        let listQuery = db
            .select({
                id: order.id,
                status: order.status,
                qty: order.qty,
                createdAt: order.created_id,
                productId: order.product_id,
                subtotal: sql`${order.qty} * ${product.price}`.mapWith(Number),
            })
            .from(order)
            .leftJoin(product, eq(order.product_id, product.id))
        if (where) listQuery = listQuery.where(where)

        const rows = await listQuery
            .orderBy(desc(order.id))
            .limit(limitNum)
            .offset(offset)

        return res.status(200).json({
            message: "my orders success",
            result: rows,
            pagination: { page: pageNum, limit: limitNum, total },
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to get orders" })
    }
})

router.get("/orders/:id", requireCustomer, async (req, res) => {
    try {
        const id = Number.parseInt(req.params.id, 10)
        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ message: "invalid order id" })
        }

        const [row] = await db
            .select({
                id: order.id,
                status: order.status,
                qty: order.qty,
                createdAt: order.created_id,
                productId: order.product_id,
                subtotal: sql`${order.qty} * ${product.price}`.mapWith(Number),
            })
            .from(order)
            .leftJoin(product, eq(order.product_id, product.id))
            .where(and(eq(order.id, id), eq(order.customer_id, req.customer.id)))

        if (!row) {
            return res.status(404).json({ message: "order not found" })
        }

        return res.status(200).json({
            message: "my order success",
            result: row,
        })
    } catch (error) {
        console.error(error)
        return res.status(500).json({ message: "unable to get order" })
    }
})

module.exports = router
