const config={
    FRONTEND_LIVE_URL:process.env.FRONTEND_LIVE_URL,
    FRONTEND_LOCAL_URL:process.env.FRONTEND_LOCAL_URL,
    NODE_ENVL:process.env.NODE_ENVL,
    DATABASE_URL:process.env.DATABASE_URL,
    FRONTEND_URL:process.env.NODE_ENVL==="development"
        ? process.env.FRONTEND_LOCAL_URL
        : process.env.FRONTEND_LIVE_URL
}

module.exports=config