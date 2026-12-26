import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/user.model.js';
import Settings from '../models/settings.model.js';
import Subscription from '../models/subscription.model.js';
import sendEmail from '../utility/email.js';

const publicUser = user => ({
  id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const validTimezone = timezone => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
};

export const getSettings = async (req, res, next) => {
  try {
    const settings = await Settings.findOneAndUpdate(
      { user: req.user._id },
      { $setOnInsert: { user: req.user._id } },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );
    res.status(200).json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

export const updateSettings = async (req, res, next) => {
  try {
    const { currency, timezone, dateFormat, notifications, appearance } = req.body;
    const update = {};

    if (currency !== undefined) {
      if (!['INR', 'USD', 'EUR'].includes(currency)) {
        return res.status(400).json({ success: false, message: 'Unsupported currency.' });
      }
      update.currency = currency;
    }

    if (timezone !== undefined) {
      if (typeof timezone !== 'string' || !validTimezone(timezone)) {
        return res.status(400).json({ success: false, message: 'Please provide a valid IANA timezone.' });
      }
      update.timezone = timezone;
    }

    if (dateFormat !== undefined) {
      if (!['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].includes(dateFormat)) {
        return res.status(400).json({ success: false, message: 'Unsupported date format.' });
      }
      update.dateFormat = dateFormat;
    }

    if (notifications !== undefined) {
      if (!notifications || typeof notifications !== 'object' || Array.isArray(notifications)) {
        return res.status(400).json({ success: false, message: 'Notifications must be an object.' });
      }
      const allowed = ['email', 'renewalReminders', 'reminderDays'];
      for (const key of Object.keys(notifications)) {
        if (!allowed.includes(key)) return res.status(400).json({ success: false, message: `Unknown notification setting: ${key}` });
      }
      for (const key of ['email', 'renewalReminders']) {
        if (notifications[key] !== undefined && typeof notifications[key] !== 'boolean') {
          return res.status(400).json({ success: false, message: `${key} must be true or false.` });
        }
        if (notifications[key] !== undefined) update[`notifications.${key}`] = notifications[key];
      }
      if (notifications.reminderDays !== undefined) {
        const days = notifications.reminderDays;
        if (!Array.isArray(days) || days.some(day => ![1, 3, 7, 14, 30].includes(day))) {
          return res.status(400).json({ success: false, message: 'Reminder days must be selected from 1, 3, 7, 14 or 30.' });
        }
        update['notifications.reminderDays'] = [...new Set(days)].sort((a, b) => a - b);
      }
    }

    if (appearance !== undefined) {
      if (!appearance || typeof appearance !== 'object' || Array.isArray(appearance)) {
        return res.status(400).json({ success: false, message: 'Appearance must be an object.' });
      }
      const allowed = ['theme', 'compactView'];
      for (const key of Object.keys(appearance)) {
        if (!allowed.includes(key)) return res.status(400).json({ success: false, message: `Unknown appearance setting: ${key}` });
      }
      if (appearance.theme !== undefined) {
        if (!['light', 'dark', 'system'].includes(appearance.theme)) return res.status(400).json({ success: false, message: 'Theme must be light, dark or system.' });
        update['appearance.theme'] = appearance.theme;
      }
      if (appearance.compactView !== undefined) {
        if (typeof appearance.compactView !== 'boolean') return res.status(400).json({ success: false, message: 'compactView must be true or false.' });
        update['appearance.compactView'] = appearance.compactView;
      }
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid settings were provided.' });
    }

    const settings = await Settings.findOneAndUpdate(
      { user: req.user._id },
      { $set: update, $setOnInsert: { user: req.user._id } },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );
    res.status(200).json({ success: true, message: 'Settings updated successfully.', data: settings });
  } catch (error) {
    next(error);
  }
};

export const sendTestEmail = async (req, res, next) => {
  try {
    const recipient = req.user?.email;
    if (!recipient) {
      return res.status(400).json({ success: false, message: 'Your account does not have an email address.' });
    }

    const safeName = String(req.user.name || 'there').replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[character]));

    await sendEmail({
      to: recipient,
      subject: 'Your Subly test email is working!',
      html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#202124;line-height:1.6"><h2 style="color:#15966a">Email delivery is connected</h2><p>Hi ${safeName},</p><p>This is a test email from Subly. If you received this message, your Brevo email integration is working.</p><p>You'll receive renewal reminders according to the preferences saved in your Subly Settings.</p><p>— Team Subly</p></div>`,
    });

    res.status(200).json({ success: true, message: `Test email sent to ${recipient}. Check your inbox (and spam folder).` });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const update = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
        return res.status(400).json({ success: false, message: 'Name must be between 2 and 100 characters.' });
      }
      update.name = name.trim();
    }

    if (email !== undefined) {
      if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
        return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
      }
      update.email = email.trim().toLowerCase();
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ success: false, message: 'Provide a name or email to update.' });
    }

    const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true, runValidators: true }).select('-password');
    res.status(200).json({ success: true, message: 'Profile updated successfully.', data: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'That email address is already in use.' });
    next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return res.status(400).json({ success: false, message: 'Current and new passwords are required.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ success: false, message: 'New password must contain at least 8 characters.' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ success: false, message: 'New password must be different from the current password.' });
    }

    const user = await User.findById(req.user._id);
    const matches = await bcrypt.compare(currentPassword, user.password);
    if (!matches) return res.status(401).json({ success: false, message: 'Current password is incorrect.' });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.status(200).json({ success: true, message: 'Password changed successfully. Please sign in again on your other devices.' });
  } catch (error) {
    next(error);
  }
};

export const deleteAccount = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const { password } = req.body;
    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ success: false, message: 'Your password is required to delete the account.' });
    }
    const user = await User.findById(req.user._id);
    const matches = await bcrypt.compare(password, user.password);
    if (!matches) return res.status(401).json({ success: false, message: 'Password is incorrect.' });

    await session.withTransaction(async () => {
      await Subscription.deleteMany({ user: user._id }).session(session);
      await Settings.deleteOne({ user: user._id }).session(session);
      await User.deleteOne({ _id: user._id }).session(session);
    });
    res.status(200).json({ success: true, message: 'Account and associated subscription data deleted successfully.' });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

const csvCell = value => `"${String(value ?? '').replaceAll('"', '""')}"`;

export const exportSubscriptions = async (req, res, next) => {
  try {
    const subscriptions = await Subscription.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    const columns = ['Name', 'Price', 'Currency', 'Frequency', 'Category', 'Status', 'Start Date', 'Renewal Date'];
    const rows = subscriptions.map(item => [
      item.name, item.price, item.currency, item.frequency, item.category, item.status,
      item.startDate ? new Date(item.startDate).toISOString() : '',
      item.renewalDate ? new Date(item.renewalDate).toISOString() : '',
    ]);
    const csv = [columns, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="subly-subscriptions.csv"');
    res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    next(error);
  }
};
