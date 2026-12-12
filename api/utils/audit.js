const db = require("../config/db")
const auditLog = require("../models/auditLog")

// Audit writes must never break the operation that produced them.
const logAdminAction = async ({
    adminId,
    action,
    entity,
    entityId,
    metadata,
}) => {
    try {
        await db.insert(auditLog).values({
            adminId: adminId ?? null,
            action,
            entity,
            entityId: entityId === undefined || entityId === null
                ? null
                : String(entityId),
            metadata: metadata ? JSON.stringify(metadata) : null,
        })
    } catch (error) {
        console.error("audit log failed", error)
    }
}

module.exports = { logAdminAction }
