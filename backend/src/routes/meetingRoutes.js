const express = require('express');
const meetingController = require('../controllers/meetingController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { extendMeetingSchema, reduceMeetingSchema } = require('../validators/bookingValidator');

const router = express.Router();

router.get('/providers', meetingController.getProviders);

router.use(authenticate);

router.post('/:bookingId/start', authorize('host', 'admin'), meetingController.start);
router.post('/:bookingId/end', authorize('host', 'admin'), meetingController.end);
router.post('/:bookingId/extend', authorize('host', 'admin'), validate(extendMeetingSchema), meetingController.extend);
router.post('/:bookingId/reduce', authorize('host', 'admin'), validate(reduceMeetingSchema), meetingController.reduce);
router.get('/:bookingId/activity', meetingController.activity);

module.exports = router;
