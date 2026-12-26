const express = require('express');
const { checkConnection } = require('../config/database');
const { checkValkey } = require('../config/valkey');
const { sendSuccess } = require('../utils/response');

const authRoutes = require('./authRoutes');
const userRoutes = require('./userRoutes');
const productRoutes = require('./productRoutes');
const hostRoutes = require('./hostRoutes');
const availabilityRoutes = require('./availabilityRoutes');
const bookingRoutes = require('./bookingRoutes');
const meetingRoutes = require('./meetingRoutes');
const notificationRoutes = require('./notificationRoutes');
const adminRoutes = require('./adminRoutes');

const router = express.Router();

router.get('/health', async (req, res) => {
  const dbStatus = await checkConnection();
  const valkeyStatus = await checkValkey();

  return sendSuccess(
    res,
    {
      service: 'BCBUZZ Connect API',
      status: dbStatus.ok ? 'healthy' : 'degraded',
      database: dbStatus,
      valkey: valkeyStatus,
      timestamp: new Date().toISOString(),
    },
    dbStatus.ok ? 'API is running' : 'API running with degraded dependencies',
    dbStatus.ok ? 200 : 503
  );
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/products', productRoutes);
router.use('/hosts', hostRoutes);
router.use('/availability', availabilityRoutes);
router.use('/bookings', bookingRoutes);
router.use('/meetings', meetingRoutes);
router.use('/notifications', notificationRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
