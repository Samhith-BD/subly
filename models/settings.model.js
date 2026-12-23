import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },
  currency: {
    type: String,
    enum: ['INR', 'USD', 'EUR'],
    default: 'INR',
  },
  timezone: {
    type: String,
    default: 'Asia/Kolkata',
    trim: true,
  },
  dateFormat: {
    type: String,
    enum: ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'],
    default: 'DD/MM/YYYY',
  },
  notifications: {
    email: { type: Boolean, default: true },
    renewalReminders: { type: Boolean, default: true },
    reminderDays: {
      type: [Number],
      default: [1, 3, 7],
      validate: {
        validator: values => values.every(value => [1, 3, 7, 14, 30].includes(value)),
        message: 'Reminder days must be selected from 1, 3, 7, 14 or 30.',
      },
    },
  },
  appearance: {
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
    compactView: { type: Boolean, default: false },
  },
}, { timestamps: true, minimize: false });

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
