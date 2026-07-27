import 'dotenv/config'
import express from 'express'
import cookieParser from 'cookie-parser'

const app = express()
const PORT = process.env.PORT || 4000


// middlewares 
app.use(express.json())
app.use(express.urlencoded({extended: true}))
app.use(cookieParser())

// routes
app.get("/", (req, res) => {
    res.send("Working")
})

app.listen(PORT, () => {
    console.log(`Server running on port: ${PORT}`)
})
