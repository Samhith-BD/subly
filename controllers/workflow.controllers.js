import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezonePlugin from 'dayjs/plugin/timezone.js';

dayjs.extend(utc);
dayjs.extend(timezonePlugin);

import { createRequire } from 'module';
import sendEmail from '../utility/email.js';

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

  if (!subscription.user?.email) {
    console.warn(`No email address found for subscription ${subscriptionId}.`);
    return;
  }

  const reminderDays = [...(notifications?.reminderDays ?? [1, 3, 7])]
    .sort((a, b) => b - a);

  // Subscription renewal dates are calendar dates. Interpret them at midnight
  // in the account's selected timezone, rather than the server's timezone.
  const renewalDay = dayjs(subscription.renewalDate).utc().format('YYYY-MM-DD');
  const renewalDate = dayjs.tz(renewalDay, timezone).startOf('day');

  if (renewalDate.isBefore(dayjs().tz(timezone), 'day')) {
    console.log(`Renewal date has passed for subscription ${subscriptionId}. Stopping workflow.`);
    return;
  }

  for (const daysBefore of reminderDays) {
    const reminderDate = renewalDate.subtract(daysBefore, 'day').startOf('day');
    console.log(`Reminder date (${timezone}):`, reminderDate.format());

    if (reminderDate.isAfter(dayjs().tz(timezone))) {
      await context.sleepUntil(`Reminder ${daysBefore} days before`, reminderDate.toDate());
      await triggerReminder(context, daysBefore, subscription, timezone);
    }
  }
});

const fetchSubscription = async (context, subscriptionId) => context.run('get subscription', async () =>
  Subscription.findById(subscriptionId).populate('user', 'name email')
);

const fetchUserSettings = async (context, userId) => {
  if (!userId) return null;
  return context.run('get user reminder preferences', async () =>
    Settings.findOne({ user: userId }).lean()
  );
};

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[character]));

const triggerReminder = async (context, daysBefore, subscription, timezone) => {
  const recipient = subscription.user.email;
  const userName = subscription.user.name || 'there';
  const subscriptionName = subscription.name || 'your subscription';
  const renewalDate = dayjs(subscription.renewalDate).tz(timezone).format('D MMMM YYYY');
  const price = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: subscription.currency || 'INR',
  }).format(subscription.price || 0);
  const timing = daysBefore === 1 ? 'tomorrow' : `in ${daysBefore} days`;

  console.log(`Sending ${daysBefore}-day renewal reminder for ${subscriptionName} to ${recipient}.`);

  // context.run makes this send step idempotent across workflow retries.
  return context.run(`send renewal email ${daysBefore} days before`, async () => {
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#202124;line-height:1.6">
        <h2 style="color:#635bff">Your subscription renewal is coming up</h2>
        <p>Hi ${escapeHtml(userName)},</p>
        <p>This is a friendly reminder that <strong>${escapeHtml(subscriptionName)}</strong> is due for renewal ${timing}.</p>
        <div style="background:#f5f5f7;border-radius:10px;padding:16px;margin:20px 0">
          <p style="margin:4px 0"><strong>Subscription:</strong> ${escapeHtml(subscriptionName)}</p>
          <p style="margin:4px 0"><strong>Renewal date:</strong> ${escapeHtml(renewalDate)}</p>
          <p style="margin:4px 0"><strong>Amount:</strong> ${escapeHtml(price)}</p>
        </div>
        <p>Make sure your payment method is ready.</p>
        <p>— Team Subly</p>
      </div>
    `;

    return sendEmail({
      to: recipient,
      subject: `${subscriptionName} renews ${timing} | Subly`,
      html,
    });
  });
};
