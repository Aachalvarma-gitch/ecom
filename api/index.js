const express = require('express')

const app = express()

app.listen(5000,()=>{
    console.log(`app running`);
    
})
module.exports=app