// 

// RoadsideAssistance Schema and Model - UPDATED TO MATCH YOUR MODEL
const RoadsideAssistSchema = new mongoose.Schema({
    userId: { 
        type: String, 
        required: true 
    },
    userName: { 
        type: String, 
        required: true 
    },
    userPhone: { 
        type: String, 
        required: true 
    },
    vehicleType: { 
        type: String, 
        required: true,
        enum: ['car', 'bike']
    },
    issueType: {  // CHANGED FROM 'issue' to 'issueType'
        type: String, 
        required: true,
        enum: ['tyre puncture', 'fuel delivery', 'battery dead', 'towing', 'others']
    },
    location: {
        latitude: { type: Number, required: true },
        longitude: { type: Number, required: true },
        address: { type: String } // ADD THIS
    },
    status: { 
        type: String, 
        enum: ['pending', 'in progress', 'completed', 'canceled'], // FIXED: 'in progress' not 'in-progress'
        default: 'pending' 
    }
}, {
    timestamps: true
});