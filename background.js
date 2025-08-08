// This is the service worker.

// Fuzzy matching function (simple alternative to Python's difflib)
function findBestMatch(answer, choices) {
    if (!answer || !choices) return null;
    const cleanAnswer = answer.trim().toLowerCase();

    // 1. Try exact match
    for (const choice of choices) {
        if (choice.trim().toLowerCase() === cleanAnswer) {
            return choice;
        }
    }

    // 2. Try includes match
    for (const choice of choices) {
        if (cleanAnswer.includes(choice.trim().toLowerCase()) || choice.trim().toLowerCase().includes(cleanAnswer)) {
            return choice;
        }
    }
    
    // 3. Fallback to the first choice if API gives a partial answer
    const bestMatch = choices.find(c => cleanAnswer.startsWith(c.trim().toLowerCase().substring(0, 15)));
    return bestMatch || choices[0];
}


async function askModel(question, choices, config) {
    const prompt = `Question: ${question}\n\nChoices:\n- ${choices.join('\n- ')}\n\nBased on the question and choices, provide only the text of the correct choice.`;

    try {
        const response = await fetch(config.azureEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'api-key': config.azureApiKey,
            },
            body: JSON.stringify({
                "messages": [{ "role": "user", "content": prompt }],
                "max_tokens": 80,
            }),
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        const modelAnswerText = data.choices[0]?.message?.content;

        // Find the best matching choice from the original list
        return findBestMatch(modelAnswerText, choices);

    } catch (error) {
        console.error("Error calling Azure Model:", error);
        chrome.runtime.sendMessage({ type: "update_status", message: `API Error.` });
        return null;
    }
}


// Main listener for when the content script sends us the MCQs
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === "solve_mcqs") {
        chrome.storage.sync.get(['azureEndpoint', 'azureApiKey'], async (config) => {
            if (!config.azureEndpoint || !config.azureApiKey) {
                 chrome.tabs.sendMessage(sender.tab.id, { 
                     type: "update_status", 
                     message: "API key/endpoint not set. Please set it in the extension options."
                 });
                return;
            }

            // Process each MCQ
            for (const mcq of request.data) {
                const answer = await askModel(mcq.question, mcq.choices, config);
                if (answer) {
                    // Send message back to content script to select the answer
                    chrome.tabs.sendMessage(sender.tab.id, {
                        type: "select_answer",
                        data: {
                            // **THE FIX IS HERE:**
                            questionIndex: mcq.questionIndex, // Changed from uniqueSelector
                            answer: answer
                        }
                    });
                }
            }
            // In background.js

            chrome.runtime.sendMessage({ type: "update_status", message: "Done!" });
        });

        return true; // Indicates that the response is asynchronous
    }
});