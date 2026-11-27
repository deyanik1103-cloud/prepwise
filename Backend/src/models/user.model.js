const mongoose = require("mongoose");


const userSchema = new mongoose.Schema({
    username:{
        type: String,
        unique:[true, "username already exist"],
        required: true,
    },

    email: {
        type: String,
        unique:[true,"Account already exists with this email address"],
        required: true,
    },

    password: {
        type: String,
        required: true
    },

    emailVerified: {
        type: Boolean,
        default: true
    },

    tokenVersion: {
        type: Number,
        default: 0
    }
})

const userModel = mongoose.model("user", userSchema)

module.exports = userModel;