const express = require('express');
const router = express.Router();
const VehicleAssistantAI = require('../ai/vehicleAssistantAI');

const aiAssistant = new VehicleAssistantAI();

// Health check endpoint
router.get('/health', (req, res) => {
    res.json({
        success: true,
        message: '🚗 AI Vehicle Assistant is running!',
        timestamp: new Date().toISOString(),
        training_data_count: aiAssistant.trainingData.length,
        status: 'operational',
        version: '1.0'
    });
});

// Chat endpoint - THIS WAS MISSING!
router.post('/chat', async (req, res) => {
    try {
        const { message, vehicleType = 'car', userId } = req.body;

        if (!message || message.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Message is required'
            });
        }

        console.log('🤖 AI Processing message:', message);

        // Process with AI
        const aiResponse = await aiAssistant.processUserInput(message, vehicleType);

        // Add available services for frontend buttons
        aiResponse.available_services = aiAssistant.getAvailableServices();

        res.json({
            success: true,
            ...aiResponse,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('AI Chat error:', error);
        res.status(500).json({
            success: false,
            message: 'AI service temporarily unavailable'
        });
    }
});

// Get available services
router.get('/services', (req, res) => {
    try {
        const services = aiAssistant.getAvailableServices();
        res.json({
            success: true,
            services: services
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching services'
        });
    }
});

module.exports = router;