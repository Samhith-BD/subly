import { Timestamp } from "mongodb";
import mongoose, { mongo } from "mongoose";

const userSchema  = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "User name is required"],
        trim: true,
        minlength: 2,
        maxlenght: 100,
    },
    email: {
        type: String, 
        required: [true, "Email is required"],
        unique: true,
        trim: false,
        lowercase: true,
        minlength: 2,
        maxlenght: 255,
        match: [/\S+@\S+\.\S+/, "Please fill a valid email address"],
    },
    password: {
        type: String,
        required: [true,"Password is required"],
        minlength: 8,
    }
}, {timestamps: true});

const User = mongoose.model("User", userSchema);

export default User;