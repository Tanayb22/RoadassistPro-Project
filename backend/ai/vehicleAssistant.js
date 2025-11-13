const fs = require('fs');
const path = require('path');

class VehicleAssistantAI {
    constructor() {
        this.trainingData = this.loadTrainingData();
        this.emergencyKeywords = ['smoke', 'fire', 'stopped', 'highway', 'middle', 'emergency', 'overheating', 'brake failure'];
        this.highPriorityKeywords = ['won\'t start', 'not starting', 'dead', 'broken down', 'stranded'];
    }

    loadTrainingData() {
        try {
            const dataPath = path.join(__dirname, 'training-data', 'training_data.json');
            const rawData = fs.readFileSync(dataPath, 'utf8');
            return JSON.parse(rawData);
        } catch (error) {
            console.error('Error loading training data:', error);
            return [];
        }
    }

    // Calculate similarity between user input and training data
    calculateSimilarity(input, trainingInput) {
        const inputWords = input.toLowerCase().split(' ');
        const trainingWords = trainingInput.toLowerCase().split(' ');
        
        let matches = 0;
        inputWords.forEach(word => {
            if (trainingWords.includes(word)) {
                matches++;
            }
        });
        
        return matches / Math.max(inputWords.length, trainingWords.length);
    }

    // Detect emergency level
    detectEmergencyLevel(input) {
        const lowerInput = input.toLowerCase();
        
        if (this.emergencyKeywords.some(keyword => lowerInput.includes(keyword))) {
            return 'critical';
        }
        
        if (this.highPriorityKeywords.some(keyword => lowerInput.includes(keyword))) {
            return 'high';
        }
        
        return 'medium';
    }

    // Main AI processing function
    processUserInput(userInput, vehicleType = 'car') {
        console.log('🤖 AI Processing:', userInput);
        
        const emergencyLevel = this.detectEmergencyLevel(userInput);
        
        // Find best matching training sample
        let bestMatch = null;
        let bestScore = 0;

        this.trainingData.forEach(sample => {
            const score = this.calculateSimilarity(userInput, sample.user_input);
            if (score > bestScore) {
                bestScore = score;
                bestMatch = sample;
            }
        });

        // If good match found
        if (bestMatch && bestScore > 0.3) {
            return {
                success: true,
                user_input: userInput,
                diagnosed_issue: bestMatch.diagnosed_issue,
                confidence: Math.min(bestScore + 0.3, 0.95), // Boost confidence
                immediate_actions: bestMatch.immediate_actions,
                possible_causes: bestMatch.possible_causes,
                emergency_level: emergencyLevel,
                recommended_services: bestMatch.recommended_services,
                match_score: bestScore
            };
        }

        // No good match found
        return {
            success: false,
            user_input: userInput,
            emergency_level: emergencyLevel,
            message: "I need more information to diagnose your issue accurately.",
            suggested_questions: [
                "When did the problem start?",
                "Are there any warning lights on?",
                "Can you describe any unusual sounds or smells?",
                "What's your vehicle's make and model?"
            ]
        };
    }

    // Get all available services for frontend buttons
    getAvailableServices() {
        return {
            'roadside_assistance': '🚨 Roadside Assistance',
            'battery_replacement': '🔋 Battery Service', 
            'coolant_refill': '🌡️ Cooling System',
            'brake_service': '🛑 Brake Repair',
            'engine_diagnostic': '🔧 Engine Diagnostic',
            'towing_service': '🚛 Towing',
            'doorstep_service': '🏠 Doorstep Service',
            'part_replacement': '🛒 Buy Parts'
        };
    }
}

module.exports = VehicleAssistantAI;