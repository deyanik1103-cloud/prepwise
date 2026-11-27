const dns=require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
require("dotenv").config()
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