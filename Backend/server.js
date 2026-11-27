const dns=require('dns');
const path = require("path")
dns.setServers(['8.8.8.8', '1.1.1.1']);
require("dotenv").config({ path: path.resolve(__dirname, ".env") })
const app = require("./src/app");
const connectToDB = require("./src/config/database")



async function startServer() {
    await connectToDB()

    const port = Number(process.env.PORT) || 3000
    app.listen(port,()=>{
        console.log(`Server is running on port ${port}`)
    })
}

startServer().catch((error) => {
    console.error("Failed to start the server because the database connection failed.", error)
    process.exitCode = 1
})