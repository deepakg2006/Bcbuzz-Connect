const { sendSuccess } = require('../utils/response');
const meetingService = require('../services/meetingService');
const { getProviderStatuses } = require('../services/meetingProviders');

async function getProviders(req, res) {
  return sendSuccess(res, getProviderStatuses(), 'Meeting provider statuses retrieved');
}

async function start(req, res, next) {
  try {
    const updated = await meetingService.startMeeting({
      bookingId: req.params.bookingId,
      currentUser: req.user,
    });
    return sendSuccess(res, updated, 'Meeting started');
  } catch (err) {
    return next(err);
  }
}

async function end(req, res, next) {
  try {
    const updated = await meetingService.endMeeting({
      bookingId: req.params.bookingId,
      currentUser: req.user,
    });
    return sendSuccess(res, updated, 'Meeting ended');
  } catch (err) {
    return next(err);
  }
}

async function extend(req, res, next) {
  try {
    const updated = await meetingService.extendMeeting({
      bookingId: req.params.bookingId,
      additionalMinutes: req.body.additional_minutes,
      reason: req.body.reason,
      currentUser: req.user,
    });
    return sendSuccess(res, updated, `Meeting extended by ${req.body.additional_minutes} minutes`);
  } catch (err) {
    return next(err);
  }
}

async function reduce(req, res, next) {
  try {
    const updated = await meetingService.reduceMeeting({
      bookingId: req.params.bookingId,
      newDurationMinutes: req.body.new_duration_minutes,
      reason: req.body.reason,
      currentUser: req.user,
    });
    return sendSuccess(res, updated, `Meeting duration reduced to ${req.body.new_duration_minutes} minutes`);
  } catch (err) {
    return next(err);
  }
}

async function activity(req, res, next) {
  try {
    const logs = await meetingService.getMeetingActivity(req.params.bookingId, req.user);
    return sendSuccess(res, logs, 'Meeting activity history retrieved');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getProviders,
  start,
  end,
  extend,
  reduce,
  activity,
};
