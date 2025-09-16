document.addEventListener('DOMContentLoaded', function() {
  console.log('[Chrome Form Fill Popup] DOM loaded, initializing popup...');
  const fieldLabel = document.getElementById('fieldLabel');
  const fieldValue = document.getElementById('fieldValue');
  const addFieldBtn = document.getElementById('addField');
  const fieldsList = document.getElementById('fieldsList');
  const autoFillBtn = document.getElementById('autoFill');
  const clearAllBtn = document.getElementById('clearAll');
  const exportBtn = document.getElementById('exportData');
  const importBtn = document.getElementById('importData');
  const importFile = document.getElementById('importFile');

  console.log('[Chrome Form Fill Popup] Loading existing fields...');
  loadFields();

  addFieldBtn.addEventListener('click', function() {
    console.log('[Chrome Form Fill Popup] Add field button clicked');
    const label = fieldLabel.value.trim();
    const value = fieldValue.value.trim();

    if (label && value) {
      console.log(`[Chrome Form Fill Popup] Adding field: "${label}" = "${value}"`);
      addField(label, value);
      fieldLabel.value = '';
      fieldValue.value = '';
    } else {
      console.log('[Chrome Form Fill Popup] Missing label or value');
      alert('Please enter both label and value');
    }
  });

  autoFillBtn.addEventListener('click', function() {
    console.log('[Chrome Form Fill Popup] Auto fill button clicked');
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
      console.log('[Chrome Form Fill Popup] Sending fillForm message to tab:', tabs[0].id);
      chrome.tabs.sendMessage(tabs[0].id, {action: 'fillForm'});
      window.close();
    });
  });

  clearAllBtn.addEventListener('click', function() {
    console.log('[Chrome Form Fill Popup] Clear all button clicked');
    if (confirm('Are you sure you want to clear all saved fields?')) {
      console.log('[Chrome Form Fill Popup] Clearing all fields from storage');
      chrome.storage.sync.clear(function() {
        console.log('[Chrome Form Fill Popup] All fields cleared, reloading display');
        loadFields();
      });
    }
  });

  exportBtn.addEventListener('click', function() {
    console.log('[Chrome Form Fill Popup] Export button clicked');
    chrome.storage.sync.get('formValues', function(data) {
      const formValues = data.formValues || {};
      console.log('[Chrome Form Fill Popup] Exporting data:', formValues);
      const dataStr = JSON.stringify(formValues, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);

      const exportFileDefaultName = 'google-form-autofill-settings.json';

      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
      console.log('[Chrome Form Fill Popup] Export file download triggered');
    });
  });

  importBtn.addEventListener('click', function() {
    importFile.click();
  });

  importFile.addEventListener('change', function(event) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = function(e) {
        try {
          const importedData = JSON.parse(e.target.result);
          chrome.storage.sync.set({formValues: importedData}, function() {
            loadFields();
            alert('Settings imported successfully!');
          });
        } catch (error) {
          alert('Error importing settings: Invalid JSON file');
        }
      };
      reader.readAsText(file);
    }
  });

  function addField(label, value) {
    chrome.storage.sync.get('formValues', function(data) {
      const formValues = data.formValues || {};
      formValues[label] = value;
      
      chrome.storage.sync.set({formValues: formValues}, function() {
        loadFields();
      });
    });
  }

  function deleteField(label) {
    chrome.storage.sync.get('formValues', function(data) {
      const formValues = data.formValues || {};
      delete formValues[label];
      
      chrome.storage.sync.set({formValues: formValues}, function() {
        loadFields();
      });
    });
  }

  function loadFields() {
    chrome.storage.sync.get('formValues', function(data) {
      const formValues = data.formValues || {};
      fieldsList.innerHTML = '';
      
      if (Object.keys(formValues).length === 0) {
        fieldsList.innerHTML = '<div class="no-fields">No fields configured yet. Add some fields above to get started!</div>';
        return;
      }
      
      for (const [label, value] of Object.entries(formValues)) {
        const fieldDiv = document.createElement('div');
        fieldDiv.className = 'field-item';
        fieldDiv.innerHTML = `
          <div class="field-label">${escapeHtml(label)}</div>
          <div class="field-value">${escapeHtml(value)}</div>
          <button class="delete-btn" style="margin-top: 10px; font-size: 12px; padding: 5px 10px;">Delete</button>
        `;
        
        const deleteBtn = fieldDiv.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', function() {
          if (confirm(`Are you sure you want to delete the field "${label}"?`)) {
            deleteField(label);
          }
        });
        
        fieldsList.appendChild(fieldDiv);
      }
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
});