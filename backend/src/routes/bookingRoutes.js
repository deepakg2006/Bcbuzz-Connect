const express = require('express');
const bookingController = require('../controllers/bookingController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createBookingSchema,
  rescheduleBookingSchema,
  cancelBookingSchema,
} = require('../validators/bookingValidator');

const router = express.Router();

router.use(authenticate);

router.get('/', bookingController.listBookings);
router.post('/', validate(createBookingSchema), bookingController.createBooking);
router.get('/:id', bookingController.getBookingById);
router.patch('/:id/reschedule', validate(rescheduleBookingSchema), bookingController.reschedule);
router.patch('/:id/cancel', validate(cancelBookingSchema), bookingController.cancel);

module.exports = router;
