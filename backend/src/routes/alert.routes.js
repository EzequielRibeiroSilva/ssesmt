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

// 🆕 Get pending ASO alerts specifically
router.get(
  '/aso/pending',
  authenticate,
  alertController.getPendingASOAlerts
);

// 🆕 Get ASO alert statistics
router.get(
  '/aso/stats',
  authenticate,
  alertController.getASOAlertStats
);

// 🆕 Get ASO schedule by period (similar to EPI planning)
router.get(
  '/aso/schedule',
  authenticate,
  alertController.getASOScheduleByPeriod
);

// 🆕 Get pending PCMSO alerts specifically
router.get(
  '/pcmso/pending',
  authenticate,
  alertController.getPendingPCMSOAlerts
);

// 🆕 Get PCMSO alert statistics
router.get(
  '/pcmso/stats',
  authenticate,
  alertController.getPCMSOAlertStats
);

// 🆕 Get PCMSO schedule by period (similar to EPI planning)
router.get(
  '/pcmso/schedule',
  authenticate,
  alertController.getPCMSOScheduleByPeriod
);

// 🆕 Get pending Training alerts specifically
router.get(
  '/training/pending',
  authenticate,
  alertController.getPendingTrainingAlerts
);

// 🆕 Get Training alert statistics
router.get(
  '/training/stats',
  authenticate,
  alertController.getTrainingAlertStats
);

// 🆕 Generate ASO schedule PDF report
router.get(
  '/aso/generate-pdf',
  authenticate,
  alertController.generateASOSchedulePDF
);

// 🆕 Generate PGR schedule PDF report
router.get(
  '/pgr/generate-pdf',
  authenticate,
  alertController.generatePGRSchedulePDF
);

// 🆕 Generate PCMSO schedule PDF report
router.get(
  '/pcmso/generate-pdf',
  authenticate,
  alertController.generatePCMSOSchedulePDF
);

// 🆕 Get Training schedule by period (similar to EPI planning)
router.get(
  '/training/schedule',
  authenticate,
  alertController.getTrainingScheduleByPeriod
);

// 🆕 Generate Training schedule PDF report
router.get(
  '/training/generate-pdf',
  authenticate,
  alertController.generateTrainingSchedulePDF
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