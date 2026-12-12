const {
    eq,
    and,
    or,
    ilike,
    inArray,
    desc,
    asc,
    sql,
    gte,
} = require("drizzle-orm");
const db = require("../config/db");
const product = require("../models/product");
const customer = require("../models/customer");
const order = require("../models/order");

const { calcShipping } = require("../utils/orders");

const MAX_ITEMS = 100;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_PATTERN = /^[0-9+\-\s]{7,15}$/;
const GENDERS = ["male", "female"];

const createHttpError = (status, message) =>
    Object.assign(new Error(message), { status });

const asTrimmedString = (value) =>
    typeof value === "string" ? value.trim() : "";

const getProducts = async (req, res) => {
    try {
        const { search, category, sort, limit } = req.query;
        const conditions = [];

        if (asTrimmedString(search)) {
            const term = `%${asTrimmedString(search)}%`;
            conditions.push(
                or(
                    ilike(product.name, term),
                    ilike(product.brand, term),
                    ilike(product.category, term),
                    ilike(product.material, term),
                ),
            );
        }

        if (asTrimmedString(category)) {
            conditions.push(eq(product.category, asTrimmedString(category)));
        }

        let query = db.select().from(product);
        if (conditions.length) {
            query = query.where(and(...conditions));
        }

        if (sort === "price_asc") {
            query = query.orderBy(asc(product.price));
        } else if (sort === "price_desc") {
            query = query.orderBy(desc(product.price));
        } else {
            query = query.orderBy(desc(product.id));
        }

        const parsedLimit = Number.parseInt(limit, 10);
        if (Number.isInteger(parsedLimit) && parsedLimit > 0) {
            query = query.limit(Math.min(parsedLimit, MAX_ITEMS));
        }

        const result = await query;
        return res.status(200).json({
            message: "get products success",
            result,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "unable to get products",
        });
    }
};

const getProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const numericId = Number(id);
        let result;

        if (Number.isInteger(numericId) && numericId > 0) {
            [result] = await db
                .select()
                .from(product)
                .where(eq(product.id, numericId));
        } else {
            // Fall back to a name match so "slug like" values keep working.
            [result] = await db
                .select()
                .from(product)
                .where(ilike(product.name, id));
        }

        if (!result) {
            return res.status(404).json({
                message: "product not found",
            });
        }

        return res.status(200).json({
            message: "get product success",
            result,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "unable to get product",
        });
    }
};

const getCategories = async (req, res) => {
    try {
        const rows = await db
            .selectDistinct({ category: product.category })
            .from(product);

        const result = rows
            .map((row) => row.category)
            .filter((value) => value && value.trim())
            .sort((a, b) => a.localeCompare(b));

        return res.status(200).json({
            message: "get categories success",
            result,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "unable to get categories",
        });
    }
};

const parseOrderItems = (items) => {
    const errors = [];
    const qtyByProduct = new Map();

    if (!Array.isArray(items) || items.length === 0) {
        return { errors: ["At least one product is required"], qtyByProduct };
    }

    for (const raw of items) {
        const productId = Number.parseInt(raw?.productId ?? raw?.id, 10);
        const qty = Number.parseInt(raw?.qty, 10);

        if (!Number.isInteger(productId) || productId <= 0) {
            errors.push("Invalid product in cart");
            continue;
        }
        if (!Number.isInteger(qty) || qty < 1) {
            errors.push("Invalid quantity in cart");
            continue;
        }

        qtyByProduct.set(productId, (qtyByProduct.get(productId) || 0) + qty);
    }

    return { errors, qtyByProduct };
};

const createOrder = async (req, res) => {
    try {
        const payload = req.body || {};
        const customerInput = payload.customer || {};

        const name = asTrimmedString(customerInput.name);
        const email = asTrimmedString(customerInput.email);
        const mobile = asTrimmedString(
            customerInput.mobile ?? customerInput.phone,
        );
        const address = asTrimmedString(customerInput.address);
        const gender = asTrimmedString(customerInput.gender).toLowerCase();

        const errors = [];
        if (!name) errors.push("Customer name is required");
        if (!email) {
            errors.push("Email is required");
        } else if (!EMAIL_PATTERN.test(email)) {
            errors.push("Enter a valid email");
        }
        if (!mobile) {
            errors.push("Phone number is required");
        } else if (!MOBILE_PATTERN.test(mobile)) {
            errors.push("Enter a valid phone number");
        }
        if (address.length < 5) errors.push("Shipping address is required");
        if (!gender) {
            errors.push("Gender is required");
        } else if (!GENDERS.includes(gender)) {
            errors.push("Gender must be male or female");
        }

        const { errors: itemErrors, qtyByProduct } = parseOrderItems(
            payload.items,
        );
        errors.push(...itemErrors);

        if (errors.length) {
            return res.status(400).json({
                message: errors[0],
                errors,
            });
        }

        const productIds = [...qtyByProduct.keys()];
        const products = await db
            .select()
            .from(product)
            .where(inArray(product.id, productIds));

        const productMap = new Map(products.map((item) => [item.id, item]));

        for (const productId of productIds) {
            if (!productMap.has(productId)) {
                return res.status(400).json({
                    message: `Product ${productId} is no longer available`,
                });
            }
        }

        for (const [productId, qty] of qtyByProduct) {
            const item = productMap.get(productId);
            if (item.stock < qty) {
                return res.status(409).json({
                    message: `${item.name} does not have enough stock`,
                });
            }
        }

        let subtotal = 0;
        const orderItems = [];

        for (const [productId, qty] of qtyByProduct) {
            const item = productMap.get(productId);
            const lineTotal = item.price * qty;
            subtotal += lineTotal;
            orderItems.push({
                productId: item.id,
                name: item.name,
                images: item.images,
                price: item.price,
                qty,
                subtotal: lineTotal,
            });
        }

        const shipping = calcShipping(subtotal);
        const total = subtotal + shipping;

        const inserted = await db.transaction(async (tx) => {
            let customerId;

            const [existingCustomer] = await tx
                .select({ id: customer.id, status: customer.status })
                .from(customer)
                .where(
                    or(eq(customer.email, email), eq(customer.mobile, mobile)),
                );

            if (existingCustomer) {
                if (existingCustomer.status === "blocked") {
                    throw createHttpError(
                        403,
                        "Your account has been blocked. Please contact support.",
                    );
                }

                await tx
                    .update(customer)
                    .set({ name, address, gender })
                    .where(eq(customer.id, existingCustomer.id));
                customerId = existingCustomer.id;
            } else {
                const [createdCustomer] = await tx
                    .insert(customer)
                    .values({ name, email, mobile, address, gender })
                    .onConflictDoNothing()
                    .returning({ id: customer.id });

                if (createdCustomer) {
                    customerId = createdCustomer.id;
                } else {
                    const [foundCustomer] = await tx
                        .select({ id: customer.id, status: customer.status })
                        .from(customer)
                        .where(
                            or(
                                eq(customer.email, email),
                                eq(customer.mobile, mobile),
                            ),
                        );

                    if (foundCustomer?.status === "blocked") {
                        throw createHttpError(
                            403,
                            "Your account has been blocked. Please contact support.",
                        );
                    }

                    customerId = foundCustomer.id;
                }
            }

            for (const [productId, qty] of qtyByProduct) {
                const updated = await tx
                    .update(product)
                    .set({ stock: sql`${product.stock} - ${qty}` })
                    .where(
                        and(
                            eq(product.id, productId),
                            gte(product.stock, qty),
                        ),
                    )
                    .returning({ id: product.id });

                if (!updated.length) {
                    throw createHttpError(
                        409,
                        `${productMap.get(productId).name} does not have enough stock`,
                    );
                }
            }

            const rows = [];
            for (const item of orderItems) {
                const [row] = await tx
                    .insert(order)
                    .values({
                        customer_id: customerId,
                        product_id: item.productId,
                        qty: item.qty,
                        status: "placed",
                    })
                    .returning({ id: order.id });
                rows.push(row);
            }

            return rows;
        });

        return res.status(201).json({
            message: "order placed successfully",
            result: {
                orderId: inserted[0].id,
                orderIds: inserted.map((row) => row.id),
                status: "placed",
                customerName: name,
                items: orderItems,
                subtotal,
                shipping,
                total,
            },
        });
    } catch (error) {
        console.error(error);
        const status = error.status || 500;
        return res.status(status).json({
            message: error.status ? error.message : "unable to place order",
        });
    }
};

const getOrder = async (req, res) => {
    try {
        const orderId = Number.parseInt(req.params.id, 10);

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                message: "invalid order id",
            });
        }

        const [row] = await db
            .select({ order, product })
            .from(order)
            .leftJoin(product, eq(order.product_id, product.id))
            .where(eq(order.id, orderId));

        if (!row) {
            return res.status(404).json({
                message: "order not found",
            });
        }

        const unitPrice = row.product?.price ?? 0;

        // Public response intentionally omits customer contact details.
        return res.status(200).json({
            message: "get order success",
            result: {
                orderId: row.order.id,
                status: row.order.status,
                qty: row.order.qty,
                createdAt: row.order.created_id,
                item: row.product
                    ? {
                          id: row.product.id,
                          name: row.product.name,
                          images: row.product.images,
                          price: row.product.price,
                      }
                    : null,
                subtotal: unitPrice * row.order.qty,
            },
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "unable to get order",
        });
    }
};

module.exports = {
    getProducts,
    getProduct,
    getCategories,
    createOrder,
    getOrder,
};
