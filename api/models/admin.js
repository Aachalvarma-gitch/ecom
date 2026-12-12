const { text, integer, serial, pgTable } = require("drizzle-orm/pg-core")

const admin = pgTable("admin", {
    id: serial().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    password: text().notNull(),
    tokenVersion: integer("token_version").notNull().default(0),
})

module.exports = admin