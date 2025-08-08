// This wrapper ensures that the functions and variables are declared only ONCE.
if (typeof window.runNptelSolver === 'undefined') {
  window.runNptelSolverHasRun = true;

  // ====================================================================================
  // == CONFIGURATION
  // ====================================================================================
  const selectors = {
    question: 'div.qt-question',
    choice: 'div.gcb-mcq-choice',
    choiceInput: 'input[type="radio"]'
  };

  // ====================================================================================
  // == SCRIPT LOGIC
  // ====================================================================================

  /**
   * Extracts all MCQs and passes their index to the background script.
   */
  function extractMCQs() {
    const questionElements = document.querySelectorAll(selectors.question);
    if (!questionElements.length) {
      chrome.runtime.sendMessage({ type: "update_status", message: "No NPTEL MCQs found." });
      return;
    }

    const mcqs = [];
    questionElements.forEach((qEl, index) => {
      try {
        const question = qEl.innerText.trim();
        const choicesContainer = qEl.nextElementSibling;
        
        if (choicesContainer) {
          const choiceElements = choicesContainer.querySelectorAll(selectors.choice);
          const choices = Array.from(choiceElements).map(choice => choice.innerText.trim());

          if (question && choices.length) {
            // **THE FIX:** We now send the question's index, which is much more reliable.
            mcqs.push({ question, choices, questionIndex: index });
          }
        }
      } catch (e) {
        console.error("Error parsing an MCQ:", e);
      }
    });

    if (mcqs.length > 0) {
      chrome.runtime.sendMessage({ type: "update_status", message: `Found ${mcqs.length} MCQs. Solving...` });
      chrome.runtime.sendMessage({ type: "solve_mcqs", data: mcqs });
    } else {
      chrome.runtime.sendMessage({ type: "update_status", message: "Extraction failed." });
    }
  }

  /**
   * Finds the correct choice element using the question's index.
   */
  function selectAnswer(questionIndex, answerText) {
    // **THE FIX:** Re-query all questions and pick the one at the correct index.
    const allQuestionElements = document.querySelectorAll(selectors.question);
    const questionEl = allQuestionElements[questionIndex];

    if (!questionEl) {
      console.error(`Could not find question element at index: ${questionIndex}`);
      return;
    }

    const choicesContainer = questionEl.nextElementSibling;
    if (!choicesContainer) return;

    const choiceElements = choicesContainer.querySelectorAll(selectors.choice);
    let bestMatchIndex = -1;

    for (let i = 0; i < choiceElements.length; i++) {
      const choiceText = choiceElements[i].innerText.trim().toLowerCase();
      const cleanAnswerText = answerText.toLowerCase();
      if (cleanAnswerText.includes(choiceText) || choiceText.includes(cleanAnswerText)) {
        bestMatchIndex = i;
        break;
      }
    }

    if (bestMatchIndex !== -1) {
      const inputToClick = choiceElements[bestMatchIndex].querySelector(selectors.choiceInput);
      if (inputToClick) {
        inputToClick.click();
        console.log(`✅ Clicked answer for question index ${questionIndex}`);
      }
    }
  }

  // Assign the main function to the window object.
  window.runNptelSolver = extractMCQs;

  // **THE FIX:** The listener now expects `questionIndex`.
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === "select_answer") {
      selectAnswer(request.data.questionIndex, request.data.answer);
    }
  });
}

// This line runs every time the script is injected.
window.runNptelSolver();