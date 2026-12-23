import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezonePlugin from 'dayjs/plugin/timezone.js';

dayjs.extend(utc);
dayjs.extend(timezonePlugin);
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { serve } = require('@upstash/workflow/express');

import Subscription from '../models/subscription.model.js';
import Settings from '../models/settings.model.js';

export const sendReminders = serve(async context => {
  const { subscriptionId } = context.requestPayload;
  const subscription = await fetchSubscription(context, subscriptionId);

  if (!subscription || subscription.status !== 'active') return;

  const settings = await fetchUserSettings(context, subscription.user?._id);
  const notifications = settings?.notifications;
  const timezone = settings?.timezone || 'Asia/Kolkata';

  // Respect each user's saved reminder and email preferences.
  if (notifications?.renewalReminders === false || notifications?.email === false) {
    console.log(`Renewal reminders are disabled for user ${subscription.user?._id}.`);
    return;
  }

  const reminderDays = [...(notifications?.reminderDays ?? [1, 3, 7])]
    .sort((a, b) => b - a);
  // Subscription renewal dates are calendar dates. Interpret them at midnight
  // in the account's selected timezone, rather than the server's timezone.
  const renewalDay = dayjs(subscription.renewalDate).utc().format('YYYY-MM-DD');
  const renewalDate = dayjs.tz(renewalDay, timezone).startOf('day');
  const now = dayjs().tz(timezone);

  if (renewalDate.isBefore(now, 'day')) {
    console.log(`Renewal date has passed for subscription ${subscriptionId}. Stopping workflow.`);
    return;
  }

  for (const daysBefore of reminderDays) {
    const reminderDate = renewalDate.subtract(daysBefore, 'day').startOf('day');
    console.log(`Reminder date (${timezone}):`, reminderDate.format());

    if (reminderDate.isAfter(dayjs().tz(timezone))) {
      await context.sleepUntil(`Reminder ${daysBefore} days before`, reminderDate.toDate());
      await triggerReminder(context, `Reminder ${daysBefore} days before`, subscription);
    }
  }
});

const fetchSubscription = async (context, subscriptionId) => context.run('get subscription', async () =>
  Subscription.findById(subscriptionId).populate('user', 'name email')
);

const fetchUserSettings = async (context, userId) => {
  if (!userId) return null;
  return context.run('get user reminder preferences', async () => Settings.findOne({ user: userId }).lean());
};

const triggerReminder = async (context, label, subscription) => {
  console.log(`Triggering ${label} for ${subscription.name} (${subscription.user?.email ?? 'no email'}).`);
  // This is the existing workflow placeholder. Connect your email provider here
  // when email delivery is implemented; the user's reminder preferences are
  // already checked before this step.
  return context.run(label, async () => true);
};
