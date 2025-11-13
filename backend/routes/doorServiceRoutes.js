// backend/routes/doorServiceRoutes.js
const express = require('express');
const router = express.Router();
const doorServiceController = require('../controllers/doorServiceController');

// Route to handle POST requests for creating a new door service booking
router.post('/', doorServiceController.createDoorServiceRequest);

module.exports = router;