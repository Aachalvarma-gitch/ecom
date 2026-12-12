const { Pool } = require("pg")
const config = require(".")

const { drizzle } = require('drizzle-orm/node-postgres')

// pg-connection-string warns that sslmode (prefer/require/verify-ca) will change
// meaning in a future major version. Opting into libpq-compatible parsing keeps
// the current behavior and silences the warning.
const withLibpqCompat = (url) => {
    if (!url || /[?&]uselibpqcompat=/.test(url)) return url
    return `${url}${url.includes("?") ? "&" : "?"}uselibpqcompat=true`
}

const pool = new Pool({
    connectionString: withLibpqCompat(config.DATABASE_URL)
})

const db = drizzle(pool)
module.exports = db