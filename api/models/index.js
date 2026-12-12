const admin = require("./admin")
const auditLog = require("./auditLog")
const customer = require("./customer")
const order = require("./order")
const product = require("./product")

module.exports = { customer, admin, order, product, auditLog }