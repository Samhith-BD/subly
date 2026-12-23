import { ServerDescriptionChangedEvent } from "mongodb";
import mongoose from "mongoose";

const SubscriptionSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true,"Subscription name is required"],
        trim: true,
        minlength: 2,
        maxlength: 100,
    },
    price: {
        type: Number,
        required: [true, "Subscription price is required"],
        min: [0, 'Price must be greater than 0'],
    },
    currency: {
        type: String,
        enum: ['INR','USD', 'EUR'],
        default: 'INR'
    },
    frequency: {
        type: String,
        enum: ['daily', 'weekly', 'yearly', 'monthly'],
        required: true
    },
    category: {
        type: String,
        enum: ['sports', 'entertainment', 'games', 'finance', 'political', 'lifestyle', 'technology', 'others'],
        required: true,
        trim: true,

    },
    status: {
        type: String,
        enum: ["active", 'cancelled', 'expired'],
        default: "active",
    },
    startDate: {
        type: Date,
        required: true,
        validate: {
            validator: (value) => value <= new Date(),
            message: 'Start date must be in past or this day',
        }
    },
    renewalDate: {
        type: Date,
        validate: {
            validator: function (value) {
                return value >= this.startDate;
            },
            message: 'Renewal date must be after start date',
        }
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required:  true,
        index: true,
    }
}, {timestamps: true});

SubscriptionSchema.pre('save', function (next) {
    if(!this.renewalDate) {
        const renewalPeriod = {
            daily: 1,
            weekly: 7,
            monthly: 30,
            yearly: 365,
        };

        this.renewalDate = new Date(this.startDate);
        this.renewalDate.setDate(this.renewalDate.getDate() + renewalPeriod[this.frequency]);
    }
    if(this.renewalDate < new Date()) {
        this.status = 'expired';
    }
});

const Subscription = mongoose.model('Subscription', SubscriptionSchema);

export default Subscription;