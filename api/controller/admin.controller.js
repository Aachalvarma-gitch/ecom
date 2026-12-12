const {
    eq,
    and,
    or,
    ilike,
    desc,
    sql,
} = require("drizzle-orm");
const db = require("../config/db");
const product = require("../models/product");
const customer = require("../models/customer");
const order = require("../models/order");
const cloud=require("./../utils/cloud")
const {
    calcShipping,
    ORDER_STATUSES,
    ORDER_STATUS_TRANSITIONS,
    isValidOrderStatus,
    canTransitionOrderStatus,
} = require("../utils/orders");

const addProducts = async (req, res) => {
    try {
        const {           
            name,
            price,
            size,
            color,
            gender,
            stock,
            category,
            material,
            brand,
        }=req.body

        if (!req.file) {
            return res.status(400).json({message:"image require"})   
        }
        // UPLOAD TO CLOUDINARY
        const{secure_url}=await cloud.uploader.upload(req.file.path)

        // insert into product values(....)
        await db.insert(product).values({...req.body,images:secure_url})
        return res.status(200).json({
            message: "add product success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to add product"
        });
    }
};
const getProducts = async (req, res) => {
    try {
        // select * from product
        const result = await db.select().from(product)
        return res.status(200).json({
            message: "get product success",
            result
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to get"
        });
    }
};
const updateProducts = async (req, res) => {
    try {
        if (req.file) {
            const{secure_url}=await cloud.uploader.upload(req.file.path)
            req.body.images=secure_url
        }

        // insert into product values(....)
        const {id}=req.params
        await db.update(product).set(req.body).where(eq(product.id,id))

        return res.status(200).json({
            message: "update product success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to update"
        });
    }
};
const deleteProducts = async (req, res) => {
    try {
        const {id}=req.params
        await db.delete(product).where(eq(product.id,id))
        return res.status(200).json({
            message: "delete product success",
        });
    } catch (error) {
        console.error(error)
        return res.status(500).json({
            message: "unable to delete"
        });
    }
};

const parsePagination = (query) => {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(
        100,
        Math.max(1, Number.parseInt(query.limit, 10) || 10),
    );

    return { page, limit, offset: (page - 1) * limit };
};

const parseId = (value) => {
    const id = Number.parseInt(value, 10);
    return Number.isInteger(id) && id > 0 ? id : null;
};

const paginationMeta = ({ page, limit }, total) => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
});

const paymentInfo = () => ({
    method: "Cash on Delivery",
    status: "Pending",
});

const getUsers = async (req, res) => {
    try {
        const { page, limit, offset } = parsePagination(req.query);
        const search = String(req.query.search || "").trim();

        const where = search
            ? or(
                  ilike(customer.name, `%${search}%`),
                  ilike(customer.email, `%${search}%`),
                  ilike(customer.mobile, `%${search}%`),
              )
            : undefined;

        let countQuery = db
            .select({ total: sql`count(*)`.mapWith(Number) })
            .from(customer);
        if (where) countQuery = countQuery.where(where);
        const [{ total }] = await countQuery;

        let listQuery = db
            .select({
                id: customer.id,
                name: customer.name,
                email: customer.email,
                mobile: customer.mobile,
                status: customer.status,
                createdAt: customer.createdAt,
            })
            .from(customer);
        if (where) listQuery = listQuery.where(where);

        const result = await listQuery
            .orderBy(desc(customer.id))
            .limit(limit)
            .offset(offset);

        return res.status(200).json({
            message: "get users success",
            result,
            pagination: paginationMeta({ page, limit }, total),
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "unable to get users",
        });
    }
};

const updateUserStatus = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: "invalid user id" });
        }

        const status = String(req.body?.status || "").toLowerCase();
        if (!["active", "blocked"].includes(status)) {
            return res.status(400).json({
                message: "status must be active or blocked",
            });
        }

        const [updated] = await db
            .update(customer)
            .set({ status })
            .where(eq(customer.id, id))
            .returning({
                id: customer.id,
                name: customer.name,
                email: customer.email,
                mobile: customer.mobile,
                status: customer.status,
                createdAt: customer.createdAt,
            });

        if (!updated) {
            return res.status(404).json({ message: "user not found" });
        }

        return res.status(200).json({
            message: status === "blocked" ? "user blocked" : "user unblocked",
            result: updated,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "unable to update user status",
        });
    }
};

const orderSelect = {
    id: order.id,
    status: order.status,
    qty: order.qty,
    createdAt: order.created_id,
    customerId: customer.id,
    customerName: customer.name,
    customerEmail: customer.email,
    customerMobile: customer.mobile,
    productId: product.id,
    productName: product.name,
    productImage: product.images,
    productPrice: product.price,
};

const toOrderSummary = (row) => {
    const subtotal = (row.productPrice || 0) * row.qty;
    const shipping = calcShipping(subtotal);

    return {
        id: row.id,
        status: row.status,
        qty: row.qty,
        createdAt: row.createdAt,
        customer: row.customerId
            ? {
                  id: row.customerId,
                  name: row.customerName,
                  email: row.customerEmail,
                  mobile: row.customerMobile,
              }
            : null,
        product: row.productId
            ? {
                  id: row.productId,
                  name: row.productName,
                  images: row.productImage,
                  price: row.productPrice,
              }
            : null,
        subtotal,
        shipping,
        total: subtotal + shipping,
        payment: paymentInfo(),
    };
};

const getOrders = async (req, res) => {
    try {
        const { page, limit, offset } = parsePagination(req.query);
        const search = String(req.query.search || "").trim();
        const status = String(req.query.status || "").toLowerCase();

        if (status && !isValidOrderStatus(status)) {
            return res.status(400).json({ message: "invalid order status" });
        }

        const conditions = [];
        if (status) conditions.push(eq(order.status, status));
        if (search) {
            const term = `%${search}%`;
            const numericId = parseId(search);
            const searchConditions = [
                ilike(customer.name, term),
                ilike(customer.email, term),
                ilike(product.name, term),
            ];
            if (numericId) searchConditions.push(eq(order.id, numericId));
            conditions.push(or(...searchConditions));
        }

        const where = conditions.length ? and(...conditions) : undefined;

        let countQuery = db
            .select({ total: sql`count(*)`.mapWith(Number) })
            .from(order)
            .leftJoin(customer, eq(order.customer_id, customer.id))
            .leftJoin(product, eq(order.product_id, product.id));
        if (where) countQuery = countQuery.where(where);
        const [{ total }] = await countQuery;

        let listQuery = db
            .select(orderSelect)
            .from(order)
            .leftJoin(customer, eq(order.customer_id, customer.id))
            .leftJoin(product, eq(order.product_id, product.id));
        if (where) listQuery = listQuery.where(where);

        const rows = await listQuery
            .orderBy(desc(order.id))
            .limit(limit)
            .offset(offset);

        return res.status(200).json({
            message: "get orders success",
            result: rows.map(toOrderSummary),
            pagination: paginationMeta({ page, limit }, total),
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "unable to get orders",
        });
    }
};

const getOrder = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: "invalid order id" });
        }

        const [row] = await db
            .select({
                id: order.id,
                status: order.status,
                qty: order.qty,
                createdAt: order.created_id,
                customerId: customer.id,
                customerName: customer.name,
                customerEmail: customer.email,
                customerMobile: customer.mobile,
                customerAddress: customer.address,
                customerGender: customer.gender,
                customerStatus: customer.status,
                productId: product.id,
                productName: product.name,
                productImage: product.images,
                productPrice: product.price,
                productSize: product.size,
                productColor: product.color,
                productGender: product.gender,
                productCategory: product.category,
                productMaterial: product.material,
                productBrand: product.brand,
            })
            .from(order)
            .leftJoin(customer, eq(order.customer_id, customer.id))
            .leftJoin(product, eq(order.product_id, product.id))
            .where(eq(order.id, id));

        if (!row) {
            return res.status(404).json({ message: "order not found" });
        }

        const subtotal = (row.productPrice || 0) * row.qty;
        const shipping = calcShipping(subtotal);

        return res.status(200).json({
            message: "get order success",
            result: {
                id: row.id,
                status: row.status,
                qty: row.qty,
                createdAt: row.createdAt,
                customer: row.customerId
                    ? {
                          id: row.customerId,
                          name: row.customerName,
                          email: row.customerEmail,
                          mobile: row.customerMobile,
                          address: row.customerAddress,
                          gender: row.customerGender,
                          status: row.customerStatus,
                      }
                    : null,
                item: row.productId
                    ? {
                          id: row.productId,
                          name: row.productName,
                          images: row.productImage,
                          price: row.productPrice,
                          size: row.productSize,
                          color: row.productColor,
                          gender: row.productGender,
                          category: row.productCategory,
                          material: row.productMaterial,
                          brand: row.productBrand,
                      }
                    : null,
                pricing: {
                    subtotal,
                    shipping,
                    taxes: 0,
                    total: subtotal + shipping,
                },
                payment: paymentInfo(),
            },
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "unable to get order",
        });
    }
};

const getOrderStatuses = async (req, res) => {
    try {
        return res.status(200).json({
            message: "get order statuses success",
            result: ORDER_STATUSES,
            transitions: ORDER_STATUS_TRANSITIONS,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "unable to get order statuses",
        });
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(400).json({ message: "invalid order id" });
        }

        const status = String(req.body?.status || "").toLowerCase();
        if (!isValidOrderStatus(status)) {
            return res.status(400).json({ message: "invalid order status" });
        }

        const [current] = await db
            .select({ id: order.id, status: order.status })
            .from(order)
            .where(eq(order.id, id));

        if (!current) {
            return res.status(404).json({ message: "order not found" });
        }

        if (current.status === status) {
            return res.status(400).json({
                message: `order is already ${status}`,
            });
        }

        if (!canTransitionOrderStatus(current.status, status)) {
            return res.status(409).json({
                message: `cannot change order from ${current.status} to ${status}`,
            });
        }

        const [updated] = await db
            .update(order)
            .set({ status })
            .where(eq(order.id, id))
            .returning({
                id: order.id,
                status: order.status,
                qty: order.qty,
                createdAt: order.created_id,
            });

        return res.status(200).json({
            message: "order status updated",
            result: updated,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "unable to update order status",
        });
    }
};

module.exports = {
    addProducts,
    getProducts,
    updateProducts,
    deleteProducts,
    getUsers,
    updateUserStatus,
    getOrders,
    getOrder,
    getOrderStatuses,
    updateOrderStatus,
};