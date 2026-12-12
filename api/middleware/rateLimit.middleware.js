const buckets = new Map()

const purgeExpired = (now) => {
    if (buckets.size < 5000) return
    for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(key)
    }
}

/**
 * Small in-memory fixed-window limiter. This is intentionally dependency-free
 * and is suitable for a single instance; a shared store is required if the API
 * is ever scaled horizontally.
 */
const rateLimit = ({
    windowMs = 15 * 60 * 1000,
    max = 100,
    keyPrefix = "global",
    keyGenerator,
    message = "too many requests, please try again later",
} = {}) => {
    return (req, res, next) => {
        const now = Date.now()
        purgeExpired(now)

        const identity =
            (keyGenerator ? keyGenerator(req) : null) ||
            req.ip ||
            req.socket?.remoteAddress ||
            "unknown"
        const key = `${keyPrefix}:${identity}`

        let bucket = buckets.get(key)
        if (!bucket || bucket.resetAt <= now) {
            bucket = { count: 0, resetAt: now + windowMs }
            buckets.set(key, bucket)
        }

        bucket.count += 1

        const remaining = Math.max(0, max - bucket.count)
        res.setHeader("RateLimit-Limit", String(max))
        res.setHeader("RateLimit-Remaining", String(remaining))
        res.setHeader(
            "RateLimit-Reset",
            String(Math.ceil(bucket.resetAt / 1000)),
        )

        if (bucket.count > max) {
            const retryAfter = Math.max(
                1,
                Math.ceil((bucket.resetAt - now) / 1000),
            )
            res.setHeader("Retry-After", String(retryAfter))
            return res.status(429).json({ message })
        }

        return next()
    }
}

module.exports = rateLimit
