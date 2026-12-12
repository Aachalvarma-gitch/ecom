const { Router } = require("express")
const {
    addProducts,
    getProducts,
    updateProducts,
    deleteProducts,
    getUsers,
    updateUserStatus,
    getOrders,
    getOrder,
    getOrderStatuses,
    updateOrderStatus,
} = require("../controller/admin.controller")
const upload = require("../utils/upload")
const requireAdmin = require("../middleware/auth.middleware")
const router = Router()

router.use(requireAdmin)

router
    .get("/users", getUsers)
    .patch("/users/:id/status", updateUserStatus)
    .get("/orders/statuses", getOrderStatuses)
    .get("/orders", getOrders)
    .get("/orders/:id", getOrder)
    .patch("/orders/:id/status", updateOrderStatus)
    .post("/product", upload, addProducts)
    .get("/product", getProducts)
    .put("/product/:id", upload, updateProducts)
    .delete("/product/:id", deleteProducts)

const dashboard = require("../controller/dashboard.controller")
router.get("/dashboard", dashboard.getDashboard)

module.exports = router
