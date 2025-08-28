const express = require('express');
const alertController = require('../controllers/alert.controller');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Get all alerts for the current user's company
router.get(
  '/',
  authenticate,
  alertController.getAllAlerts
);

// Get pending alerts for the current user's company (EPI + PGR)
router.get(
  '/pending',
  authenticate,
  alertController.getPendingAlerts
);

// 🆕 Get pending PGR alerts specifically
router.get(
  '/pgr/pending',
  authenticate,
  alertController.getPendingPGRAlerts
);

// 🆕 Get PGR alert statistics
router.get(
  '/pgr/stats',
  authenticate,
  alertController.getPGRAlertStats
);

// Get alert by ID
router.get(
  '/:id',
  authenticate,
  alertController.getAlertById
);

// Update alert status
router.put(
  '/:id/status',
  authenticate,
  alertController.updateAlertStatus
);

// Delete alert
router.delete(
  '/:id',
  authenticate,
  alertController.deleteAlert
);

module.exports = router;