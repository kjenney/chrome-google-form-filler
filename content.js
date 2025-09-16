let fillButton;

function createFillButton() {
  console.log('[Chrome Form Fill] Creating fill button...');
  if (fillButton) {
    console.log('[Chrome Form Fill] Fill button already exists, skipping creation');
    return;
  }
  
  fillButton = document.createElement('button');
  fillButton.textContent = 'Auto Fill Form';
  fillButton.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 10000;
    background: #4285f4;
    color: white;
    border: none;
    padding: 10px 15px;
    border-radius: 5px;
    cursor: pointer;
    font-family: 'Google Sans', sans-serif;
    font-size: 14px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
  `;
  
  fillButton.onclick = fillForm;
  document.body.appendChild(fillButton);
  console.log('[Chrome Form Fill] Fill button created and added to page');
}

function fillForm() {
  console.log('[Chrome Form Fill] Starting form fill process...');
  chrome.storage.sync.get('formValues', (data) => {
    const formValues = data.formValues || {};
    console.log('[Chrome Form Fill] Retrieved form values from storage:', formValues);
    
    const textInputs = document.querySelectorAll('input[type="text"], input[type="email"], textarea');
    console.log('[Chrome Form Fill] Found text inputs:', textInputs.length);
    textInputs.forEach(input => {
      const label = findLabelForInput(input);
      console.log(`[Chrome Form Fill] Text input label: "${label}"`);
      if (label && formValues[label]) {
        console.log(`[Chrome Form Fill] Filling text input "${label}" with "${formValues[label]}"`);
        input.value = formValues[label];
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    
    const radioButtons = document.querySelectorAll('input[type="radio"]');
    console.log('[Chrome Form Fill] Found radio buttons:', radioButtons.length);
    radioButtons.forEach(radio => {
      const label = findLabelForInput(radio);
      console.log(`[Chrome Form Fill] Radio button label: "${label}", value: "${radio.value}"`);
      if (label && formValues[label] && radio.value === formValues[label]) {
        console.log(`[Chrome Form Fill] Selecting radio button "${label}" with value "${radio.value}"`);
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    
    const checkboxes = document.querySelectorAll('input[type="checkbox"]');
    console.log('[Chrome Form Fill] Found checkboxes:', checkboxes.length);
    checkboxes.forEach(checkbox => {
      const label = findLabelForInput(checkbox);
      console.log(`[Chrome Form Fill] Checkbox label: "${label}"`);
      if (label && formValues[label]) {
        const shouldCheck = formValues[label] === true || formValues[label] === 'true';
        console.log(`[Chrome Form Fill] Setting checkbox "${label}" to ${shouldCheck}`);
        checkbox.checked = shouldCheck;
        checkbox.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    
    const selects = document.querySelectorAll('select');
    console.log('[Chrome Form Fill] Found select elements:', selects.length);
    selects.forEach(select => {
      const label = findLabelForInput(select);
      console.log(`[Chrome Form Fill] Select label: "${label}"`);
      if (label && formValues[label]) {
        console.log(`[Chrome Form Fill] Setting select "${label}" to "${formValues[label]}"`);
        select.value = formValues[label];
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    console.log('[Chrome Form Fill] Form fill process completed');
  });
}

function findLabelForInput(input) {
  console.log('[Chrome Form Fill] Finding label for input:', input.type, input.name);
  let element = input;
  while (element && element !== document.body) {
    const questionDiv = element.closest('[data-params*="question"]') || 
                       element.closest('.freebirdFormviewerViewItemsItemItem') ||
                       element.closest('[role="listitem"]');
    
    if (questionDiv) {
      const questionText = questionDiv.querySelector('[aria-label]')?.getAttribute('aria-label') ||
                          questionDiv.querySelector('.freebirdFormviewerViewItemsItemItemTitle')?.textContent ||
                          questionDiv.querySelector('[data-value]')?.getAttribute('data-value') ||
                          questionDiv.textContent?.trim().split('\n')[0];
      
      if (questionText && questionText.length > 0 && questionText.length < 200) {
        console.log('[Chrome Form Fill] Found label via question div:', questionText.trim());
        return questionText.trim();
      }
    }
    element = element.parentElement;
  }
  
  if (input.getAttribute('aria-label')) {
    const ariaLabel = input.getAttribute('aria-label');
    console.log('[Chrome Form Fill] Found label via aria-label:', ariaLabel);
    return ariaLabel;
  }

  const associatedLabel = document.querySelector(`label[for="${input.id}"]`);
  if (associatedLabel) {
    const labelText = associatedLabel.textContent.trim();
    console.log('[Chrome Form Fill] Found label via associated label:', labelText);
    return labelText;
  }

  const fallbackLabel = input.name || input.placeholder || 'Unknown Field';
  console.log('[Chrome Form Fill] Using fallback label:', fallbackLabel);
  return fallbackLabel;
}

function waitForFormToLoad() {
  console.log('[Chrome Form Fill] Waiting for form to load...');
  const observer = new MutationObserver((mutations) => {
    const hasFormElements = document.querySelector('input, textarea, select');
    if (hasFormElements) {
      console.log('[Chrome Form Fill] Form elements detected, creating fill button');
      createFillButton();
      observer.disconnect();
    }
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
  
  setTimeout(() => {
    console.log('[Chrome Form Fill] Timeout reached, checking for form elements...');
    if (document.querySelector('input, textarea, select')) {
      console.log('[Chrome Form Fill] Form elements found after timeout, creating fill button');
      createFillButton();
    } else {
      console.log('[Chrome Form Fill] No form elements found after timeout');
    }
    observer.disconnect();
  }, 3000);
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('[Chrome Form Fill] Message received:', request);
  if (request.action === 'fillForm') {
    console.log('[Chrome Form Fill] Triggering form fill from message');
    fillForm();
  }
});

console.log('[Chrome Form Fill] Content script loaded, document ready state:', document.readyState);
if (document.readyState === 'loading') {
  console.log('[Chrome Form Fill] Document still loading, waiting for DOMContentLoaded');
  document.addEventListener('DOMContentLoaded', waitForFormToLoad);
} else {
  console.log('[Chrome Form Fill] Document already loaded, starting form detection');
  waitForFormToLoad();
}