const {
    text,
    integer,
    timestamp,
    serial,
    pgTable,
    index,
} = require("drizzle-orm/pg-core")

const customer = pgTable(
    "customer",
    {
        id: serial().primaryKey(),
        name: text().notNull(),
        email: text().notNull().unique(),
        mobile: text().notNull().unique(),
        password: text(),
        address: text().notNull(),
        gender: text().notNull(),
        status: text().notNull().default("active"),
        tokenVersion: integer("token_version").notNull().default(0),
        createdAt: timestamp("created_at").defaultNow(),
        otp: text(),
        otpExpiry: timestamp("otp_expiry"),
    },
    (table) => [index("customer_status_idx").on(table.status)]
)

module.exports = customer