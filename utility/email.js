import { Resend } from 'resend';

const sendEmail = async ({ to, subject, html }) => {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL || 'Subly <onboarding@resend.dev>';

    if (!apiKey) {
        throw new Error('RESEND_API_KEY is missing. Add it to your backend environment file.');
    }
    if (!to || !subject || !html) {
        throw new Error('Email recipient, subject and HTML content are required.');
    }

    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({ from, to, subject, html });

    if (error) {
        console.error('Resend email sending failed:', error);
        throw new Error(`Resend could not send the email: ${error.message || 'Unknown provider error'}`);
    }

    return data;
};

export default sendEmail;
