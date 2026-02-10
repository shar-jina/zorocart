const express=require('express')
require('dotenv').config()
const cors=require('cors')
require('./DB/db')
const router=require('./route/route')


const zcserver=express()
zcserver.use(cors())
zcserver.use(express.json())
zcserver.use(router)

PORT=process.env.PORT||3000
zcserver.listen(PORT,()=>{
    console.log(`plserver run at the port ${PORT}`);
    
})
zcserver.get('/',(req,res)=>{
    res.status(200).send("server running at the port 3000")
})