// test_key.js
const { OpenAI } = require('openai');

// --- PASTE THE KEY YOU WANT TO TEST HERE ---
const apiKeyToTest = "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";
// -----------------------------------------

const openai = new OpenAI({
    apiKey: apiKeyToTest,
});

async function checkKey() {
    console.log("Testing API key...");
    try {
        // We ask the API for a list of its available models.
        // This is a simple request that verifies the key.
        await openai.models.list();
        console.log("✅ Success! The API key is VALID.");
    } catch (error) {
        console.error("❌ Failed! The API key is INVALID or has an issue.");
        console.error("Error details:", error.message);
    }
}

checkKey();
