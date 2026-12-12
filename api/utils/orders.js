// Shared order rules for the public and admin APIs.
// Keep the shipping values in sync with web/src/utils/products.js.
const SHIPPING_FEE = 49;
const FREE_SHIPPING_THRESHOLD = 1000;

const calcShipping = (subtotal) =>
    subtotal > 0 && subtotal < FREE_SHIPPING_THRESHOLD ? SHIPPING_FEE : 0;

// The order lifecycle that already exists in the store: every order starts as
// "placed". Only these forward/cancel transitions are accepted by the API.
const ORDER_STATUSES = [
    { value: "placed", label: "Placed" },
    { value: "confirmed", label: "Confirmed" },
    { value: "shipped", label: "Shipped" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
];

const ORDER_STATUS_TRANSITIONS = {
    placed: ["confirmed", "cancelled"],
    confirmed: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: [],
};

const ORDER_STATUS_VALUES = ORDER_STATUSES.map((item) => item.value);

const isValidOrderStatus = (status) =>
    ORDER_STATUS_VALUES.includes(String(status || "").toLowerCase());

const canTransitionOrderStatus = (from, to) =>
    Boolean(ORDER_STATUS_TRANSITIONS[from]?.includes(to));

const getOrderStatusLabel = (status) =>
    ORDER_STATUSES.find((item) => item.value === status)?.label || status;

module.exports = {
    SHIPPING_FEE,
    FREE_SHIPPING_THRESHOLD,
    calcShipping,
    ORDER_STATUSES,
    ORDER_STATUS_TRANSITIONS,
    ORDER_STATUS_VALUES,
    isValidOrderStatus,
    canTransitionOrderStatus,
    getOrderStatusLabel,
};
