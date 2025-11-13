RoadAssist Pro: Automotive Service and E-commerce Platform
🌟 Project Overview
RoadAssist Pro is a modern, full-stack automotive management platform that integrates physical services (doorstep maintenance, roadside assistance) with digital commerce (spare parts, vehicle marketplace) and advanced business tools (Admin Analytics, AI Diagnostics).

It is built on the MERN stack (MongoDB, Express, Node.js) with a heavily customized, feature-rich HTML/CSS/JavaScript frontend.

Key Features:
Doorstep Maintenance: Detailed booking flow for scheduled services with geolocation and dynamic billing.

Roadside Assistance: Emergency request handling with location tracking and status updates.

E-commerce & Inventory: Management of spare parts inventory (SparePart) and customer order processing (Order).

Admin Analytics: Comprehensive dashboard providing real-time metrics, financial reports, user management, and service performance.

AI Vehicle Assistant: Dedicated chatbot interface for instant vehicle diagnostics and troubleshooting (/api/ai/chat).

User Management: Separate authentication and dashboards for Users, Employees (Technicians), and Administrators.

🚀 Getting Started
Follow these steps to set up and run the project locally.

📝 Prerequisites
Node.js (LTS version recommended)

npm or Yarn

MongoDB (Local instance or cloud service like MongoDB Atlas)

Git

💻 Installation and Setup
Clone the Repository:

Bash

git clone [YOUR-REPOSITORY-URL]
cd [YOUR-PROJECT-FOLDER]
Install Dependencies: Assuming your package.json is configured correctly:

Bash

npm install
Critical: Configuration File (config.js) Create a file named config.js in your root directory to store vital connection and secret keys.

⚠️ In config.js:

JavaScript

// REPLACE THE FOLLOWING PLACEHOLDERS WITH YOUR ACTUAL, SECURE VALUES
module.exports = {
  PORT: 3000,
  // MongoDB Connection String is VITAL
  MONGODB_URI: 'mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<databaseName>?retryWrites=true&w=majority',
  SESSION_SECRET: 'a_very_secure_random_string_here_12345',
  // Key for initial Admin Registration (Default is 'admin123')
  ADMIN_REGISTRATION_KEY: 'admin123' 
};
(The server uses these settings for database connection and session management).

▶️ Running the Application
Start the Express server using Node.js:

Bash

node server.js
The server will initialize on the configured port (default is 3000).

🔒 Initial Access Points
Role	Access URL	Endpoint Handled by	Default Status
Admin Setup	/admin-register	POST /api/admin/register	Requires ADMIN_REGISTRATION_KEY
Admin Login	/admin	POST /api/admin/login	For registered admins only
Employee Login	/employee-login	POST /api/employee/login	Employees must be added by Admin
User Registration	/register	POST /api/register	Standard customer signup

Export to Sheets

💻 Architecture & Key Components
1. Backend API Routes (server.js)
The core of the application logic is managed by the following route categories:

User/Employee Authentication: Endpoints handle login, register, and session management for distinct user types.

Service Bookings:

POST /api/vehicle-services: Creates a new door service request.

PUT /api/vehicle-services/:id/complete: Marks service as finished and adds history (Employee action).

POST /api/roadside-assist: Logs a new emergency request with location data.

E-commerce & Inventory:

GET/POST /api/parts: CRUD for spare parts inventory.

POST /api/orders: Creates a new customer order, deducting inventory stock.

Admin Analytics (Admin Dashboard):

GET /api/admin/dashboard-data: Fetches basic counts, revenue, and profit summaries.

GET /api/admin/comprehensive-analytics: Fetches detailed financial and status breakdowns.

2. Frontend User Journeys
Page	URL	Description
User Dashboard	/dashboard	Provides user stats, quick service access, and dedicated tabs for Pending, History, and Orders. Integrates Leaflet maps for locating service centers.
Door Service Form	/doorservice.html	Multi-step form for scheduling, incorporating validation and dynamic service option selection.
Service Payment	/doorpayment.html	Calculates the bill dynamically (base price, discount, GST) and simulates payment/confirmation.
AI Assistant	/ai-chatbot.html	Dedicated chat interface for vehicle diagnostics, suggesting immediate actions and emergency alerts based on the issue.

Export to Sheets

3. Data Models (Schemas)
DoorService: Crucial schema for tracking vehicle health. It includes vehicleMileage and an embedded serviceHistory array for predictive maintenance logging.

Employee: Separate model for technicians/admins, essential for assigning and completing tasks.

VehicleListing: Supports the marketplace feature by tracking details, seller contact, and condition ratings.

🤝 Contribution
Fork the repository.

Create a new feature branch (git checkout -b feature/new-feature).

Commit your changes (git commit -m 'feat: added new feature').

Push to the branch (git push origin feature/new-feature).

Open a Pull Request.

⚖️ License
This project is licensed under the [Your Chosen License Name].