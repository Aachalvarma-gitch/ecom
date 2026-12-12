const { defineConfig } = require("drizzle-kit")
const config = require("./config")

module.exports = defineConfig({
    dialect: "postgresql",
    schema: "./models/index.js",
    out: "./drizzle",
    dbCredentials: { url: config.DATABASE_URL }
})