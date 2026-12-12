const {
    text,
    integer,
    timestamp,
    serial,
    pgTable,
    index,
    uniqueIndex,
} = require("drizzle-orm/pg-core")

const product = pgTable(
    "product",
    {
        id: serial().primaryKey(),
        name: text().notNull(),
        description: text(),
        images: text(),
        sku: text(),
        price: integer().notNull(),
        discountPrice: integer("discount_price"),
        size: text().notNull(),
        color: text().notNull(),
        gender: text().notNull(),
        stock: integer().notNull(),
        category: text().notNull(),
        material: text().notNull(),
        brand: text().notNull(),
        status: text().notNull().default("active"),
        createdAt: timestamp("created_at").defaultNow(),
    },
    (table) => [
        uniqueIndex("product_sku_unique").on(table.sku),
        index("product_category_idx").on(table.category),
        index("product_status_idx").on(table.status),
    ]
)
module.exports = product