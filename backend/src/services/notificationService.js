const { query } = require('../config/database');
const { sendEmail } = require('./emailService');

async function createNotification({ bookingId = null, userId, recipientEmail, type, subject, body }) {
  const delivery = await sendEmail({
    to: recipientEmail,
    subject,
    text: body,
  });

  const res = await query(
    `INSERT INTO notifications
       (booking_id, user_id, recipient_email, type, subject, body, channel, delivery_mode, status, error_message, sent_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'email', $7, $8, $9, $10)
     RETURNING *`,
    [
      bookingId,
      userId,
      recipientEmail,
      type,
      subject,
      body,
      delivery.delivery_mode,
      delivery.status,
      delivery.error_message,
      delivery.sent_at,
    ]
  );

  return res.rows[0];
}

async function notifyBookingEvent({ type, booking, customer, host, product, meetingUrl, extraNote = '' }) {
  const startStr = new Date(booking.start_time).toUTCString();
  const endStr = new Date(booking.end_time).toUTCString();

  const templates = {
    booking_confirmed: {
      subject: `Meeting Confirmed: ${product.name} Demo (${booking.reference_code})`,
      body: `Your meeting for ${product.name} with ${host.full_name} is confirmed.\nReference: ${booking.reference_code}\nStart: ${startStr}\nEnd: ${endStr}\nDuration: ${booking.duration_minutes} minutes\nMeeting Link: ${meetingUrl || 'Pending'}\n${extraNote}`,
    },
    booking_cancelled: {
      subject: `Meeting Cancelled: ${product.name} (${booking.reference_code})`,
      body: `Your meeting for ${product.name} scheduled for ${startStr} has been cancelled.\n${extraNote ? `Reason: ${extraNote}` : ''}`,
    },
    booking_rescheduled: {
      subject: `Meeting Rescheduled: ${product.name} (${booking.reference_code})`,
      body: `Your meeting for ${product.name} has been rescheduled.\nNew Start: ${startStr}\nNew End: ${endStr}\nDuration: ${booking.duration_minutes} minutes\n${extraNote}`,
    },
    meeting_extended: {
      subject: `Meeting Extended: ${product.name} (${booking.reference_code})`,
      body: `Your meeting with ${host.full_name} has been extended.\nUpdated End Time: ${endStr}\nNew Duration: ${booking.duration_minutes} minutes\n${extraNote}`,
    },
    meeting_reduced: {
      subject: `Meeting Duration Updated: ${product.name} (${booking.reference_code})`,
      body: `The duration of your meeting with ${host.full_name} has been reduced.\nUpdated End Time: ${endStr}\nNew Duration: ${booking.duration_minutes} minutes\n${extraNote}`,
    },
    meeting_started: {
      subject: `Meeting Started: ${product.name} (${booking.reference_code})`,
      body: `Your host ${host.full_name} has started the meeting.\nJoin Link: ${meetingUrl || 'Check dashboard'}`,
    },
    meeting_ended: {
      subject: `Meeting Completed: ${product.name} (${booking.reference_code})`,
      body: `Thank you for attending the ${product.name} demonstration with ${host.full_name}.`,
    },
    meeting_reminder: {
      subject: `Reminder: Upcoming ${product.name} Demo (${booking.reference_code})`,
      body: `Reminder that your ${product.name} meeting starts at ${startStr}.\nDuration: ${booking.duration_minutes} minutes\nJoin Link: ${meetingUrl || 'Check dashboard'}`,
    },
  };

  const tpl = templates[type];
  if (!tpl) return [];

  const results = [];
  if (customer) {
    results.push(
      await createNotification({
        bookingId: booking.id,
        userId: customer.id,
        recipientEmail: customer.email,
        type,
        subject: tpl.subject,
        body: tpl.body,
      })
    );
  }
  if (host) {
    results.push(
      await createNotification({
        bookingId: booking.id,
        userId: host.id,
        recipientEmail: host.email,
        type,
        subject: `[Host Copy] ${tpl.subject}`,
        body: tpl.body,
      })
    );
  }
  return results;
}

module.exports = { createNotification, notifyBookingEvent };
