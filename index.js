const express=require('express')
require('dotenv').config()
const cors=require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
require('./DB/db')
const router=require('./route/route')


const zcserver=express()

// 🛑 SECURITY FIX: Add HTTP Security Headers
zcserver.use(helmet())

// 🛑 SECURITY FIX: Restrictive CORS
// Note: You must add FRONTEND_URL=http://localhost:5173 (or your domain) to .env
const corsOptions = {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
};
zcserver.use(cors(corsOptions))
zcserver.use(express.json())

// 🛑 SECURITY FIX: General API Rate Limiting (Prevents typical DoS)
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per window
    message: { message: "Too many requests from this IP, please try again after 15 minutes" },
    standardHeaders: true,
    legacyHeaders: false,
});
zcserver.use('/api', apiLimiter) // Apply to all API routes (if router uses /api)
// Wait, router is currently injected at root. So we apply it to root routes.
zcserver.use(apiLimiter)

zcserver.use(router)

PORT=process.env.PORT||3000
zcserver.listen(PORT,()=>{
    console.log(`plserver run at the port ${PORT}`);
    
})
zcserver.get('/',(req,res)=>{
    res.status(200).send("server running at the port 3000")
})