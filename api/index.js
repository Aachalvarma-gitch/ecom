
const express = require('express')
const config = require('./config')
require("dotenv").config({})

const app = express()

app.get("/health",async(req,res)=>{
    return res.json({
        message:"server running",
        envirment:config.NODE_ENVL,
        frontend:config.FRONTEND_URL
    })
})

app.listen(5000,()=>{
    console.log(`app running`);
    
})
module.exports=app