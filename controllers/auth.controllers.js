import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { JWT_EXPIRES_IN, JWT_SECRET, CLIENT_URL } from "../config/env.js";
import sendEmail from "../utility/email.js";

const VERIFICATION_EXPIRY_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

const createVerificationToken = () => crypto.randomBytes(32).toString("hex");
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const escapeHtml = (value = "") => String(value).replace(/[&<>\"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
}[char]));

const createVerificationEmail = (name, verificationUrl) => `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#222;line-height:1.6">
      <h2>Verify your Subly email</h2>
      <p>Hi ${escapeHtml(name)},</p>
      <p>Thanks for creating a Subly account. Verify your email address to activate your account and receive subscription reminders.</p>
      <p><a href="${verificationUrl}" style="display:inline-block;padding:12px 20px;background:#635bff;color:#fff;text-decoration:none;border-radius:6px">Verify email address</a></p>
      <p>This link expires in 24 hours. If you did not create this account, you can ignore this email.</p>
    </div>`;

const sendVerificationEmail = async (user, rawToken) => {
    const frontendUrl = (CLIENT_URL || process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
    const verificationUrl = `${frontendUrl}/verify-email?token=${encodeURIComponent(rawToken)}&email=${encodeURIComponent(user.email)}`;
    await sendEmail({
        to: user.email,
        subject: "Verify your Subly email address",
        html: createVerificationEmail(user.name, verificationUrl),
    });
};

export const signUp = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: "Name, email and password are required." });
        }
        if (password.length < 8) {
            return res.status(400).json({ success: false, message: "Password must be at least 8 characters long." });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            if (existingUser.emailVerified) {
                return res.status(409).json({ success: false, message: "An account with this email already exists." });
            }
            return res.status(409).json({
                success: false,
                code: "EMAIL_NOT_VERIFIED",
                message: "An account already exists with this email but it is not verified. Request a new verification email.",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const rawToken = createVerificationToken();
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            emailVerified: false,
            verificationTokenHash: hashToken(rawToken),
            verificationTokenExpires: new Date(Date.now() + VERIFICATION_EXPIRY_MS),
            verificationEmailSentAt: new Date(),
        });

        try {
            await sendVerificationEmail(user, rawToken);
        } catch (emailError) {
            console.error("Verification email could not be sent:", emailError);
            return res.status(502).json({
                success: false,
                code: "VERIFICATION_EMAIL_FAILED",
                accountCreated: true,
                message: "Your account was created, but we could not send the verification email. Please try resending it.",
            });
        }

        return res.status(201).json({
            success: true,
            message: "Account created. Check your inbox and verify your email before signing in.",
            data: { email: user.email, emailVerified: false },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "An account with this email already exists." });
        }
        next(error);
    }
};

export const verifyEmail = async (req, res, next) => {
    try {
        const { token, email } = req.body;
        if (!token || !email) {
            return res.status(400).json({ success: false, message: "Verification token and email are required." });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() })
            .select("+verificationTokenHash +verificationTokenExpires");
        if (!user) {
            return res.status(400).json({ success: false, message: "This verification link is invalid or has expired." });
        }
        if (user.emailVerified) {
            return res.status(200).json({ success: true, message: "Your email is already verified. You can sign in." });
        }
        if (!user.verificationTokenHash || !user.verificationTokenExpires || user.verificationTokenExpires < new Date() || user.verificationTokenHash !== hashToken(token)) {
            return res.status(400).json({ success: false, message: "This verification link is invalid or has expired. Request a new one." });
        }

        user.emailVerified = true;
        user.verificationTokenHash = undefined;
        user.verificationTokenExpires = undefined;
        user.verificationEmailSentAt = undefined;
        await user.save();

        return res.status(200).json({ success: true, message: "Email verified successfully. You can now sign in." });
    } catch (error) {
        next(error);
    }
};

export const resendVerificationEmail = async (req, res, next) => {
    try {
        const { email } = req.body;
        if (!email) return res.status(400).json({ success: false, message: "Email is required." });

        const user = await User.findOne({ email: email.trim().toLowerCase() })
            .select("+verificationTokenHash +verificationTokenExpires +verificationEmailSentAt");

        // Use the same response for unknown and verified addresses to avoid account enumeration.
        const genericMessage = "If an unverified account exists for that email, a verification link will be sent.";
        if (!user || user.emailVerified) {
            return res.status(200).json({ success: true, message: genericMessage });
        }
        if (user.verificationEmailSentAt && Date.now() - user.verificationEmailSentAt.getTime() < RESEND_COOLDOWN_MS) {
            return res.status(429).json({ success: false, message: "Please wait a minute before requesting another verification email." });
        }

        const rawToken = createVerificationToken();
        user.verificationTokenHash = hashToken(rawToken);
        user.verificationTokenExpires = new Date(Date.now() + VERIFICATION_EXPIRY_MS);
        user.verificationEmailSentAt = new Date();
        await user.save();
        await sendVerificationEmail(user, rawToken);

        return res.status(200).json({ success: true, message: genericMessage });
    } catch (error) {
        next(error);
    }
};

export const signIn = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: email?.trim().toLowerCase() });

        if (!user) return res.status(401).json({ success: false, message: "Invalid email or password." });
        const isPasswordValid = await bcrypt.compare(password || "", user.password);
        if (!isPasswordValid) return res.status(401).json({ success: false, message: "Invalid email or password." });

        if (!user.emailVerified) {
            return res.status(403).json({
                success: false,
                code: "EMAIL_NOT_VERIFIED",
                message: "Please verify your email address before signing in.",
            });
        }

        const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
        const safeUser = user.toObject();
        delete safeUser.password;

        return res.status(200).json({
            success: true,
            message: "User signed in successfully.",
            data: { token, user: safeUser },
        });
    } catch (error) {
        next(error);
    }
};

export const signOut = async (req, res) => {
    return res.status(200).json({ success: true, message: "Signed out successfully." });
};
