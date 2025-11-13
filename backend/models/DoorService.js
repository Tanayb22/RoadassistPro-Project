const mongoose = require('mongoose');

const DoorServiceSchema = new mongoose.Schema({
    // Existing fields from your booking form
    userId: { type: String, required: true },
    vehicleModel: { type: String, required: true },
    vehicleYear: { type: Number, required: true },
    
    // New fields for predictive maintenance
    vehicleMileage: {
        type: Number,
        required: true // Add this to your form
    },
    serviceHistory: [{ // Stores a history of past services
        serviceType: String,
        date: Date,
        mileage: Number,
        partsReplaced: [String] // e.g., ['oil filter', 'brake pads']
    }],
    lastBrakeCheck: Date,
    lastTireRotation: Date,
    lastBatteryCheck: Date,

    // Other existing fields
    serviceType: { type: String, required: true },
    serviceDate: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'completed'], default: 'pending' },
    
    timestamp: { type: Date, default: Date.now }
});

const DoorService = mongoose.model('doorservice', DoorServiceSchema);

module.exports = DoorService;