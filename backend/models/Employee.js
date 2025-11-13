// models/Employee.js
const mongoose = require('mongoose');

const EmployeeSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['technician', 'admin'], default: 'technician' }
}, {
    timestamps: true
});

const Employee = mongoose.model('employeedetails', EmployeeSchema);
module.exports = Employee;