// backend/routes/roadsideAssistRoutes.js
const express = require('express');
const { createServiceRequest, getAllRequests, updateRequestStatus } = require('../controllers/roadsideAssistController');
const router = express.Router();

router.post('/', createServiceRequest);
router.get('/', (req, res, next) => {
    // Simple admin check using session
    if (!req.session || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied. Admin only.' });
    }
    next();
}, getAllRequests);

router.put('/:id/status', (req, res, next) => {
    if (!req.session || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied. Admin only.' });
    }
    next();
}, updateRequestStatus);

module.exports = router;