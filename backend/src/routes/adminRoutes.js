const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createHostSchema,
  assignHostProductsSchema,
  updateUserStatusSchema,
  updateSettingsSchema,
} = require('../validators/adminValidator');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/stats', adminController.getStats);
router.get('/customers', adminController.listCustomers);
router.get('/hosts', adminController.listAllHosts);
router.post('/hosts', validate(createHostSchema), adminController.createHost);
router.put('/hosts/:hostId/products', validate(assignHostProductsSchema), adminController.assignHostProducts);
router.patch('/users/:userId/status', validate(updateUserStatusSchema), adminController.updateUserStatus);
router.get('/bookings', adminController.listAllBookings);
router.get('/settings', adminController.getSettings);
router.put('/settings', validate(updateSettingsSchema), adminController.updateSettings);

module.exports = router;
