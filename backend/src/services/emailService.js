const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function isSmtpConfigured() {
  return Boolean(
    env.email.mode === 'smtp' &&
      env.email.host &&
      env.email.user &&
      env.email.pass
  );
}

function getTransporter() {
  if (!transporter && isSmtpConfigured()) {
    transporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.secure,
      auth: {
        user: env.email.user,
        pass: env.email.pass,
      },
    });
  }
  return transporter;
}

/**
 * Sends an email via SMTP if configured; otherwise logs it clearly as development mode.
 * Never claims an email was actually delivered when in log mode.
 */
async function sendEmail({ to, subject, text, html }) {
  if (!isSmtpConfigured()) {
    console.log('\n--- [Email DEV LOG MODE - Not Actually Sent] ---');
    console.log(`To:      ${to}`);
    console.log(`From:    ${env.email.from}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body:\n${text}`);
    console.log('------------------------------------------------\n');
    return {
      delivery_mode: 'log',
      status: 'logged',
      error_message: null,
      sent_at: null,
    };
  }

  try {
    await getTransporter().sendMail({
      from: env.email.from,
      to,
      subject,
      text,
      html: html || undefined,
    });
    return {
      delivery_mode: 'smtp',
      status: 'sent',
      error_message: null,
      sent_at: new Date().toISOString(),
    };
  } catch (err) {
    console.error(`[Email] SMTP send failed to ${to}:`, err.message);
    return {
      delivery_mode: 'smtp',
      status: 'failed',
      error_message: err.message,
      sent_at: null,
    };
  }
}

module.exports = { sendEmail, isSmtpConfigured };
