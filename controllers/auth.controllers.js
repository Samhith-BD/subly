import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import { JWT_EXPIRES_IN, JWT_SECRET } from '../config/env.js';

const createAuthResponse = (user) => {
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    const safeUser = user.toObject();
    delete safeUser.password;
    return { token, user: safeUser };
};

export const signUp = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
        }
        if (password.length < 8) {
            return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({ success: false, message: 'An account with this email already exists. Please sign in.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
        });

        return res.status(201).json({
            success: true,
            message: 'Account created successfully.',
            data: createAuthResponse(user),
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'An account with this email already exists. Please sign in.' });
        }
        next(error);
    }
};

export const signIn = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email: email?.trim().toLowerCase() });

        if (!user) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
        const isPasswordValid = await bcrypt.compare(password || '', user.password);
        if (!isPasswordValid) return res.status(401).json({ success: false, message: 'Invalid email or password.' });

        return res.status(200).json({
            success: true,
            message: 'User signed in successfully.',
            data: createAuthResponse(user),
        });
    } catch (error) {
        next(error);
    }
};

export const signOut = async (req, res) => {
    return res.status(200).json({ success: true, message: 'Signed out successfully.' });
};
