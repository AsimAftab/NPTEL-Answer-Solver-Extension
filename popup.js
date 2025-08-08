document.getElementById('solveButton').addEventListener('click', () => {
  const statusDiv = document.getElementById('status');
  statusDiv.textContent = 'Processing...';

  // We need to inject the content.js script into the active tab
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.scripting.executeScript({
      target: { tabId: tabs[0].id },
      files: ['content.js']
    }, () => {
      if (chrome.runtime.lastError) {
        statusDiv.textContent = 'Error injecting script.';
        console.error(chrome.runtime.lastError.message);
      } else {
        statusDiv.textContent = 'Searching for MCQs...';
      }
    });
  });
});

// Listen for messages from the content script to update the popup UI
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === "update_status") {
        const statusDiv = document.getElementById('status');
        statusDiv.textContent = request.message;
    }
});