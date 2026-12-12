const { sql } = require("drizzle-orm")
const db = require("../config/db")
const { order, product, customer } = require("../models")
const rateLimit = require("../middleware/rateLimit.middleware")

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

    // ---- KPIs (all‑time, not range) ----
    const [totalProducts] = await db.select({ count: sql`count(*)`.mapWith(Number) }).from(product)
    const [totalCustomers] = await db.select({ count: sql`count(*)`.mapWith(Number) }).from(customer)
    const [activeCustomers] = await db.select({ count: sql`count(*)`.mapWith(Number) }).from(customer).where(sql`${customer.status} = 'active'`)
    const [lowStockCount] = await db.select({ count: sql`count(*)`.mapWith(Number) }).from(product).where(sql`${product.stock} <= 5`)

    // ---- Order metrics (may use range) ----
    const orderWhere = fromDate ? sql`${order.created_id} >= ${fromDate}` : undefined
    const orderConditions = orderWhere ? [sql`${order.created_id} >= ${fromDate}`] : []

    const [pendingOrders] = await db.select({ count: sql`count(*)`.mapWith(Number) })
      .from(order)
      .where(sql`${order.status} IN ('placed','confirmed','shipped')${orderWhere ? ` AND ${orderWhere}` : ``}`)

    const [completedOrders] = await db.select({ count: sql`count(*)`.mapWith(Number) })
      .from(order)
      .where(sql`${order.status} = 'delivered'${orderWhere ? ` AND ${orderWhere}` : ``}`)

    const [cancelledOrders] = await db.select({ count: sql`count(*)`.mapWith(Number) })
      .from(order)
      .where(sql`${order.status} = 'cancelled'${orderWhere ? ` AND ${orderWhere}` : ``}`)

    // Revenue = sum(price * qty) for delivered orders (optionally range filtered)
    const [revenueResult] = await db.select({ revenue: sql`coalesce(sum(${product.price} * ${order.qty}),0)`.mapWith(Number) })
      .from(order)
      .leftJoin(product, eq(order.product_id, product.id))
      .where(sql`${order.status} = 'delivered'${orderWhere ? ` AND ${orderWhere}` : ``}`)

    const [unitsSold] = await db.select({ units: sql`coalesce(sum(${order.qty}),0)`.mapWith(Number) })
      .from(order)
      .where(sql`${order.status} != 'cancelled'${orderWhere ? ` AND ${orderWhere}` : ``}`)

    // ---- Trends (monthly buckets) ----
    const bucket = granularity === "day"
      ? sql`date_trunc('day', ${order.created_id})`
      : sql`date_trunc('month', ${order.created_id})`

    // monthly sales revenue (delivered)
    const monthlyRevenueRows = await db.select({
      period: bucket,
      revenue: sql`coalesce(sum(${product.price} * ${order.qty}),0)`.mapWith(Number),
      orders: sql`count(distinct ${order.id})`.mapWith(Number),
    })
      .from(order)
      .leftJoin(product, eq(order.product_id, product.id))
      .where(sql`${order.status} = 'delivered'${fromDate ? ` AND ${fromDate}` : ``}`)
      .groupBy(bucket)
      .orderBy(bucket)

    // orders over time (all statuses)
    const monthlyOrdersRows = await db.select({
      period: bucket,
      count: sql`count(distinct ${order.id})`.mapWith(Number),
    })
      .from(order)
      .where(fromDate ? sql`${order.created_id} >= ${fromDate}` : undefined)
      .groupBy(bucket)
      .orderBy(bucket)

    // user registration trends
    const monthlyUsersRows = await db.select({
      period: bucket,
      count: sql`count(distinct ${customer.id})`.mapWith(Number),
    })
      .from(customer)
      .where(fromDate ? sql`${customer.createdAt} >= ${fromDate}` : undefined)
      .groupBy(bucket)
      .orderBy(bucket)

    // status distribution (within range)
    const statusDistributionRows = await db.select({
      status: sql`${order.status}`,
      count: sql`count(*)`.mapWith(Number),
    })
      .from(order)
      .where(fromDate ? sql`${order.created_id} >= ${fromDate}` : undefined)
      .groupBy(sql`${order.status}`)
      .orderBy(sql`${order.status}`)

    // top products by quantity (non‑cancelled) – range filtered
    const topProductsRows = await db.select({
      productId: order.product_id,
      productName: product.name,
      totalQty: sql`sum(${order.qty})`.mapWith(Number),
      totalRevenue: sql`sum(${product.price} * ${order.qty})`.mapWith(Number),
    })
      .from(order)
      .leftJoin(product, eq(order.product_id, product.id))
      .where(fromDate ? sql`${order.status} != 'cancelled' AND ${order.created_id} >= ${fromDate}` : sql`${order.status} != 'cancelled'`)
      .groupBy(order.product_id, product.name)
      .orderBy(sql`sum(${order.qty}) DESC`)
      .limit(5)

    // category distribution (all products, not range filtered)
    const categoryDistributionRows = await db.select({
      category: product.category,
      count: sql`count(*)`.mapWith(Number),
    })
      .from(product)
      .groupBy(product.category)

    // recent orders (last 5, regardless of range, show basic info)
    const recentOrdersRows = await db.select({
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
