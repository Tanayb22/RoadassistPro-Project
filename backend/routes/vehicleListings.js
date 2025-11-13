// routes/vehicleListings.js
const express = require('express');
const router = express.Router();
const VehicleListing = require('../models/VehicleListing');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');

// Create new vehicle listing
router.post('/', auth, upload.array('images', 10), async (req, res) => {
  try {
    const images = req.files.map(file => ({
      url: file.path,
      filename: file.filename
    }));

    const vehicleData = {
      ...req.body,
      sellerId: req.user.id,
      sellerContact: {
        name: req.body.sellerName,
        phone: req.body.sellerPhone,
        email: req.body.sellerEmail
      },
      images: images,
      kilometersDriven: parseInt(req.body.kilometersDriven),
      expectedPrice: parseFloat(req.body.expectedPrice),
      manufacturingYear: parseInt(req.body.manufacturingYear)
    };

    const vehicleListing = new VehicleListing(vehicleData);
    await vehicleListing.save();

    res.status(201).json({
      success: true,
      data: vehicleListing,
      message: 'Vehicle listed successfully!'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Get all active vehicle listings with filters
router.get('/', async (req, res) => {
  try {
    const {
      make, model, minPrice, maxPrice, fuelType, transmissionType, city, sortBy, page = 1, limit = 12
    } = req.query;

    const filter = { isActive: true };
    
    if (make) filter.make = new RegExp(make, 'i');
    if (model) filter.model = new RegExp(model, 'i');
    if (fuelType) filter.fuelType = fuelType;
    if (transmissionType) filter.transmissionType = transmissionType;
    if (city) filter.city = new RegExp(city, 'i');
    if (minPrice || maxPrice) {
      filter.expectedPrice = {};
      if (minPrice) filter.expectedPrice.$gte = parseFloat(minPrice);
      if (maxPrice) filter.expectedPrice.$lte = parseFloat(maxPrice);
    }

    const sortOptions = {};
    switch(sortBy) {
      case 'price-low': sortOptions.expectedPrice = 1; break;
      case 'price-high': sortOptions.expectedPrice = -1; break;
      case 'newest': sortOptions.dateListed = -1; break;
      case 'oldest': sortOptions.dateListed = 1; break;
      case 'rating': sortOptions['conditionRating.stars'] = -1; break;
      default: sortOptions.dateListed = -1;
    }

    const vehicles = await VehicleListing.find(filter)
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('sellerId', 'name email');

    const total = await VehicleListing.countDocuments(filter);

    res.json({
      success: true,
      data: vehicles,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get single vehicle listing
router.get('/:id', async (req, res) => {
  try {
    const vehicle = await VehicleListing.findById(req.params.id)
      .populate('sellerId', 'name email joinDate');

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle listing not found'
      });
    }

    // Increment views
    vehicle.views += 1;
    await vehicle.save();

    res.json({
      success: true,
      data: vehicle
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Get user's listings
router.get('/user/my-listings', auth, async (req, res) => {
  try {
    const vehicles = await VehicleListing.find({ sellerId: req.user.id })
      .sort({ dateListed: -1 });

    res.json({
      success: true,
      data: vehicles
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// Update vehicle listing
router.put('/:id', auth, async (req, res) => {
  try {
    const vehicle = await VehicleListing.findOne({
      _id: req.params.id,
      sellerId: req.user.id
    });

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle listing not found'
      });
    }

    Object.assign(vehicle, req.body);
    await vehicle.save();

    res.json({
      success: true,
      data: vehicle,
      message: 'Listing updated successfully!'
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// Delete vehicle listing
router.delete('/:id', auth, async (req, res) => {
  try {
    const vehicle = await VehicleListing.findOneAndDelete({
      _id: req.params.id,
      sellerId: req.user.id
    });

    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: 'Vehicle listing not found'
      });
    }

    res.json({
      success: true,
      message: 'Listing deleted successfully!'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;