import mongoose from "mongoose";

const userSchema  = new mongoose.Schema({
    name: {
        type: String,
        required: [true, "User name is required"],
        trim: true,
        minlength: 2,
        maxlength: 100,
    },
    email: {
        type: String, 
        required: [true, "Email is required"],
        unique: true,
        trim: true,
        lowercase: true,
        minlength: 2,
        maxlength: 255,
        match: [/\S+@\S+\.\S+/, "Please fill a valid email address"],
    },
    password: {
        type: String,
        required: [true,"Password is required"],
        minlength: 8,
    },
    emailVerified: {
        type: Boolean,
        default: false,
    },
    verificationTokenHash: {
        type: String,
        select: false,
    },
    verificationTokenExpires: {
        type: Date,
        select: false,
    },
    verificationEmailSentAt: {
        type: Date,
        select: false,
    }
}, {timestamps: true});

const User = mongoose.model("User", userSchema);

export default User;