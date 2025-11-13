const mongoose = require('mongoose');

const vehicleListingSchema = new mongoose.Schema({
    // Basic Vehicle Information
    make: { type: String, required: true },
    model: { type: String, required: true },
    manufacturingYear: { type: Number, required: true },
    registrationNumber: { type: String, required: true, unique: true },
    kilometersDriven: { type: Number, required: true },
    fuelType: { 
        type: String, 
        required: true,
        enum: ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'CNG']
    },
    transmissionType: {
        type: String,
        required: true,
        enum: ['Manual', 'Automatic', 'Semi-Automatic']
    },
    ownership: { type: String, required: true }, // 1st owner, 2nd owner, etc.
    
    // Vehicle Condition
    conditionDescription: { type: String, required: true },
    conditionRating: {
        stars: { type: Number, min: 1, max: 5, default: 3 },
        label: { type: String, default: 'Good' }
    },
    
    // Pricing & Location
    expectedPrice: { type: Number, required: true },
    city: { type: String, required: true },
    
    // Seller Information
    sellerId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User',
        required: true 
    },
    sellerContact: {
        name: { type: String, required: true },
        phone: { type: String, required: true },
        email: { type: String, required: true }
    },
    
    // Images
    images: [{
        url: { type: String, required: true },
        filename: { type: String }
    }],
    
    // Listing Status
    isActive: { type: Boolean, default: true },
    status: { 
        type: String, 
        enum: ['active', 'sold', 'expired', 'pending'],
        default: 'active'
    },
    
    // Analytics
    views: { type: Number, default: 0 },
    inquiries: { type: Number, default: 0 },
    
    // Timestamps
    dateListed: { type: Date, default: Date.now },
    lastUpdated: { type: Date, default: Date.now }
}, {
    timestamps: true
});

// Add indexes for better performance
vehicleListingSchema.index({ make: 1, model: 1 });
vehicleListingSchema.index({ expectedPrice: 1 });
vehicleListingSchema.index({ city: 1 });
vehicleListingSchema.index({ isActive: 1, status: 1 });

// Pre-save middleware to update lastUpdated
vehicleListingSchema.pre('save', function(next) {
    this.lastUpdated = Date.now();
    next();
});

// Method to calculate condition rating based on kilometers and year
vehicleListingSchema.methods.calculateConditionRating = function() {
    const currentYear = new Date().getFullYear();
    const vehicleAge = currentYear - this.manufacturingYear;
    const kilometers = this.kilometersDriven;

    if (kilometers <= 20000 && vehicleAge < 3) {
        return { stars: 5, label: 'Excellent' };
    } else if (kilometers <= 50000 && vehicleAge < 5) {
        return { stars: 4, label: 'Good' };
    } else if (kilometers <= 80000) {
        return { stars: 3, label: 'Average' };
    } else if (kilometers <= 120000) {
        return { stars: 2, label: 'Fair' };
    } else {
        return { stars: 1, label: 'Poor' };
    }
};

module.exports = mongoose.model('VehicleListing', vehicleListingSchema);