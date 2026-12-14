const { sql, eq, ne, and, gte, desc } = require("drizzle-orm")
const db = require("../config/db")
const { order, product, customer } = require("../models")

const getDashboard = async (req, res) => {
  try {
    const days = Number.parseInt(req.query.days, 10) || 0 // 0 = all time
    const now = new Date()
    let fromDate
    let granularity // 'day' or 'month'

    if (days > 0 && days <= 3650) {
      fromDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
      granularity = days <= 90 ? "day" : "month"
    } else {
      fromDate = null
      granularity = "month"
    }

    // Helper: optional lower-bound filter on an order timestamp column.
    const withinRange = (column) => (fromDate ? gte(column, fromDate) : undefined)

    // ---- KPIs (all‑time, not range) ----
    const [totalProducts] = await db.select({ count: sql`count(*)`.mapWith(Number) }).from(product)
    const [totalCustomers] = await db.select({ count: sql`count(*)`.mapWith(Number) }).from(customer)
    const [activeCustomers] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(customer)
      .where(eq(customer.status, "active"))
    const [lowStockCount] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(product)
      .where(sql`${product.stock} <= 5`)

    // ---- Order metrics (optionally range filtered) ----
    const [pendingOrders] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(order)
      .where(
        and(
          sql`${order.status} IN ('placed','confirmed','shipped')`,
          withinRange(order.created_id),
        ),
      )

    const [completedOrders] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(order)
      .where(and(eq(order.status, "delivered"), withinRange(order.created_id)))

    const [cancelledOrders] = await db
      .select({ count: sql`count(*)`.mapWith(Number) })
      .from(order)
      .where(and(eq(order.status, "cancelled"), withinRange(order.created_id)))

    // Revenue = sum(price * qty) for delivered orders.
    const [revenueResult] = await db
      .select({
        revenue: sql`coalesce(sum(${product.price} * ${order.qty}),0)`.mapWith(Number),
      })
      .from(order)
      .leftJoin(product, eq(order.product_id, product.id))
      .where(and(eq(order.status, "delivered"), withinRange(order.created_id)))

    const [unitsSold] = await db
      .select({ units: sql`coalesce(sum(${order.qty}),0)`.mapWith(Number) })
      .from(order)
      .where(and(ne(order.status, "cancelled"), withinRange(order.created_id)))

    // ---- Trends (day/month buckets) ----
    // The bucket expression must reference the column of the table being
    // grouped, so orders and customers use their own timestamp column.
    const orderBucket =
      granularity === "day"
        ? sql`date_trunc('day', ${order.created_id})`
        : sql`date_trunc('month', ${order.created_id})`
    const customerBucket =
      granularity === "day"
        ? sql`date_trunc('day', ${customer.createdAt})`
        : sql`date_trunc('month', ${customer.createdAt})`

    const monthlyRevenueRows = await db
      .select({
        period: orderBucket,
        revenue: sql`coalesce(sum(${product.price} * ${order.qty}),0)`.mapWith(Number),
        orders: sql`count(distinct ${order.id})`.mapWith(Number),
      })
      .from(order)
      .leftJoin(product, eq(order.product_id, product.id))
      .where(and(eq(order.status, "delivered"), withinRange(order.created_id)))
      .groupBy(orderBucket)
      .orderBy(orderBucket)

    const monthlyOrdersRows = await db
      .select({
        period: orderBucket,
        count: sql`count(distinct ${order.id})`.mapWith(Number),
      })
      .from(order)
      .where(withinRange(order.created_id))
      .groupBy(orderBucket)
      .orderBy(orderBucket)

    const monthlyUsersRows = await db
      .select({
        period: customerBucket,
        count: sql`count(distinct ${customer.id})`.mapWith(Number),
      })
      .from(customer)
      .where(withinRange(customer.createdAt))
      .groupBy(customerBucket)
      .orderBy(customerBucket)

    const statusDistributionRows = await db
      .select({
        status: sql`${order.status}`,
        count: sql`count(*)`.mapWith(Number),
      })
      .from(order)
      .where(withinRange(order.created_id))
      .groupBy(sql`${order.status}`)
      .orderBy(sql`${order.status}`)

    const topProductsRows = await db
      .select({
        productId: order.product_id,
        productName: product.name,
        totalQty: sql`sum(${order.qty})`.mapWith(Number),
        totalRevenue: sql`sum(${product.price} * ${order.qty})`.mapWith(Number),
      })
      .from(order)
      .leftJoin(product, eq(order.product_id, product.id))
      .where(and(ne(order.status, "cancelled"), withinRange(order.created_id)))
      .groupBy(order.product_id, product.name)
      .orderBy(sql`sum(${order.qty}) DESC`)
      .limit(5)

    const categoryDistributionRows = await db
      .select({
        category: product.category,
        count: sql`count(*)`.mapWith(Number),
      })
      .from(product)
      .groupBy(product.category)

    const recentOrdersRows = await db
      .select({
        id: order.id,
        status: order.status,
        createdAt: order.created_id,
        productName: product.name,
        qty: order.qty,
      })
      .from(order)
      .leftJoin(product, eq(order.product_id, product.id))
      .orderBy(desc(order.id))
      .limit(5)

    return res.status(200).json({
      message: "dashboard data success",
      range: { days, granularity, fromDate },
      kpis: {
        totalProducts: totalProducts.count,
        totalCustomers: totalCustomers.count,
        activeCustomers: activeCustomers.count,
        lowStockCount: lowStockCount.count,
      },
      orderMetrics: {
        pendingOrders: pendingOrders.count,
        completedOrders: completedOrders.count,
        cancelledOrders: cancelledOrders.count,
        revenue: revenueResult.revenue,
        unitsSold: unitsSold.units,
      },
      trends: {
        monthlyRevenue: monthlyRevenueRows,
        ordersOverTime: monthlyOrdersRows,
        userRegistration: monthlyUsersRows,
        statusDistribution: statusDistributionRows,
        topProducts: topProductsRows,
        categoryDistribution: categoryDistributionRows,
      },
      recentOrders: recentOrdersRows,
    })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ message: "unable to fetch dashboard data" })
  }
}

module.exports = { getDashboard }
