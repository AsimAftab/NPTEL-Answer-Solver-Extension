// Saves options to chrome.storage
function save_options() {
  const endpoint = document.getElementById('endpoint').value;
  const apiKey = document.getElementById('apiKey').value;
  chrome.storage.sync.set({
    azureEndpoint: endpoint,
    azureApiKey: apiKey
  }, function() {
    // Update status to let user know options were saved.
    const status = document.getElementById('status');
    status.textContent = 'Options saved.';
    setTimeout(function() {
      status.textContent = '';
    }, 1500);
  });
}

// Restores select box and checkbox state using the preferences
// stored in chrome.storage.
function restore_options() {
  chrome.storage.sync.get({
    azureEndpoint: '',
    azureApiKey: ''
  }, function(items) {
    document.getElementById('endpoint').value = items.azureEndpoint;
    document.getElementById('apiKey').value = items.azureApiKey;
  });
}

document.addEventListener('DOMContentLoaded', restore_options);
document.getElementById('save').addEventListener('click', save_options);