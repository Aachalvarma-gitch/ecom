const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MOBILE_PATTERN = /^[0-9+\-\s]{7,15}$/
const GENDERS = ["male", "female"]
const PRODUCT_STATUSES = ["active", "inactive"]

const asTrimmedString = (value) =>
    typeof value === "string" ? value.trim() : ""

const normalizeEmail = (value) => asTrimmedString(value).toLowerCase()

const normalizeMobile = (value) => asTrimmedString(value)

const isEmail = (value) => EMAIL_PATTERN.test(value)

const isMobile = (value) => MOBILE_PATTERN.test(value)

const isGender = (value) => GENDERS.includes(value)

const parsePositiveInt = (value) => {
    const parsed = Number.parseInt(value, 10)
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null
}

const parseNonNegativeInt = (value) => {
    const parsed = Number.parseInt(value, 10)
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : null
}

const isPlainObject = (value) =>
    Boolean(value) && typeof value === "object" && !Array.isArray(value)

module.exports = {
    EMAIL_PATTERN,
    MOBILE_PATTERN,
    GENDERS,
    PRODUCT_STATUSES,
    asTrimmedString,
    normalizeEmail,
    normalizeMobile,
    isEmail,
    isMobile,
    isGender,
    parsePositiveInt,
    parseNonNegativeInt,
    isPlainObject,
}
