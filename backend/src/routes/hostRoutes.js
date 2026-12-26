const express = require('express');
const hostController = require('../controllers/hostController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', hostController.listHosts);
router.get('/overview', authenticate, authorize('host', 'admin'), hostController.getHostOverview);
router.get('/customers', authenticate, authorize('host', 'admin'), hostController.listHostCustomers);

module.exports = router;
