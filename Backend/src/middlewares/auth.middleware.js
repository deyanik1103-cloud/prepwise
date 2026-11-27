const jwt = require("jsonwebtoken");
const tokenBalcklistModel = require("../models/blacklist.model");
const userModel = require("../models/user.model");


async function authUser(req, res, next){
    const token = req.cookies.token

    if(!token) {
        return res.status(401).json({
            message:"Token not provided."
        })
    }

    const isTokenBlacklisted = await tokenBalcklistModel.findOne({
        token
    })

    if(isTokenBlacklisted) {
        return res.status(401).json({
            message: "Token is invalid."
        })
    }
    let decoded
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
        return res.status(401).json({
            message:"Invalid token."
        })
    }

    const user = await userModel.findById(decoded.id).select("tokenVersion")
    if (!user || (decoded.tokenVersion || 0) !== (user.tokenVersion || 0)) {
        return res.status(401).json({
            message: "Session is invalid. Please sign in again."
        })
    }

    req.user = decoded
    return next()
}

module.exports = {authUser}