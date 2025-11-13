const axios = require('axios');

class GeminiAIService {
    constructor() {
        this.apiKey = process.env.GEMINI_API_KEY;
        this.baseURL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';
    }

    async generateVehicleResponse(userMessage, vehicleContext = {}) {
        try {
            const prompt = this.buildVehiclePrompt(userMessage, vehicleContext);
            
            const response = await axios.post(
                `${this.baseURL}?key=${this.apiKey}`,
                {
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 800,
                    }
                }
            );

            const aiText = response.data.candidates[0].content.parts[0].text;
            return this.formatAIResponse(aiText, userMessage);
            
        } catch (error) {
            console.error('Gemini API Error:', error.response?.data || error.message);
            return this.getFallbackResponse(userMessage);
        }
    }

    buildVehiclePrompt(userMessage, vehicleContext) {
        return `
        You are AutoGenie - an expert AI vehicle assistant. Diagnose this vehicle issue and provide helpful, accurate advice.

        USER PROBLEM: "${userMessage}"
        VEHICLE TYPE: ${vehicleContext.type || 'car'}
        
        Please provide a structured response with:
        
        DIAGNOSED_ISSUE: [What you think the problem is]
        CONFIDENCE: [Low/Medium/High based on information]
        IMMEDIATE_ACTIONS: [3-5 safety steps user should take now]
        POSSIBLE_CAUSES: [3-5 most likely causes]
        EMERGENCY_LEVEL: [Low/Medium/High/Critical]
        PROFESSIONAL_HELP: [When to see a mechanic]
        
        Format clearly with bullet points. Prioritize safety.
        `;
    }

    formatAIResponse(aiText, userMessage) {
        return {
            success: true,
            user_input: userMessage,
            diagnosed_issue: this.extractSection(aiText, 'DIAGNOSED_ISSUE') || 'Vehicle System Issue',
            confidence: 0.85,
            immediate_actions: this.extractList(aiText, 'IMMEDIATE_ACTIONS') || ['Check with professional mechanic'],
            possible_causes: this.extractList(aiText, 'POSSIBLE_CAUSES') || ['Various mechanical or electrical issues'],
            emergency_level: this.extractSection(aiText, 'EMERGENCY_LEVEL') || 'medium',
            professional_help: this.extractSection(aiText, 'PROFESSIONAL_HELP') || 'Consult a professional mechanic',
            ai_generated: true
        };
    }

    extractSection(text, sectionName) {
        const regex = new RegExp(`${sectionName}:\\s*([^\\n]+)`, 'i');
        const match = text.match(regex);
        return match ? match[1].trim() : null;
    }

    extractList(text, sectionName) {
        const regex = new RegExp(`${sectionName}:([\\s\\S]*?)(?=\\n[A-Z_]+:|$)`, 'i');
        const match = text.match(regex);
        if (!match) return ['Check with professional mechanic'];
        
        const listText = match[1];
        const items = listText.split('\n')
            .map(line => line.replace(/^[•\-\d\.\s]+/, '').trim())
            .filter(line => line.length > 0);
        
        return items.length > 0 ? items : ['Check with professional mechanic'];
    }

    getFallbackResponse(userMessage) {
        return {
            success: false,
            message: "I'm having trouble connecting to my diagnostic system. Please try again or contact support.",
            fallback: true
        };
    }
}

module.exports = GeminiAIService;