const { Router } = require("express")
const {
    getProducts,
    getProduct,
    getCategories,
    createOrder,
    getOrder,
} = require("../controller/public.controller")

const router = Router()

router
    .get("/products", getProducts)
    .get("/products/:id", getProduct)
    .get("/categories", getCategories)
    .post("/orders", createOrder)
    .get("/orders/:id", getOrder)

module.exports = router
