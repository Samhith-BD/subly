import { workflowclient } from '../config/upstash.js';
import Subcription from '../models/subscription.model.js'
import {SERVER_URL} from '../config/env.js'

export const createSubscription = async ( req, res, next ) => {
    
    try {
        const subscription = await Subcription.create ({
            ...req.body, 
            user: req.user._id,
        }); 
        const { workflowRunId } = await workflowclient.trigger({
            url: `${SERVER_URL}/api/v1/workflows/subscription/reminder`,
            body: {
                subscriptionId: subscription._id.toString(),
            },
        }); 
        
        res.status(201).json({success: true, data: {subscription, workflowRunId}});
    }catch(error) {
        next(error);
    }
}


export const getUserSubscriptions = async (req, res, next) => {
    try {
        const subscriptions = await Subcription.find({
            user: req.user._id
        });

        res.status(200).json({
            success: true,
            data: subscriptions
        });

    } catch (error) {
        next(error);
    }
}


export const allSubscriptions = async (req, res, next) => {
    try {
      const subscriptions = await Subcription.find();

      res.status(200).json({success: true, data: subscriptions});

    } catch(error) {
        next(error)
    }

}

export const idSubscriptions = async (req, res, next) => {
    try {

        const subscription = await Subcription.findById(req.params.id);

        if (!subscription) {
            return res.status(404).json({ success: false, message: "Subscription not found"});
        }

        if (subscription.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({success: false, message: "Not your subscription"});
        }   

        res.status(200).json({success: true, data: subscription});

    } catch (error) {
        next(error)
    }
}

export const updateSubscription = async (req, res, next) => {
    try {
        const subscription = await Subcription.findOne({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!subscription) {
            return res.status(404).json({ success: false, message: 'Subscription not found' });
        }

        const allowedFields = ['name', 'price', 'currency', 'frequency', 'category', 'startDate'];
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) subscription[field] = req.body[field];
        }

        // Recalculate the next renewal whenever the start date or billing cycle changes.
        if (req.body.startDate !== undefined || req.body.frequency !== undefined) {
            const days = { daily: 1, weekly: 7, monthly: 30, yearly: 365 };
            const renewalDate = new Date(subscription.startDate);
            renewalDate.setDate(renewalDate.getDate() + days[subscription.frequency]);
            subscription.renewalDate = renewalDate;
            subscription.status = renewalDate < new Date() ? 'expired' : 'active';
        }

        await subscription.save();
        res.status(200).json({
            success: true,
            data: subscription,
            message: 'Subscription updated successfully',
        });
    } catch (error) {
        next(error);
    }
};

export const deleteSubscription = async (req, res, next) => {
    try {
        const subscription = await Subcription.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id,
        });

        if (!subscription) {
            return res.status(404).json({ success: false, message: 'Subscription not found' });
        }

        res.status(200).json({ success: true, message: 'Subscription deleted successfully' });
    } catch (error) {
        next(error);
    }
};
