const {
    text,
    integer,
    timestamp,
    serial,
    pgTable,
    index,
} = require("drizzle-orm/pg-core")
const admin = require("./admin")

const auditLog = pgTable(
    "audit_log",
    {
        id: serial().primaryKey(),
        adminId: integer("admin_id").references(() => admin.id),
        action: text().notNull(),
        entity: text().notNull(),
        entityId: text("entity_id"),
        metadata: text(),
        createdAt: timestamp("created_at").defaultNow(),
    },
    (table) => [
        index("audit_log_admin_idx").on(table.adminId),
        index("audit_log_created_idx").on(table.createdAt),
    ]
)

module.exports = auditLog
