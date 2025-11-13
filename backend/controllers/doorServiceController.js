// backend/controllers/doorServiceController.js

const DoorService = require('../models/DoorService');

// @desc    Create a new door service booking
// @route   POST /api/door-services
// @access  Authenticated User
exports.createDoorServiceRequest = async (req, res) => {
    try {
        // Retrieve user data securely from the session
        const userId = req.session.userId;
        const userName = req.session.username;
        const userPhone = req.session.phone;

        // Ensure user is authenticated
        if (!userId || !userName || !userPhone) {
            return res.status(401).json({ success: false, message: 'User not authenticated or session data is missing.' });
        }

        // Destructure data from the request body, including the new 'vehicleMileage' field
        const {
            vehicleType,
            vehicleCompany,
            vehicleModel,
            vehicleYear,
            vehicleMileage, // ADDED: Required for predictive maintenance
            serviceType,
            serviceOptions,
            serviceDate,
            serviceTime,
            location
        } = req.body;

        // Create the new service request document with the new fields
        const newDoorService = new DoorService({
            userId,
            userName,
            userPhone,
            vehicleType,
            vehicleCompany,
            vehicleModel,
            vehicleYear,
            vehicleMileage, // Store the initial mileage
            serviceHistory: [], // Initialize the history array as empty
            serviceType,
            serviceOptions,
            serviceDate,
            serviceTime,
            location,
            status: 'pending' // Default status
        });

        // Save the document to the database
        await newDoorService.save();

        res.status(201).json({
            success: true,
            message: 'Door service booking submitted successfully!',
            booking: newDoorService
        });

    } catch (error) {
        console.error('Error submitting door service request:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit booking',
            error: error.message
        });
    }
};

// @desc    Mark a door service as completed and update the vehicle's history
// @route   PUT /api/employee/door-services/:id/complete
// @access  Employee (Technician/Admin)
exports.completeDoorServiceRequest = async (req, res) => {
    try {
        // Ensure an employee is logged in and authorized
        if (!req.session.employeeId) {
            return res.status(401).json({ success: false, message: 'Unauthorized. Employee login required.' });
        }

        const bookingId = req.params.id;
        const { mileage, partsReplaced, employeeFeedback } = req.body;

        // Find the specific service booking by its ID
        const booking = await DoorService.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ success: false, message: 'Booking not found.' });
        }

        // Create a new entry for the completed service with feedback
        const newHistoryEntry = {
            serviceType: booking.serviceType,
            date: new Date(),
            mileage: mileage || booking.vehicleMileage,
            partsReplaced: partsReplaced || [],
            employeeFeedback: employeeFeedback, // ADDED: Store employee feedback
            completedBy: req.session.employeeId // ADDED: Log which employee completed the service
        };

        // Push the new history entry into the service history array
        booking.serviceHistory.push(newHistoryEntry);
        
        // Update the booking status to 'completed'
        booking.status = 'completed';

        // Update the vehicle's overall mileage with the latest value
        booking.vehicleMileage = mileage || booking.vehicleMileage;

        // Save the changes to the database
        await booking.save();

        res.status(200).json({
            success: true,
            message: 'Service marked as complete and history updated.',
            booking: booking
        });

    } catch (error) {
        console.error('Error updating door service status:', error);
        res.status(500).json({ success: false, message: 'Failed to update service status', error: error.message });
    }
};

// @desc    Get all pending and completed door service requests for the employee dashboard
// @route   GET /api/employee/door-services
// @access  Employee (Technician/Admin)
exports.getEmployeeDoorServiceRequests = async (req, res) => {
    try {
        if (!req.session.employeeId) {
            return res.status(401).json({ success: false, message: 'Unauthorized. Employee login required.' });
        }

        // Fetch all door service requests, pending first, then completed
        const requests = await DoorService.find().sort({ status: 1, createdAt: -1 });

        res.status(200).json({ success: true, requests });
    } catch (error) {
        console.error('Error fetching door service requests for employee:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching requests.' });
    }
};

// @desc    Get a specific user's complete service history
// @route   GET /api/user/door-services/history
// @access  Authenticated User
exports.getUserServiceHistory = async (req, res) => {
    try {
        if (!req.session.userId) {
            return res.status(401).json({ success: false, message: 'User not authenticated.' });
        }

        // Find all completed services for the logged-in user, sorted by most recent
        const history = await DoorService.find({
            userId: req.session.userId,
            status: 'completed'
        }).sort({ createdAt: -1 });

        // The 'history' array contains all past bookings, each with its own 'serviceHistory' array
        res.status(200).json({ success: true, history });

    } catch (error) {
        console.error('Error fetching user service history:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch user service history', error: error.message });
    }
};