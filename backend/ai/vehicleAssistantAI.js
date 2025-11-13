const fs = require('fs');
const path = require('path');

class VehicleAssistantAI {
    constructor() {
        this.trainingData = this.loadTrainingData();
        this.emergencyKeywords = ['smoke', 'fire', 'stopped', 'highway', 'middle', 'emergency', 'overheating', 'brake failure'];
        console.log('🤖 AI Assistant initialized with', this.trainingData.length, 'training samples');
    }

    loadTrainingData() {
        try {
            const dataPath = path.join(__dirname, 'training-data', 'training_data.json');
            console.log('📁 Looking for training data at:', dataPath);
            
            if (fs.existsSync(dataPath)) {
                const rawData = fs.readFileSync(dataPath, 'utf8');
                const data = JSON.parse(rawData);
                console.log('✅ Loaded', data.length, 'training samples');
                return data;
            } else {
                console.log('❌ Training data file not found, using fallback data');
                return this.getFallbackTrainingData();
            }
        } catch (error) {
            console.error('❌ Error loading training data:', error);
            return this.getFallbackTrainingData();
        }
    }

    getFallbackTrainingData() {
        // Simple fallback data
        return [
            {
                "user_input": "car won't start",
                "diagnosed_issue": "starting_system_issue",
                "immediate_actions": ["Check battery", "Try jump start", "Listen for sounds"],
                "possible_causes": ["Dead battery", "Starter motor", "Fuel system"],
                "emergency_level": "medium",
                "recommended_services": ["roadside_assistance", "battery_replacement"]
            },
            {
                "user_input": "engine overheating", 
                "diagnosed_issue": "cooling_system_failure",
                "immediate_actions": ["Turn off AC", "Turn on heater", "Stop safely"],
                "possible_causes": ["Low coolant", "Radiator issues", "Thermostat"],
                "emergency_level": "high", 
                "recommended_services": ["emergency_assistance", "coolant_refill"]
            }
        ];
    }

    async processUserInput(userInput, vehicleType = 'car') {
        console.log('🤖 AI Processing:', userInput);
        
        try {
            // Simple rule-based matching first
            const response = this.findRuleBasedMatch(userInput);
            
            if (response.success) {
                console.log('✅ Rule-based match found');
                return response;
            } else {
                console.log('❌ No rule-based match, using fallback');
                return this.getSimpleResponse(userInput);
            }
            
        } catch (error) {
            console.error('❌ AI Processing error:', error);
            return this.getErrorResponse();
        }
    }

    findRuleBasedMatch(userInput) {
        const input = userInput.toLowerCase();
        console.log('🔍 Searching for match with:', input);
        
        // Simple keyword matching
        if (input.includes('won\'t start') || input.includes('not starting') || input.includes('dead battery')) {
            return {
                success: true,
                user_input: userInput,
                diagnosed_issue: "dead_battery",
                confidence: 0.85,
                immediate_actions: [
                    "Try jump start with jumper cables",
                    "Check battery connections", 
                    "Listen for clicking sound when turning key"
                ],
                possible_causes: [
                    "Battery drained due to lights left on",
                    "Alternator not charging properly", 
                    "Starter motor failure"
                ],
                emergency_level: "medium",
                recommended_services: ["battery_replacement", "roadside_assistance"],
                ai_generated: false
            };
        }
        
        if (input.includes('overheating') || input.includes('engine hot')) {
            return {
                success: true,
                user_input: userInput,
                diagnosed_issue: "cooling_system_failure", 
                confidence: 0.90,
                immediate_actions: [
                    "Turn off AC immediately",
                    "Turn on heater to maximum",
                    "Pull over and stop safely"
                ],
                possible_causes: [
                    "Low coolant level",
                    "Radiator leak", 
                    "Faulty thermostat"
                ],
                emergency_level: "high",
                recommended_services: ["coolant_refill", "emergency_assistance"],
                ai_generated: false
            };
        }

        // No match found
        return {
            success: false,
            message: "I need more information about your vehicle issue."
        };
    }

    getSimpleResponse(userInput) {
        // Simple response for any input
        return {
            success: true,
            user_input: userInput,
            diagnosed_issue: "general_vehicle_issue",
            confidence: 0.50,
            immediate_actions: [
                "Ensure vehicle is in safe location",
                "Check for warning lights on dashboard", 
                "Note any unusual sounds or smells"
            ],
            possible_causes: [
                "Various mechanical or electrical issues",
                "Regular maintenance needed",
                "Environmental factors"
            ],
            emergency_level: "low",
            recommended_services: ["engine_diagnostic", "general_service"],
            ai_generated: false,
            message: "I understand you're describing a vehicle issue. For better diagnosis, please provide more details."
        };
    }

    getErrorResponse() {
        return {
            success: false,
            message: "I'm having trouble processing your request. Please try again or contact support."
        };
    }

    getAvailableServices() {
        return {
            'roadside_assistance': '🚨 Roadside Assistance',
            'battery_replacement': '🔋 Battery Service', 
            'coolant_refill': '🌡️ Cooling System',
            'brake_service': '🛑 Brake Repair',
            'engine_diagnostic': '🔧 Engine Diagnostic',
            'towing_service': '🚛 Towing',
            'doorstep_service': '🏠 Doorstep Service'
        };
    }
}

module.exports = VehicleAssistantAI;