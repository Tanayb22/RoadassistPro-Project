const mongoose = require('mongoose');
const cron = require('node-cron');
const DoorService = require('./models/DoorService');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI;

// Function to send a push notification (this is a placeholder)
const sendPushNotification = (userId, message) => {
    console.log(`Sending alert to User ID ${userId}: ${message}`);
    // In a real application, you would integrate with a service like Firebase Cloud Messaging
    // or a similar service to send a push notification to the user's device.
};

const runPredictiveMaintenance = async () => {
    try {
        await mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true });
        console.log('Predictive maintenance service started...');

        // Find all users with a completed service history
        const bookings = await DoorService.find({ status: 'completed' });

        for (const booking of bookings) {
            const now = new Date();
            let alertMessage = '';
            
            // Check for last oil change
            const lastOilChange = booking.serviceHistory.find(s => s.serviceType === 'maintenance-basic');
            if (lastOilChange) {
                const kmSinceLastOilChange = booking.vehicleMileage - lastOilChange.mileage;
                const monthsSinceLastOilChange = (now - lastOilChange.date) / (1000 * 60 * 60 * 24 * 30.44);
                
                if (kmSinceLastOilChange > 10000 || monthsSinceLastOilChange > 12) {
                    alertMessage += 'Your car is due for an oil change. Timely service prevents engine wear.\n';
                }
            }

            // Check for brake service
            const lastBrakeService = booking.serviceHistory.find(s => s.serviceType === 'maintenance-comprehensive' || (s.partsReplaced && s.partsReplaced.includes('brake pads')));
            const kmSinceLastBrakeCheck = booking.vehicleMileage - (lastBrakeService ? lastBrakeService.mileage : 0);
            if (kmSinceLastBrakeCheck > 20000) {
                 alertMessage += 'Your brakes may be due for a check-up. We recommend a brake inspection for your safety.\n';
            }
            
            // Check for tire rotation
            const lastTireRotation = booking.serviceHistory.find(s => s.partsReplaced && s.partsReplaced.includes('tires'));
            const kmSinceLastTireRotation = booking.vehicleMileage - (lastTireRotation ? lastTireRotation.mileage : 0);
            if (kmSinceLastTireRotation > 10000) {
                alertMessage += 'It\'s time for a tire rotation to ensure even wear and a longer tire life.\n';
            }

            // Check for battery age
            const vehicleAge = now.getFullYear() - booking.vehicleYear;
            const lastBatteryReplace = booking.serviceHistory.find(s => s.partsReplaced && s.partsReplaced.includes('battery'));
            const yearsSinceBatteryChange = lastBatteryReplace ? (now - lastBatteryReplace.date) / (1000 * 60 * 60 * 24 * 365.25) : 0;
            if (vehicleAge > 3 && !lastBatteryReplace || (lastBatteryReplace && yearsSinceBatteryChange > 4)) {
                alertMessage += 'Your car battery may be aging. A quick health check can prevent unexpected breakdowns.\n';
            }
            
            if (alertMessage) {
                sendPushNotification(booking.userId, alertMessage.trim());
            }
        }

        console.log('Predictive maintenance service finished.');
        mongoose.disconnect();
    } catch (error) {
        console.error('Error in predictive maintenance service:', error);
    }
};

// Schedule the service to run every day at 2:00 AM
cron.schedule('0 2 * * *', () => {
    runPredictiveMaintenance();
});

// To run this service, you simply need to start it in a separate process:
// `node alertService.js`