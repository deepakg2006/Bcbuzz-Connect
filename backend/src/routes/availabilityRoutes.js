const express = require('express');
const availabilityController = require('../controllers/availabilityController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { updateAvailabilitySchema, createExceptionSchema } = require('../validators/availabilityValidator');

const router = express.Router();

router.get('/slots', availabilityController.getSlots);
router.get('/me', authenticate, authorize('host', 'admin'), availabilityController.getMyAvailability);
router.put('/me', authenticate, authorize('host', 'admin'), validate(updateAvailabilitySchema), availabilityController.updateMyAvailability);
router.post('/exceptions', authenticate, authorize('host', 'admin'), validate(createExceptionSchema), availabilityController.createException);
router.delete('/exceptions/:id', authenticate, authorize('host', 'admin'), availabilityController.deleteException);
router.get('/:hostId', availabilityController.getHostAvailabilityById);

module.exports = router;
