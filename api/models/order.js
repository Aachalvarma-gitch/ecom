const {
    text,
    integer,
    timestamp,
    serial,
    pgTable,
    index,
} = require("drizzle-orm/pg-core")
const customer = require("./customer")
const product = require("./product")

const order = pgTable(
    "order",
    {
        id: serial().primaryKey(),
        status: text().notNull().default("placed"),
        customer_id: integer().references(() => customer.id),
        product_id: integer().references(() => product.id),
        qty: integer().notNull().default(1),
        created_id: timestamp().defaultNow(),
    },
    (table) => [
        index("order_customer_idx").on(table.customer_id),
        index("order_product_idx").on(table.product_id),
        index("order_status_idx").on(table.status),
        index("order_created_idx").on(table.created_id),
    ]
)
module.exports = order

// status
// customer_id
// product_id,
// qty
// created_at