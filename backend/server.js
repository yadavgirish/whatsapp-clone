import 'dotenv/config'
import express from 'express'
import cookieParser from 'cookie-parser'
import connectDB from './config/mongoDB.js'
import authRouter from './routes/authRoute.js'

const app = express()
const PORT = process.env.PORT || 4000

// Database
connectDB()

// Middlewares 
app.use(express.json())
app.use(express.urlencoded({extended: true}))
app.use(cookieParser())

// Routes
app.use('/api/auth', authRouter)

// Server
app.listen(PORT, () => {
    console.log(`Server running on port: ${PORT}`)
})
