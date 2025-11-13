// backend/controllers/roadsideAssistController.js
const RoadsideAssist = require('../models/RoadsideAssist');

exports.createServiceRequest = async (req, res) => {
    try {
        // Correctly retrieve user data from the session
        const userId = req.session.userId;
        const userName = req.session.username;
        const userPhone = req.session.phone;
        
        // Get remaining data from the request body
        const { vehicleType, issueType, location } = req.body;

        // Check if the user is authenticated and session data exists
        if (!userId || !userName || !userPhone) {
            return res.status(401).json({ message: 'User not authenticated or session data is missing.' });
        }

        // Create the new request with the correct data
        const newRequest = await RoadsideAssist.create({
            userId,
            userName,
            userPhone, // Now this variable has a value from the session
            vehicleType,
            issueType,
            location
        });

        res.status(201).json({
            message: 'Roadside assistance request submitted successfully',
            request: newRequest
        });

    } catch (error) {
        console.error('Error submitting roadside assistance request:', error);
        res.status(500).json({ message: 'Failed to submit request', error: error.message });
    }
};

// ... (other functions remain the same)

exports.getAllRequests = async (req, res) => {
    try {
        const requests = await RoadsideAssist.find({}).sort({ createdAt: -1 });
        res.json({ success: true, requests });
    } catch (error) {
        console.error('Error fetching roadside assistance requests:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch requests' });
    }
};

exports.updateRequestStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        const allowed = ['pending', 'in progress', 'completed', 'canceled'];
        if (!allowed.includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid status' });
        }
        const updated = await RoadsideAssist.findByIdAndUpdate(id, { status }, { new: true });
        if (!updated) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }
        res.json({ success: true, request: updated });
    } catch (error) {
        console.error('Error updating request status:', error);
        res.status(500).json({ success: false, message: 'Failed to update status' });
    }
};