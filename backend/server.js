// server.js

// ==========================================
// MODULE IMPORTS & CONFIGURATION
// ==========================================

// Core Node.js and Express modules
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');

// Configuration file for environment variables
const config = require('./config');

// ==========================================
// MONGOOSE SCHEMAS & MODELS
// ==========================================

// 🔐 USER SCHEMA: For customer authentication and roles
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true });
const User = mongoose.model('User', userSchema);

// 👨‍🔧 EMPLOYEE SCHEMA: For technician/employee authentication
const employeeSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['technician', 'admin'], default: 'technician' }
}, { timestamps: true });
const Employee = mongoose.model('employeedetails', employeeSchema);

// 🚗 DOOR SERVICE SCHEMA: For doorstep vehicle maintenance services
const doorServiceSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    userPhone: { type: String, required: true },
    vehicleType: { type: String, required: true },
    vehicleCompany: { type: String, required: true },
    vehicleModel: { type: String, required: true },
    vehicleYear: { type: Number, required: true },
    vehicleMileage: { type: Number, required: true },
    serviceHistory: [{
        serviceType: { type: String, required: true },
        date: { type: Date, required: true },
        mileage: { type: Number, required: true },
        partsReplaced: [String],
        employeeFeedback: String,
        completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'employeedetails' }
    }],
    serviceType: { type: String, required: true },
    serviceOptions: { type: mongoose.Schema.Types.Mixed, default: {} },
    serviceDate: { type: Date, required: true },
    serviceTime: { type: String, required: true },
    location: {
        latitude: { type: Number, required: true },
        longitude: { type: Number, required: true },
        address: { type: String, required: true }
    },
    status: { type: String, enum: ['pending', 'completed', 'canceled'], default: 'pending' }
}, { timestamps: true });
const DoorService = mongoose.model('doorservice', doorServiceSchema);

// 🆘 ROADSIDE ASSISTANCE SCHEMA: For emergency vehicle assistance
const RoadsideAssistSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    userName: { type: String, required: true },
    userPhone: { type: String, required: true },
    vehicleType: { type: String, required: true },
    vehicleModel: { type: String, required: true },
    issueType: { type: String, required: true }, // Fixed: issueType instead of issue
    location: {
        latitude: { type: Number, required: true },
        longitude: { type: Number, required: true },
        address: { type: String } // Added address field
    },
    status: { type: String, enum: ['pending', 'in-progress', 'completed', 'canceled'], default: 'pending' }
}, { timestamps: true });
const RoadsideAssist = mongoose.model('roadsideassist', RoadsideAssistSchema);

// 🔩 SPARE PARTS SCHEMA: For inventory management
const sparePartSchema = new mongoose.Schema({
    sku: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 0 },
    reorderLevel: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['in-stock', 'out-of-stock'], default: 'in-stock' },
    imageUrl: { type: String }
});
const SparePart = mongoose.model('SparePart', sparePartSchema);

// 📦 ORDER SCHEMA: For e-commerce orders
const orderSchema = new mongoose.Schema({
    orderNumber: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    
    // User Information
    userName: { type: String, required: true },
    userEmail: { type: String, required: true },
    userPhone: { type: String },
    
    // Order Items
    items: [{
        partId: { type: mongoose.Schema.Types.ObjectId, ref: 'SparePart', required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
        imageUrl: { type: String }
    }],
    
    // Pricing
    subtotal: { type: Number, required: true },
    tax: { type: Number, required: true },
    shipping: { type: Number, default: 0 },
    total: { type: Number, required: true },
    
    // Shipping Address
    shippingAddress: {
        fullName: { type: String, required: true },
        phone: { type: String, required: true },
        addressLine1: { type: String, required: true },
        addressLine2: { type: String },
        city: { type: String, required: true },
        state: { type: String, required: true },
        pinCode: { type: String, required: true },
        country: { type: String, default: 'India' }
    },
    
    // Payment Information
    paymentMethod: { 
        type: String, 
        enum: ['credit_card', 'debit_card', 'upi', 'net_banking', 'cod'],
        required: true 
    },
    paymentStatus: { 
        type: String, 
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'paid' 
    },
    
    // Order Status
    orderStatus: { 
        type: String, 
        enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
        default: 'confirmed'
    },
}, { timestamps: true });
const Order = mongoose.model('Order', orderSchema);

// ==========================================
// EXPRESS APP SETUP & MIDDLEWARE
// ==========================================

const app = express();

// Middleware configuration
app.use(cors()); // Enable Cross-Origin Resource Sharing
app.use(bodyParser.urlencoded({ extended: true })); // Parse URL-encoded bodies
app.use(bodyParser.json()); // Parse JSON bodies
app.use(express.static(path.join(__dirname, '../frontend/public'))); // Serve static files
app.use('/uploads/vehicles', express.static(path.join(__dirname, 'uploads/vehicles')));

// Session configuration for authentication
app.use(session({
    secret: config.SESSION_SECRET, // Secret key for session encryption
    resave: false, // Don't save session if unmodified
    saveUninitialized: false, // Don't create session until something stored
    cookie: { 
        secure: false, // Set to true in production with HTTPS
        maxAge: 24 * 60 * 60 * 1000 // Session expires in 24 hours
    }
}));

// ==========================================
// DATABASE CONNECTION
// ==========================================

mongoose.connect(config.MONGODB_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch(err => console.error('❌ MongoDB connection error:', err));

// ==========================================
// STATIC HTML ROUTES
// ==========================================

// Serve main application pages with authentication checks
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'register.html'));
});
// Vehicle Marketplace pages
app.get('/marketplace', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'vehical_marketplace.html'));
});

app.get('/sell-vehicle', (req, res) => {
    if (req.session.userId) {
        res.sendFile(path.join(__dirname, '../frontend/public', 'sell-vehicle.html'));
    } else {
        res.redirect('/login');
    }
});
// 🔐 Protected Routes - Require Authentication

// Customer dashboard - requires user session
app.get('/dashboard', (req, res) => {
    if (req.session.userId) {
        res.sendFile(path.join(__dirname, '../frontend/public', 'dashboard.html'));
    } else {
        res.redirect('/login');
    }
});

// Employee dashboard - requires employee session (FIXED: was checking userId)
app.get('/employee-dashboard', (req, res) => {
    if (req.session.employeeId) { // ✅ FIXED: Check employeeId instead of userId
        res.sendFile(path.join(__dirname, '../frontend/public', 'employee-dashboard.html'));
    } else {
        res.redirect('/employee-login');
    }
});

// Admin dashboard - requires admin role
app.get('/admin-dashboard', (req, res) => {
    if (req.session.userId && req.session.role === 'admin') {
        res.sendFile(path.join(__dirname, '../frontend/public', 'admin-dashboard.html'));
    } else {
        res.redirect('/login');
    }
});

// Public routes (no authentication required)
app.get('/employee-login', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'employee-login.html'));
});

app.get('/admin-register', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'admin-register.html'));
});

app.get('/roadside', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'roadside.html'));
});

app.get('/spareparts', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'spareparts.html'));
});

app.get('/godown', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'godown.html'));
});

app.get('/sparepartspayment.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'sparepartspayment.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public', 'admin-login.html'));
});

// ==========================================
// AUTHENTICATION API ROUTES
// ==========================================

// 👥 USER AUTHENTICATION

// User registration
app.post('/api/register', async (req, res) => {
    try {
        const { username, email, phone, password } = req.body;
        
        // Check if user already exists
        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'User already exists with this email or username' });
        }
        
        // Hash password and create user
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({ username, email, phone, password: hashedPassword });
        await user.save();
        
        res.json({ success: true, message: 'User registered successfully' });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ success: false, message: 'Server error during registration' });
    }
});

// User login
app.post('/api/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        
        if (!user) {
            return res.status(400).json({ success: false, message: 'Invalid email or password' });
        }
        
        // Verify password
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(400).json({ success: false, message: 'Invalid email or password' });
        }
        
        // Create user session
        req.session.userId = user._id;
        req.session.username = user.username;
        req.session.phone = user.phone;
        req.session.role = user.role;
        
        res.json({
            success: true,
            message: 'Login successful',
            user: { username: user.username, email: user.email, role: user.role }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Server error during login' });
    }
});

// User logout
app.post('/api/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Error during logout' });
        }
        res.json({ success: true, message: 'Logout successful' });
    });
});

// Check user authentication status
app.get('/api/auth-status', (req, res) => {
    if (req.session.userId) {
        res.json({
            authenticated: true,
            user: {
                id: req.session.userId,
                username: req.session.username,
                phone: req.session.phone,
                role: req.session.role || 'user'
            }
        });
    } else {
        res.json({ authenticated: false });
    }
});

// 👨‍🔧 EMPLOYEE AUTHENTICATION

// Employee registration
app.post('/api/employee/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;
        
        const existingEmployee = await Employee.findOne({ email });
        if (existingEmployee) {
            return res.status(400).json({ success: false, message: 'Employee with this email already exists' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const employee = new Employee({ username, email, password: hashedPassword });
        await employee.save();
        
        res.json({ success: true, message: 'Employee registered successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error during registration' });
    }
});

// Employee login (FIXED: Added username storage)
app.post('/api/employee/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const employee = await Employee.findOne({ email });
        
        if (!employee || !(await bcrypt.compare(password, employee.password))) {
            return res.status(400).json({ success: false, message: 'Invalid credentials' });
        }
        
        // Create employee session
        req.session.employeeId = employee._id;
        req.session.employeeRole = employee.role;
        req.session.employeeUsername = employee.username; // ✅ FIXED: Store username
        
        res.json({ success: true, message: 'Login successful', employee });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error during login' });
    }
});

// Check employee authentication status (NEW ENDPOINT)
app.get('/api/employee/auth-status', (req, res) => {
    if (req.session.employeeId) {
        res.json({
            authenticated: true,
            employee: {
                id: req.session.employeeId,
                username: req.session.employeeUsername,
                role: req.session.employeeRole
            }
        });
    } else {
        res.json({ authenticated: false });
    }
});

// ==========================================
// SERVICE MANAGEMENT API ROUTES
// ==========================================

// 🚗 DOOR SERVICE ENDPOINTS

// Create new door service booking
app.post('/api/vehicle-services', async (req, res) => {
    try {
        const {
            userId, userName, userPhone, vehicleType, vehicleCompany, vehicleModel, vehicleYear,
            vehicleMileage, serviceType, serviceOptions, serviceDate, serviceTime, location, status
        } = req.body;
        
        const newBooking = new DoorService({
            userId, userName, userPhone, vehicleType, vehicleCompany, vehicleModel, vehicleYear,
            vehicleMileage, serviceHistory: [], serviceType, serviceOptions, serviceDate, serviceTime, location, status
        });
        
        const savedBooking = await newBooking.save();
        res.status(201).json({ message: 'Service booked successfully!', booking: savedBooking });
    } catch (error) {
        console.error('Error saving service booking:', error);
        res.status(500).json({ message: 'Failed to book service', error: error.message });
    }
});

// Complete door service (employee action)
app.put('/api/vehicle-services/:id/complete', async (req, res) => {
    try {
        const bookingId = req.params.id;
        const { mileage, partsReplaced, employeeFeedback } = req.body;
        
        const booking = await DoorService.findById(bookingId);
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }
        
        // Add service history entry
        const newHistoryEntry = {
            serviceType: booking.serviceType,
            date: new Date(),
            mileage: mileage || booking.vehicleMileage,
            partsReplaced: partsReplaced || [],
            employeeFeedback: employeeFeedback,
            completedBy: req.session.employeeId
        };
        
        booking.serviceHistory.push(newHistoryEntry);
        booking.status = 'completed';
        booking.vehicleMileage = mileage || booking.vehicleMileage;
        await booking.save();
        
        res.status(200).json({ success: true, message: 'Service marked as complete and history updated.', booking });
    } catch (error) {
        console.error('Error updating service status:', error);
        res.status(500).json({ success: false, message: 'Failed to update service status', error: error.message });
    }
});

// Update door service status (NEW ENDPOINT)
app.put('/api/vehicle-services/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const service = await DoorService.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        
        if (!service) {
            return res.status(404).json({ success: false, message: 'Service not found' });
        }
        
        res.json({ success: true, service });
    } catch (error) {
        console.error('Status update error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// 🆘 ROADSIDE ASSISTANCE ENDPOINTS

// Create new roadside assistance request
app.post('/api/roadside-assist', async (req, res) => {
    try {
        console.log('📨 Received roadside data:', req.body);
        
        const { userId, userName, userPhone, vehicleType, vehicleModel, issueType, location } = req.body;
        
        // Verify user authorization
        if (!req.session.userId || req.session.userId !== userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized user.' });
        }

        const newRequest = new RoadsideAssist({
            userId,
            userName,
            userPhone,
            vehicleType,
            vehicleModel,
            issueType, // ✅ FIXED: Matches schema
            location: location // ✅ FIXED: Includes address
        });

        console.log('💾 Saving to database:', newRequest);
        await newRequest.save();
        
        res.status(201).json({ 
            success: true, 
            message: 'Roadside assistance request submitted.', 
            request: newRequest 
        });
    } catch (error) {
        console.error('❌ Error submitting roadside assistance request:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to submit roadside assistance request.', 
            error: error.message 
        });
    }
});

// Complete roadside assistance (employee action)
app.put('/api/roadside-assist/:id/complete', async (req, res) => {
    try {
        const requestId = req.params.id;
        
        if (!req.session.employeeId) {
            return res.status(401).json({ success: false, message: 'Unauthorized. Employee login required.' });
        }
        
        const request = await RoadsideAssist.findByIdAndUpdate(
            requestId,
            { status: 'completed' },
            { new: true }
        );
        
        if (!request) {
            return res.status(404).json({ success: false, message: 'Roadside request not found.' });
        }
        
        res.status(200).json({ success: true, message: 'Roadside assistance request marked as complete.', request });
    } catch (error) {
        console.error('Error marking roadside assistance as complete:', error);
        res.status(500).json({ success: false, message: 'Failed to mark request as complete.', error: error.message });
    }
});

// Update roadside assistance status (NEW ENDPOINT)
app.put('/api/roadside-assist/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const request = await RoadsideAssist.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );
        
        if (!request) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }
        
        res.json({ 
            success: true, 
            message: 'Status updated successfully',
            request: request // ✅ FIXED: Use 'request' variable
        });
    } catch (error) {
        console.error('Status update error:', error);
        res.status(500).json({ success: false, message: 'Status update failed' });
    }
});

// Get roadside assistance by ID
app.get('/api/roadside-assist/:id', async (req, res) => {
    try {
        const request = await RoadsideAssist.findById(req.params.id);
        
        if (!request) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }
        
        res.json({ success: true, request });
    } catch (error) {
        console.error('Error fetching roadside request:', error);
        res.status(500).json({ success: false, message: 'Error fetching request' });
    }
});

// Process roadside assistance payment
app.post('/api/roadside-assist/:id/payment', async (req, res) => {
    try {
        const requestId = req.params.id;
        const { paymentMethod, amount, paymentStatus } = req.body;
        
        const updatedRequest = await RoadsideAssist.findByIdAndUpdate(
            requestId,
            { 
                paymentMethod: paymentMethod,
                paymentAmount: amount,
                paymentStatus: paymentStatus,
                status: 'in-progress'
            },
            { new: true }
        );
        
        if (!updatedRequest) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }
        
        res.json({ 
            success: true, 
            message: 'Payment processed successfully',
            request: updatedRequest 
        });
    } catch (error) {
        console.error('Payment processing error:', error);
        res.status(500).json({ success: false, message: 'Payment processing failed' });
    }
});

// ==========================================
// EMPLOYEE DASHBOARD API ROUTES
// ==========================================

// Get all pending requests for employee dashboard
// ==========================================
// EMPLOYEE DASHBOARD API ROUTES (FIXED VERSION)
// ==========================================

// Get all requests for employee dashboard (FIXED ENDPOINT)
// Get ALL requests for employee dashboard (FIXED VERSION)
app.get('/api/employee/dashboard-requests', async (req, res) => {
    console.log('📡 Employee dashboard requests endpoint called');
    
    if (!req.session.employeeId) {
        console.log('❌ Unauthorized access attempt');
        return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    
    try {
        console.log('🔍 Fetching ALL requests from database...');
        
        // Fetch ALL door services (not just pending)
        const doorServiceRequests = await DoorService.find({}).sort({ createdAt: -1 });
        
        console.log(`🚗 Found ${doorServiceRequests.length} door service requests total`);
        
        // Fetch ALL roadside assistance (not just pending)
        const roadsideRequests = await RoadsideAssist.find({}).sort({ createdAt: -1 });
        
        console.log(`🆘 Found ${roadsideRequests.length} roadside requests total`);
        
        res.json({
            success: true,
            doorServiceRequests,
            roadsideRequests
        });
        
    } catch (error) {
        console.error('❌ Error fetching employee dashboard requests:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error fetching requests',
            error: error.message 
        });
    }
});

// ==========================================
// USER DASHBOARD & HISTORY API ROUTES
// ==========================================

// Get user's door service history
app.get('/api/user/door-services/history', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    
    try {
        const serviceHistory = await DoorService.find({
            userId: req.session.userId,
            status: 'completed'
        }).sort({ serviceDate: -1 });
        
        res.json({ success: true, history: serviceHistory });
    } catch (error) {
        console.error('Error fetching user service history:', error);
        res.status(500).json({ success: false, message: 'Server error fetching history' });
    }
});

// Get user's roadside assistance history
app.get('/api/user/roadside-assist/history', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    
    try {
        const roadsideHistory = await RoadsideAssist.find({
            userId: req.session.userId
        }).sort({ createdAt: -1 });
        
        res.json({ success: true, history: roadsideHistory });
    } catch (error) {
        console.error('Error fetching user roadside assistance history:', error);
        res.status(500).json({ success: false, message: 'Server error fetching history' });
    }
});

// Get user's pending services
app.get('/api/user/pending-services', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    
    try {
        const pendingDoorServices = await DoorService.find({
            userId: req.session.userId,
            status: { $in: ['pending', 'in-progress'] }
        }).sort({ serviceDate: 1 });
        
        const pendingRoadsideAssists = await RoadsideAssist.find({
            userId: req.session.userId,
            status: { $in: ['pending', 'in-progress'] }
        }).sort({ createdAt: 1 });
        
        res.json({ 
            success: true, 
            doorServices: pendingDoorServices,
            roadsideAssists: pendingRoadsideAssists
        });
    } catch (error) {
        console.error('Error fetching pending services:', error);
        res.status(500).json({ success: false, message: 'Server error fetching pending services' });
    }
});

// ==========================================
// USER PROFILE API ROUTES
// ==========================================

// Get complete user profile
app.get('/api/user/profile', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
    
    try {
        const user = await User.findById(req.session.userId).select('-password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        
        res.json({
            success: true,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Error fetching user profile:', error);
        res.status(500).json({ success: false, message: 'Server error fetching profile' });
    }
});

// Get user by ID
app.get('/api/user/:userId', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
    
    try {
        const user = await User.findById(req.params.userId).select('-password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        
        res.json({
            success: true,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                phone: user.phone,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Error fetching user by ID:', error);
        res.status(500).json({ success: false, message: 'Server error fetching user' });
    }
});

// ==========================================
// ADMIN API ROUTES
// ==========================================

// Admin registration
app.post('/api/admin/register', async (req, res) => {
    try {
        const { username, email, password, adminKey } = req.body;
        
        if (adminKey !== 'admin123') {
            return res.status(400).json({ success: false, message: 'Invalid admin key' });
        }
        
        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.status(400).json({ success: false, message: 'User already exists with this email or username' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = new User({
            username,
            email,
            password: hashedPassword,
            role: 'admin'
        });
        
        await user.save();
        res.json({ success: true, message: 'Admin registered successfully' });
    } catch (error) {
        console.error('Admin registration error:', error);
        res.status(500).json({ success: false, message: 'Server error during admin registration' });
    }
});

// Admin login
app.post('/api/admin/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email, role: 'admin' });
        
        if (!user) {
            return res.status(400).json({ success: false, message: 'Invalid email or not an admin' });
        }
        
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(400).json({ success: false, message: 'Invalid password' });
        }
        
        req.session.userId = user._id;
        req.session.username = user.username;
        req.session.role = user.role;
        
        res.json({
            success: true,
            message: 'Admin login successful',
            user: { username: user.username, email: user.email, role: user.role }
        });
    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).json({ success: false, message: 'Server error during admin login' });
    }
});

// Get all users (admin only)
app.get('/api/admin/users', async (req, res) => {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied. Admin privileges required.' });
    }
    
    try {
        const users = await User.find({}, { password: 0 });
        res.json({ success: true, users });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ success: false, message: 'Server error while fetching users' });
    }
});

// Add new employee (admin only)
app.post('/api/admin/add-employee', async (req, res) => {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied. Admin privileges required.' });
    }

    try {
        const { username, email, password } = req.body;
        
        const existingEmployee = await Employee.findOne({ email });
        if (existingEmployee) {
            return res.status(400).json({ success: false, message: 'Employee with this email already exists' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const newEmployee = new Employee({ username, email, password: hashedPassword, role: 'technician' });
        await newEmployee.save();
        
        res.status(201).json({ success: true, message: 'Employee added successfully', employee: newEmployee });
    } catch (error) {
        console.error('Error adding new employee:', error);
        res.status(500).json({ success: false, message: 'Server error adding employee', error: error.message });
    }
});

// Admin dashboard analytics
app.get('/api/admin/dashboard-data', async (req, res) => {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied. Admin privileges required.' });
    }

    try {
        const allUsers = await User.find({}, { password: 0 });
        const allEmployees = await Employee.find({}, { password: 0 });
        const allDoorServices = await DoorService.find();
        const allRoadsideAssists = await RoadsideAssist.find();

        // Service pricing configuration
        const doorServicePrices = {
            'car-wash-basic': 299,
            'car-wash-premium': 799,
            'maintenance-basic': 1499,
            'maintenance-comprehensive': 2999
        };
        
        const roadsideAssistPrices = {
            'tyre puncture': 100,
            'fuel delivery': 500,
            'battery dead': 200,
            'towing': 1500,
            'others': 200
        };
        
        const costPercentage = 0.5;

        // Calculate revenues
        let totalDoorServiceRevenue = 0;
        let totalRoadsideAssistRevenue = 0;

        allDoorServices.forEach(service => {
            const price = doorServicePrices[service.serviceType] || 0;
            totalDoorServiceRevenue += price;
        });

        allRoadsideAssists.forEach(service => {
            const price = roadsideAssistPrices[service.issueType] || 0;
            totalRoadsideAssistRevenue += price;
        });

        // Calculate order revenue
        const orderRevenueResult = await Order.aggregate([
            { $group: { _id: null, total: { $sum: '$total' } } }
        ]);
        
        const totalOrderRevenue = orderRevenueResult.length > 0 ? orderRevenueResult[0].total : 0;
        const totalRevenue = totalDoorServiceRevenue + totalRoadsideAssistRevenue + totalOrderRevenue;
        const totalProfit = totalRevenue * (1 - costPercentage);

        // Compile analytics data
        const analytics = {
            totalUsers: allUsers.length,
            totalEmployees: allEmployees.length,
            totalDoorServiceRequests: allDoorServices.length,
            totalRoadsideAssistRequests: allRoadsideAssists.length,
            totalRevenue,
            totalProfit,
            doorServiceRevenue: totalDoorServiceRevenue,
            roadsideAssistRevenue: totalRoadsideAssistRevenue,
            orderRevenue: totalOrderRevenue
        };

        res.status(200).json({
            success: true,
            analytics,
            users: allUsers,
            employees: allEmployees,
            doorServices: allDoorServices,
            roadsideAssists: allRoadsideAssists
        });

    } catch (error) {
        console.error('Error fetching admin dashboard data:', error);
        res.status(500).json({ success: false, message: 'Server error fetching admin data.', error: error.message });
    }
});

// ==========================================
// SPARE PARTS & ORDERS API ROUTES
// ==========================================

// 🔩 SPARE PARTS MANAGEMENT

// Get all spare parts
app.get('/api/parts', async (req, res) => {
    try {
        const parts = await SparePart.find({});
        res.status(200).json({ success: true, parts });
    } catch (error) {
        console.error('Error fetching parts:', error);
        res.status(500).json({ success: false, message: 'Error fetching parts', error: error.message });
    }
});

// Add new spare part
app.post('/api/parts', async (req, res) => {
    try {
        const newPart = new SparePart(req.body);
        await newPart.save();
        res.status(201).json({ success: true, message: 'Part added successfully', part: newPart });
    } catch (error) {
        console.error('Error adding part:', error);
        res.status(500).json({ success: false, message: 'Error adding part', error: error.message });
    }
});

// Update spare part
app.put('/api/parts/:id', async (req, res) => {
    try {
        const { quantity, status, imageUrl } = req.body;
        const part = await SparePart.findByIdAndUpdate(
            req.params.id,
            { quantity, status, imageUrl },
            { new: true, runValidators: true }
        );
        
        if (!part) {
            return res.status(404).json({ success: false, message: 'Part not found' });
        }
        
        res.status(200).json({ success: true, message: 'Inventory updated successfully', part });
    } catch (error) {
        console.error('Error updating part:', error);
        res.status(500).json({ success: false, message: 'Error updating part', error: error.message });
    }
});

// Delete spare part
app.delete('/api/parts/:id', async (req, res) => {
    try {
        const part = await SparePart.findByIdAndDelete(req.params.id);
        if (!part) {
            return res.status(404).json({ success: false, message: 'Part not found' });
        }
        res.status(200).json({ success: true, message: 'Part deleted successfully' });
    } catch (error) {
        console.error('Error deleting part:', error);
        res.status(500).json({ success: false, message: 'Error deleting part', error: error.message });
    }
});

// 📦 ORDER MANAGEMENT

// Create new order
app.post('/api/orders', async (req, res) => {
    try {
        const { 
            userId, userName, userEmail, userPhone,
            items, shippingAddress, paymentMethod, 
            subtotal, shipping, tax, total
        } = req.body;

        console.log('Creating new order for user:', userId);
        
        // Validate required fields
        if (!userId || !userEmail || !userName) {
            return res.status(400).json({ 
                success: false, 
                message: 'Missing required user information: userId, userEmail, or userName' 
            });
        }

        if (!items || items.length === 0) {
            return res.status(400).json({ success: false, message: 'Order must contain at least one item' });
        }

        // Stock validation and order preparation
        const orderNumber = 'ORD-' + Date.now();
        const orderItems = [];

        for (const item of items) {
            const part = await SparePart.findById(item.partId);
            if (!part) {
                return res.status(404).json({ success: false, message: `Part with ID ${item.partId} not found` });
            }
            
            if (part.quantity < item.quantity) {
                return res.status(400).json({ success: false, message: `Insufficient stock for ${part.name}. Available: ${part.quantity}` });
            }
            
            orderItems.push({
                partId: part._id,
                name: part.name,
                price: part.price,
                quantity: item.quantity,
                imageUrl: item.imageUrl
            });
        }

        // Create and save order
        const newOrder = new Order({
            orderNumber,
            userId,
            userName,
            userEmail,
            userPhone: userPhone || shippingAddress.phone,
            items: orderItems,
            subtotal,
            shipping: shipping || 0,
            tax,
            total,
            paymentStatus: 'paid',
            orderStatus: 'confirmed',
            shippingAddress,
            paymentMethod
        });

        // Update inventory
        for (const item of items) {
            await SparePart.findByIdAndUpdate(item.partId, { $inc: { quantity: -item.quantity } });
        }

        await newOrder.save();
        console.log('Order created successfully:', newOrder._id);
        
        res.status(201).json({ success: true, message: 'Order placed successfully', order: newOrder });

    } catch (error) {
        console.error('Error placing order:', error);
        res.status(500).json({ success: false, message: 'Error placing order', error: error.message });
    }
});

// Get all orders
app.get('/api/orders', async (req, res) => {
    try {
        const orders = await Order.find({}).populate('items.partId').sort({ createdAt: -1 });
        res.status(200).json({ success: true, orders });
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ success: false, message: 'Error fetching orders', error: error.message });
    }
});

// Get orders by user ID
app.get('/api/orders/user/:userId', async (req, res) => {
    try {
        console.log('Fetching orders for user:', req.params.userId);
        const orders = await Order.find({ userId: req.params.userId }).sort({ createdAt: -1 });
        console.log('Found orders:', orders.length);
        res.status(200).json({ success: true, orders });
    } catch (error) {
        console.error('Error fetching user orders:', error);
        res.status(500).json({ success: false, message: 'Error fetching user orders', error: error.message });
    }
});

// Update order status
app.put('/api/orders/:id/status', async (req, res) => {
    try {
        const { orderStatus } = req.body;
        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { orderStatus, updatedAt: Date.now() },
            { new: true }
        );
        
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }
        
        res.status(200).json({ success: true, message: 'Order status updated successfully', order });
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ success: false, message: 'Error updating order status', error: error.message });
    }
});

// Get order details by ID
app.get('/api/orders/:orderId', async (req, res) => {
    try {
        const order = await Order.findById(req.params.orderId).populate('items.partId');
        
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }
        
        res.json({ success: true, order });
    } catch (error) {
        console.error('Error fetching order details:', error);
        res.status(500).json({ success: false, message: 'Error fetching order details' });
    }
});

// ==========================================
// REPORTS & ANALYTICS
// ==========================================

// Generate business reports
app.get('/api/reports/analytics', async (req, res) => {
    try {
        const totalOrders = await Order.countDocuments({});
        const totalRevenue = await Order.aggregate([
            { $group: { _id: null, total: { $sum: '$total' } } }
        ]);
        
        const lowStockItems = await SparePart.find({ $expr: { $lt: ['$quantity', '$reorderLevel'] } });
        const totalSales = totalRevenue.length > 0 ? totalRevenue[0].total : 0;
        const totalProfit = totalSales * 0.5;
    
        res.status(200).json({
            success: true,
            totalOrders,
            totalRevenue: totalSales,
            totalProfit,
            lowStockItems
        });
    } catch (error) {
        console.error('Error generating report:', error);
        res.status(500).json({ success: false, message: 'Error generating report', error: error.message });
    }
});



// Add this to server.js for debugging
app.get('/api/debug-session', (req, res) => {
    console.log('🔍 DEBUG SESSION:', {
        userId: req.session.userId,
        employeeId: req.session.employeeId,
        employeeUsername: req.session.employeeUsername,
        employeeRole: req.session.employeeRole,
        sessionId: req.sessionID,
        entireSession: req.session
    });
    
    res.json({
        session: {
            userId: req.session.userId,
            employeeId: req.session.employeeId,
            employeeUsername: req.session.employeeUsername,
            employeeRole: req.session.employeeRole,
            sessionId: req.sessionID
        }
    });
});


// ==========================================
// VEHICLE MARKETPLACE API ROUTES
// ==========================================

// Add this after your other route imports
const VehicleListing = require('./models/VehicleListing');
const upload = require('./middleware/upload');

// Vehicle Marketplace Routes - Add this after your existing routes but before server initialization

// Get all vehicle listings
app.get('/api/vehicle-listings', async (req, res) => {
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
      .populate('sellerId', 'username email phone');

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
app.get('/api/vehicle-listings/:id', async (req, res) => {
  try {
    const vehicle = await VehicleListing.findById(req.params.id)
      .populate('sellerId', 'username email phone');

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

// Create new vehicle listing (protected - requires user session)
// Create new vehicle listing (protected - requires user session)
app.post('/api/vehicle-listings', upload.array('images', 10), async (req, res) => {
  try {
    // Check if user is authenticated
    if (!req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Please login to list a vehicle'
      });
    }

    const images = req.files ? req.files.map(file => ({
  url: `/uploads/vehicles/${file.filename}`,
  filename: file.filename
})) : [];

// ADD THIS - Provide placeholder if no images uploaded
if (images.length === 0) {
  images.push({
    url: 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=400',
    filename: 'placeholder.jpg'
  });
};

    // Calculate condition rating function
    const calculateConditionRating = (kilometers, year) => {
      const currentYear = new Date().getFullYear();
      const vehicleAge = currentYear - year;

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

    const vehicleData = {
      ...req.body,
      sellerId: req.session.userId, // Use session userId
      sellerContact: {
        name: req.body.sellerName || req.session.username,
        phone: req.body.sellerPhone || req.session.phone,
        email: req.body.sellerEmail
      },
      images: images,
      kilometersDriven: parseInt(req.body.kilometersDriven),
      expectedPrice: parseFloat(req.body.expectedPrice),
      manufacturingYear: parseInt(req.body.manufacturingYear),
      // Add condition rating calculation
      conditionRating: calculateConditionRating(
        parseInt(req.body.kilometersDriven),
        parseInt(req.body.manufacturingYear)
      )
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

// Get user's vehicle listings (protected)
app.get('/api/vehicle-listings/user/my-listings', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Please login to view your listings'
      });
    }

    const vehicles = await VehicleListing.find({ sellerId: req.session.userId })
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

// Update vehicle listing (protected)
app.put('/api/vehicle-listings/:id', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Please login to update listing'
      });
    }

    const vehicle = await VehicleListing.findOne({
      _id: req.params.id,
      sellerId: req.session.userId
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

// Delete vehicle listing (protected)
app.delete('/api/vehicle-listings/:id', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Please login to delete listing'
      });
    }

    const vehicle = await VehicleListing.findOneAndDelete({
      _id: req.params.id,
      sellerId: req.session.userId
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



// ==========================================
// ENHANCED ADMIN ANALYTICS & DASHBOARD ROUTES
// ==========================================

// Comprehensive admin dashboard analytics
app.get('/api/admin/comprehensive-analytics', async (req, res) => {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied. Admin privileges required.' });
    }

    try {
        // Get all data in parallel for better performance
        const [
            allUsers,
            allEmployees,
            allDoorServices,
            allRoadsideAssists,
            allOrders,
            allSpareParts,
            vehicleListings
        ] = await Promise.all([
            User.find({}, { password: 0 }),
            Employee.find({}, { password: 0 }),
            DoorService.find(),
            RoadsideAssist.find(),
            Order.find(),
            SparePart.find(),
            // If you have VehicleListing model imported
            // VehicleListing ? VehicleListing.find() : Promise.resolve([])
        ]);

        // Service pricing configuration
        const doorServicePrices = {
            'car-wash-basic': 299,
            'car-wash-premium': 799,
            'maintenance-basic': 1499,
            'maintenance-comprehensive': 2999
        };
        
        const roadsideAssistPrices = {
            'tyre puncture': 100,
            'fuel delivery': 500,
            'battery dead': 200,
            'towing': 1500,
            'others': 200
        };

        // Calculate detailed revenues
        let totalDoorServiceRevenue = 0;
        let totalRoadsideAssistRevenue = 0;
        let serviceRevenueByType = {};
        let roadsideRevenueByType = {};

        // Door service revenue breakdown
        allDoorServices.forEach(service => {
            const price = doorServicePrices[service.serviceType] || 0;
            totalDoorServiceRevenue += price;
            
            if (!serviceRevenueByType[service.serviceType]) {
                serviceRevenueByType[service.serviceType] = 0;
            }
            serviceRevenueByType[service.serviceType] += price;
        });

        // Roadside assistance revenue breakdown
        allRoadsideAssists.forEach(service => {
            const price = roadsideAssistPrices[service.issueType] || 0;
            totalRoadsideAssistRevenue += price;
            
            if (!roadsideRevenueByType[service.issueType]) {
                roadsideRevenueByType[service.issueType] = 0;
            }
            roadsideRevenueByType[service.issueType] += price;
        });

        // Order revenue and analytics
        const orderRevenueResult = await Order.aggregate([
            { $group: { _id: null, total: { $sum: '$total' } } }
        ]);
        
        const totalOrderRevenue = orderRevenueResult.length > 0 ? orderRevenueResult[0].total : 0;
        const totalRevenue = totalDoorServiceRevenue + totalRoadsideAssistRevenue + totalOrderRevenue;
        
        // Cost calculations (50% cost assumption)
        const costPercentage = 0.5;
        const totalCost = totalRevenue * costPercentage;
        const totalProfit = totalRevenue - totalCost;

        // Status analytics
        const doorServiceStatus = allDoorServices.reduce((acc, service) => {
            acc[service.status] = (acc[service.status] || 0) + 1;
            return acc;
        }, {});

        const roadsideStatus = allRoadsideAssists.reduce((acc, request) => {
            acc[request.status] = (acc[request.status] || 0) + 1;
            return acc;
        }, {});

        const orderStatus = allOrders.reduce((acc, order) => {
            acc[order.orderStatus] = (acc[order.orderStatus] || 0) + 1;
            return acc;
        }, {});

        // Monthly analytics
        const currentDate = new Date();
        const currentMonth = currentDate.getMonth();
        const currentYear = currentDate.getFullYear();

        const monthlyOrders = allOrders.filter(order => {
            const orderDate = new Date(order.createdAt);
            return orderDate.getMonth() === currentMonth && orderDate.getFullYear() === currentYear;
        });

        const monthlyRevenue = monthlyOrders.reduce((sum, order) => sum + order.total, 0);

        // User growth analytics
        const userGrowth = allUsers.reduce((acc, user) => {
            const month = new Date(user.createdAt).toLocaleString('default', { month: 'short', year: 'numeric' });
            acc[month] = (acc[month] || 0) + 1;
            return acc;
        }, {});

        // Low stock alerts
        const lowStockItems = allSpareParts.filter(part => part.quantity <= part.reorderLevel);

        // Compile comprehensive analytics data
        const analytics = {
            // Basic counts
            totalUsers: allUsers.length,
            totalEmployees: allEmployees.length,
            totalDoorServiceRequests: allDoorServices.length,
            totalRoadsideAssistRequests: allRoadsideAssists.length,
            totalOrders: allOrders.length,
            totalSpareParts: allSpareParts.length,
            
            // Financial analytics
            totalRevenue,
            totalProfit,
            totalCost,
            monthlyRevenue,
            doorServiceRevenue: totalDoorServiceRevenue,
            roadsideAssistRevenue: totalRoadsideAssistRevenue,
            orderRevenue: totalOrderRevenue,
            
            // Revenue breakdowns
            serviceRevenueByType,
            roadsideRevenueByType,
            
            // Status analytics
            doorServiceStatus,
            roadsideStatus,
            orderStatus,
            
            // Business insights
            monthlyOrders: monthlyOrders.length,
            userGrowth,
            lowStockItems: lowStockItems.length,
            inventoryValue: allSpareParts.reduce((sum, part) => sum + (part.price * part.quantity), 0),
            
            // Performance metrics
            averageOrderValue: allOrders.length > 0 ? totalOrderRevenue / allOrders.length : 0,
            completionRate: allDoorServices.length > 0 
                ? ((doorServiceStatus.completed || 0) / allDoorServices.length * 100).toFixed(2)
                : 0
        };

        res.status(200).json({
            success: true,
            analytics,
            detailedData: {
                users: allUsers,
                employees: allEmployees,
                doorServices: allDoorServices,
                roadsideAssists: allRoadsideAssists,
                orders: allOrders,
                spareParts: allSpareParts,
                lowStockItems
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('Error fetching comprehensive admin analytics:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Server error fetching comprehensive analytics.', 
            error: error.message 
        });
    }
});

// Advanced user analytics
app.get('/api/admin/user-analytics', async (req, res) => {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    try {
        const users = await User.find({}, { password: 0 });
        const orders = await Order.find();
        const doorServices = await DoorService.find();
        const roadsideAssists = await RoadsideAssist.find();

        const userAnalytics = users.map(user => {
            const userOrders = orders.filter(order => order.userId === user._id.toString());
            const userServices = doorServices.filter(service => service.userId === user._id.toString());
            const userRoadside = roadsideAssists.filter(roadside => roadside.userId === user._id.toString());

            const totalSpent = userOrders.reduce((sum, order) => sum + order.total, 0);
            const serviceSpent = userServices.length * 500; // Average service cost
            const roadsideSpent = userRoadside.length * 300; // Average roadside cost

            return {
                userId: user._id,
                username: user.username,
                email: user.email,
                phone: user.phone,
                registrationDate: user.createdAt,
                totalOrders: userOrders.length,
                totalServices: userServices.length,
                totalRoadside: userRoadside.length,
                totalSpent: totalSpent + serviceSpent + roadsideSpent,
                lastActivity: Math.max(
                    ...[
                        userOrders.length > 0 ? new Date(userOrders[0].createdAt).getTime() : 0,
                        userServices.length > 0 ? new Date(userServices[0].createdAt).getTime() : 0,
                        userRoadside.length > 0 ? new Date(userRoadside[0].createdAt).getTime() : 0,
                        new Date(user.createdAt).getTime()
                    ]
                ),
                customerValue: totalSpent + serviceSpent + roadsideSpent
            };
        });

        // Sort by customer value (highest first)
        userAnalytics.sort((a, b) => b.customerValue - a.customerValue);

        res.json({
            success: true,
            userAnalytics,
            summary: {
                totalCustomers: users.length,
                activeCustomers: userAnalytics.filter(user => user.totalOrders > 0 || user.totalServices > 0 || user.totalRoadside > 0).length,
                averageCustomerValue: userAnalytics.reduce((sum, user) => sum + user.customerValue, 0) / users.length,
                topCustomers: userAnalytics.slice(0, 10)
            }
        });

    } catch (error) {
        console.error('User analytics error:', error);
        res.status(500).json({ success: false, message: 'Error fetching user analytics' });
    }
});

// Service performance analytics
app.get('/api/admin/service-analytics', async (req, res) => {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    try {
        const doorServices = await DoorService.find();
        const roadsideAssists = await RoadsideAssist.find();
        const employees = await Employee.find({}, { password: 0 });

        // Service type distribution
        const serviceTypeDistribution = doorServices.reduce((acc, service) => {
            acc[service.serviceType] = (acc[service.serviceType] || 0) + 1;
            return acc;
        }, {});

        // Issue type distribution
        const issueTypeDistribution = roadsideAssists.reduce((acc, request) => {
            acc[request.issueType] = (acc[request.issueType] || 0) + 1;
            return acc;
        }, {});

        // Monthly trends
        const monthlyServiceTrends = doorServices.reduce((acc, service) => {
            const month = new Date(service.createdAt).toLocaleString('default', { month: 'short', year: 'numeric' });
            acc[month] = (acc[month] || 0) + 1;
            return acc;
        }, {});

        // Employee performance (if service history has employee data)
        const employeePerformance = employees.map(employee => {
            const completedServices = doorServices.filter(service => 
                service.serviceHistory.some(history => 
                    history.completedBy && history.completedBy.toString() === employee._id.toString()
                )
            );

            return {
                employeeId: employee._id,
                username: employee.username,
                email: employee.email,
                completedServices: completedServices.length,
                avgServiceTime: 'N/A', // You can calculate this if you have start/end times
                performanceRating: completedServices.length > 5 ? 'Good' : 'New'
            };
        });

        res.json({
            success: true,
            serviceAnalytics: {
                serviceTypeDistribution,
                issueTypeDistribution,
                monthlyServiceTrends,
                totalServices: doorServices.length + roadsideAssists.length,
                completionRate: {
                    doorServices: ((doorServices.filter(s => s.status === 'completed').length / doorServices.length) * 100).toFixed(2),
                    roadside: ((roadsideAssists.filter(r => r.status === 'completed').length / roadsideAssists.length) * 100).toFixed(2)
                },
                employeePerformance
            }
        });

    } catch (error) {
        console.error('Service analytics error:', error);
        res.status(500).json({ success: false, message: 'Error fetching service analytics' });
    }
});

// Financial reports
app.get('/api/admin/financial-reports', async (req, res) => {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    try {
        const orders = await Order.find();
        const doorServices = await DoorService.find();
        const roadsideAssists = await RoadsideAssist.find();

        // Revenue by month for the last 6 months
        const monthlyRevenue = {};
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        [...orders, ...doorServices.map(s => ({ ...s, total: 500 })), ...roadsideAssists.map(r => ({ ...r, total: 300 }))]
            .filter(item => new Date(item.createdAt) >= sixMonthsAgo)
            .forEach(item => {
                const month = new Date(item.createdAt).toLocaleString('default', { month: 'short', year: 'numeric' });
                monthlyRevenue[month] = (monthlyRevenue[month] || 0) + (item.total || 0);
            });

        // Revenue by service type
        const revenueByServiceType = {
            'Spare Parts': orders.reduce((sum, order) => sum + order.total, 0),
            'Door Services': doorServices.length * 500, // Average service price
            'Roadside Assistance': roadsideAssists.length * 300 // Average roadside price
        };

        res.json({
            success: true,
            financialReports: {
                monthlyRevenue,
                revenueByServiceType,
                totalRevenue: Object.values(revenueByServiceType).reduce((a, b) => a + b, 0),
                profitMargin: '65%', // You can calculate this based on your costs
                growthRate: '15%' // You can calculate this by comparing with previous period
            }
        });

    } catch (error) {
        console.error('Financial reports error:', error);
        res.status(500).json({ success: false, message: 'Error fetching financial reports' });
    }
});

// Inventory analytics
app.get('/api/admin/inventory-analytics', async (req, res) => {
    if (!req.session.userId || req.session.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    try {
        const spareParts = await SparePart.find();
        const orders = await Order.find();

        const inventoryValue = spareParts.reduce((sum, part) => sum + (part.price * part.quantity), 0);
        const lowStockItems = spareParts.filter(part => part.quantity <= part.reorderLevel);
        
        // Most sold items
        const itemSales = {};
        orders.forEach(order => {
            order.items.forEach(item => {
                itemSales[item.name] = (itemSales[item.name] || 0) + item.quantity;
            });
        });

        const topSellingItems = Object.entries(itemSales)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 10)
            .map(([name, quantity]) => ({ name, quantity }));

        res.json({
            success: true,
            inventoryAnalytics: {
                totalItems: spareParts.length,
                inventoryValue,
                lowStockItems: lowStockItems.length,
                outOfStockItems: spareParts.filter(part => part.quantity === 0).length,
                topSellingItems,
                inventoryHealth: ((spareParts.length - lowStockItems.length) / spareParts.length * 100).toFixed(2) + '%'
            }
        });

    } catch (error) {
        console.error('Inventory analytics error:', error);
        res.status(500).json({ success: false, message: 'Error fetching inventory analytics' });
    }
});
app.get('/ai-chatbot', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/public/ai-chatbot.html'));
});
// Add after your existing routes
const aiChatbotRoutes = require('./routes/aiChatbot');
app.use('/api/ai', aiChatbotRoutes);

console.log('🚗 AI Vehicle Assistant routes mounted at /api/ai');
// ==========================================
// SERVER INITIALIZATION
// ==========================================

const PORT = config.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Database: ${config.MONGODB_URI}`);
    console.log(`🔐 Session Secret: ${config.SESSION_SECRET ? 'Configured' : 'Missing'}`);
});