const sendEmail = async ({ to, subject, html }) => {
    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.BREVO_FROM_EMAIL;
    const senderName = process.env.BREVO_FROM_NAME || 'Subly';

    if (!apiKey) {
        throw new Error('BREVO_API_KEY is missing. Add it to your backend environment file.');
    }

    if (!senderEmail) {
        throw new Error('BREVO_FROM_EMAIL is missing. Add your verified Brevo sender email to the backend environment file.');
    }

    if (!to || !subject || !html) {
        throw new Error('Email recipient, subject and HTML content are required.');
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
            accept: 'application/json',
            'api-key': apiKey,
            'content-type': 'application/json',
        },
        body: JSON.stringify({
            sender: { name: senderName, email: senderEmail },
            to: [{ email: to }],
            subject,
            htmlContent: html,
        }),
    });

    let result = {};
    try {
        result = await response.json();
    } catch {
        // Keep the provider's HTTP status as the useful error if its body is not JSON.
    }

    if (!response.ok) {
        const details = result.message || result.code || `HTTP ${response.status}`;
        console.error('Brevo email sending failed:', result);
        throw new Error(`Brevo could not send the email: ${details}`);
    }

    return result;
};

export default sendEmail;
