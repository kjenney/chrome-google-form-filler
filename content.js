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
    console.log('[Chrome Form Fill] Available labels in storage:', Object.keys(formValues));
    
    const textInputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="date"], input[data-initial-value], textarea');
    console.log('[Chrome Form Fill] Found text inputs:', textInputs.length);
    textInputs.forEach(input => {
      const { label, container, fieldInput } = findLabelAndContainerForInput(input);
      const valueToFill = formValues[label];
      console.log(`[Chrome Form Fill] Evaluating text input: label="${label}"`);
      console.log('[Chrome Form Fill] Root container element:', container);
      console.log('[Chrome Form Fill] Matched field input element:', fieldInput);
      console.log('[Chrome Form Fill] Value to fill:', valueToFill);
      console.log('[Chrome Form Fill] Exact match check:', `"${label}" in formValues:`, label in formValues);
      console.log('[Chrome Form Fill] Fuzzy match check - looking for similar labels...');
      Object.keys(formValues).forEach(storedLabel => {
        if (storedLabel.toLowerCase().includes(label.toLowerCase()) || label.toLowerCase().includes(storedLabel.toLowerCase())) {
          console.log(`[Chrome Form Fill] -> Potential match: stored="${storedLabel}" vs found="${label}"`);
        }
      });

      if (valueToFill && fieldInput) {
        if (fieldInput.type === 'date') {
          // Convert MM/DD/YYYY to YYYY-MM-DD for HTML date inputs
          let dateValue = valueToFill;
          if (valueToFill.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
            const [month, day, year] = valueToFill.split('/');
            console.log(`[Chrome Form Fill] -> Parsed: month="${month}", day="${day}", year="${year}"`);
            // YYYY-MM-DD format: year-month-day
            dateValue = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
            console.log(`[Chrome Form Fill] -> Converting date from MM/DD/YYYY "${valueToFill}" to YYYY-MM-DD "${dateValue}"`);
          }
          console.log(`[Chrome Form Fill] -> Filling date field with: "${dateValue}"`);
          fieldInput.value = dateValue;
        } else {
          console.log(`[Chrome Form Fill] -> Filling with text: "${valueToFill}"`);
          fieldInput.value = valueToFill;
        }
        fieldInput.dispatchEvent(new Event('input', { bubbles: true }));
        fieldInput.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        console.log(`[Chrome Form Fill] -> No value found for "${label}"`);
      }
    });
    
    const radioButtons = document.querySelectorAll('input[type="radio"]');
    console.log('[Chrome Form Fill] Found radio buttons:', radioButtons.length);
    radioButtons.forEach(radio => {
      const { label, container, fieldInput } = findLabelAndContainerForInput(radio);
      console.log(`[Chrome Form Fill] Evaluating radio: label="${label}", value="${radio.value}"`);
      console.log('[Chrome Form Fill] Root container element:', container);
      console.log('[Chrome Form Fill] Matched field input element:', fieldInput);

      if (label && formValues[label] && fieldInput && fieldInput.value === formValues[label]) {
        console.log(`[Chrome Form Fill] -> Selecting radio "${label}" with value "${fieldInput.value}"`);
        fieldInput.checked = true;
        fieldInput.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        console.log(`[Chrome Form Fill] -> Skipping radio for "${label}"`);
      }
    });
    
    const checkboxes = document.querySelectorAll('input[type="checkbox"]');
    console.log('[Chrome Form Fill] Found checkboxes:', checkboxes.length);
    checkboxes.forEach(checkbox => {
      const { label, container, fieldInput } = findLabelAndContainerForInput(checkbox);
      console.log(`[Chrome Form Fill] Evaluating checkbox: label="${label}"`);
      console.log('[Chrome Form Fill] Root container element:', container);
      console.log('[Chrome Form Fill] Matched field input element:', fieldInput);

      if (label && formValues[label] && fieldInput) {
        const shouldCheck = formValues[label] === true || formValues[label] === 'true';
        console.log(`[Chrome Form Fill] -> Setting checkbox "${label}" to ${shouldCheck}`);
        fieldInput.checked = shouldCheck;
        fieldInput.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        console.log(`[Chrome Form Fill] -> No value found for "${label}"`);
      }
    });
    
    const selects = document.querySelectorAll('select');
    console.log('[Chrome Form Fill] Found select elements:', selects.length);
    selects.forEach(select => {
      const { label, container, fieldInput } = findLabelAndContainerForInput(select);
      console.log(`[Chrome Form Fill] Evaluating select: label="${label}"`);
      console.log('[Chrome Form Fill] Root container element:', container);
      console.log('[Chrome Form Fill] Matched field input element:', fieldInput);

      if (label && formValues[label] && fieldInput) {
        console.log(`[Chrome Form Fill] -> Setting select "${label}" to "${formValues[label]}"`);
        fieldInput.value = formValues[label];
        fieldInput.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        console.log(`[Chrome Form Fill] -> No value found for "${label}"`);
      }
    });

    // Handle Google Forms dropdown/span selects
    const dropdowns = document.querySelectorAll('[role="listbox"], [role="combobox"], .quantumWizMenuPaperselectDropDown, span[data-value]');
    console.log('[Chrome Form Fill] Found dropdown elements:', dropdowns.length);
    dropdowns.forEach(dropdown => {
      const { label, container, fieldInput } = findLabelAndContainerForInput(dropdown);
      const valueToFill = formValues[label];
      console.log(`[Chrome Form Fill] Evaluating dropdown: label="${label}"`);
      console.log('[Chrome Form Fill] Dropdown container element:', container);
      console.log('[Chrome Form Fill] Dropdown element:', dropdown);
      console.log('[Chrome Form Fill] Value to fill:', valueToFill);

      if (valueToFill && dropdown) {
        console.log(`[Chrome Form Fill] -> Attempting to select dropdown option: "${valueToFill}"`);

        // First, try to open the dropdown
        console.log(`[Chrome Form Fill] -> Opening dropdown first`);
        dropdown.click();

        setTimeout(() => {
          console.log(`[Chrome Form Fill] -> Looking for option with value: "${valueToFill}"`);

          // Try multiple ways to find the option
          let option = null;

          // Method 1: Look for data-value attribute
          option = document.querySelector(`[data-value="${valueToFill}"]`);
          if (option) console.log(`[Chrome Form Fill] -> Found option by data-value:`, option);

          // Method 2: Look for role="option" with matching text
          if (!option) {
            const options = document.querySelectorAll('[role="option"]');
            console.log(`[Chrome Form Fill] -> Found ${options.length} role="option" elements`);
            option = Array.from(options).find(el => {
              const text = el.textContent?.trim();
              console.log(`[Chrome Form Fill] -> Checking option text: "${text}"`);
              return text === valueToFill;
            });
            if (option) console.log(`[Chrome Form Fill] -> Found option by role="option" text match:`, option);
          }

          // Method 3: Look for any span/div with matching text in dropdown area
          if (!option) {
            const allElements = document.querySelectorAll('span, div');
            console.log(`[Chrome Form Fill] -> Searching through ${allElements.length} span/div elements`);
            option = Array.from(allElements).find(el => {
              const text = el.textContent?.trim();
              const isVisible = el.offsetParent !== null;
              const matchesText = text === valueToFill;
              if (matchesText) {
                console.log(`[Chrome Form Fill] -> Found potential match: "${text}", visible: ${isVisible}`, el);
              }
              return matchesText && isVisible;
            });
            if (option) console.log(`[Chrome Form Fill] -> Found option by text search:`, option);
          }

          if (option) {
            console.log(`[Chrome Form Fill] -> Clicking option:`, option);

            // Clear any existing selections first
            const allOptions = document.querySelectorAll('[role="option"]');
            allOptions.forEach(opt => opt.setAttribute('aria-selected', 'false'));

            // Set the target option as selected
            option.setAttribute('aria-selected', 'true');
            console.log(`[Chrome Form Fill] -> Set aria-selected=true on target option`);

            // Trigger the selection with multiple event approaches
            setTimeout(() => {
              // Focus the option first
              option.focus();

              // Simulate mouse events on the option
              const mouseEvents = ['mousedown', 'mouseup', 'click'];
              mouseEvents.forEach(eventType => {
                const event = new MouseEvent(eventType, {
                  bubbles: true,
                  cancelable: true,
                  view: window
                });
                option.dispatchEvent(event);
              });

              console.log(`[Chrome Form Fill] -> Dispatched mouse events to option`);

              // Wait a bit longer before closing
              setTimeout(() => {
                // Force remove focus and clear selection state
                if (document.activeElement) {
                  document.activeElement.blur();
                }
                option.blur();
                dropdown.blur();

                // Set aria-expanded to false to close dropdown
                dropdown.setAttribute('aria-expanded', 'false');
                console.log(`[Chrome Form Fill] -> Set aria-expanded=false`);

                // Click on a neutral area to remove focus completely
                const formArea = dropdown.closest('form') || document.body;
                formArea.click();
                console.log(`[Chrome Form Fill] -> Clicked form area to close dropdown`);

                // Multiple escape attempts
                [dropdown, document, window].forEach(target => {
                  target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
                  target.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true, cancelable: true }));
                });
                console.log(`[Chrome Form Fill] -> Sent multiple Escape events`);

                // Force focus to a different element
                const nextElement = dropdown.nextElementSibling || dropdown.parentElement;
                if (nextElement) {
                  nextElement.focus();
                  setTimeout(() => nextElement.blur(), 50);
                }

                // Verify selection after a longer delay
                setTimeout(() => {
                  // Look for the selected value in multiple ways
                  const selectedOption = dropdown.querySelector('[aria-selected="true"]');
                  const dropdownText = dropdown.textContent?.trim();

                  console.log(`[Chrome Form Fill] -> Dropdown text content:`, dropdownText);
                  console.log(`[Chrome Form Fill] -> Selected option:`, selectedOption?.textContent?.trim());

                  // Trigger Google Forms validation events
                  const container = dropdown.closest('[role="listitem"]');
                  if (container) {
                    container.dispatchEvent(new Event('input', { bubbles: true }));
                    container.dispatchEvent(new Event('change', { bubbles: true }));
                    container.dispatchEvent(new Event('blur', { bubbles: true }));
                    console.log(`[Chrome Form Fill] -> Triggered validation events on container`);
                  }

                  // Also trigger on the dropdown itself
                  dropdown.dispatchEvent(new Event('input', { bubbles: true }));
                  dropdown.dispatchEvent(new Event('change', { bubbles: true }));
                  dropdown.dispatchEvent(new Event('blur', { bubbles: true }));

                  if (selectedOption && selectedOption.textContent?.trim() === valueToFill) {
                    console.log(`[Chrome Form Fill] -> SUCCESS: "${valueToFill}" is selected`);
                  } else if (dropdownText && dropdownText.includes(valueToFill)) {
                    console.log(`[Chrome Form Fill] -> SUCCESS: Dropdown shows "${valueToFill}"`);
                  } else {
                    console.log(`[Chrome Form Fill] -> FAILED: Selection did not stick, trying keyboard approach`);

                    // Last resort: keyboard navigation
                    dropdown.focus();
                    dropdown.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));

                    // Find option index and navigate to it
                    const optionIndex = Array.from(allOptions).indexOf(option);
                    for (let i = 0; i < optionIndex; i++) {
                      dropdown.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
                    }
                    dropdown.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
                    console.log(`[Chrome Form Fill] -> Tried keyboard navigation to option ${optionIndex}`);
                  }
                }, 300);
              }, 200);
            }, 100);
          } else {
            console.log(`[Chrome Form Fill] -> Could not find dropdown option with value "${valueToFill}"`);
            console.log(`[Chrome Form Fill] -> Available options in dropdown:`);
            document.querySelectorAll('[role="option"]').forEach((opt, i) => {
              console.log(`[Chrome Form Fill] -> Option ${i}: "${opt.textContent?.trim()}"`);
            });
          }
        }, 300);
      } else {
        console.log(`[Chrome Form Fill] -> No value found for dropdown "${label}"`);
      }
    });

    // Handle Google Forms date inputs (they use custom components)
    const dateInputs = document.querySelectorAll('input[aria-label*="date" i], input[aria-label*="Date" i], input[placeholder*="date" i], input[placeholder*="Date" i]');
    console.log('[Chrome Form Fill] Found potential date inputs:', dateInputs.length);
    dateInputs.forEach(input => {
      const { label, container, fieldInput } = findLabelAndContainerForInput(input);
      const valueToFill = formValues[label];
      console.log(`[Chrome Form Fill] Evaluating date input: label="${label}"`);
      console.log('[Chrome Form Fill] Date input element:', fieldInput);
      console.log('[Chrome Form Fill] Value to fill:', valueToFill);

      if (valueToFill && fieldInput) {
        console.log(`[Chrome Form Fill] -> Filling date field with: "${valueToFill}"`);
        fieldInput.value = valueToFill;
        fieldInput.dispatchEvent(new Event('input', { bubbles: true }));
        fieldInput.dispatchEvent(new Event('change', { bubbles: true }));
        fieldInput.dispatchEvent(new Event('blur', { bubbles: true }));
      } else {
        console.log(`[Chrome Form Fill] -> No value found for date field "${label}"`);
      }
    });

    console.log('[Chrome Form Fill] Form fill process completed');
  });
}

function cleanLabel(label) {
  return label
    .replace(/Your answer/gi, '')
    .replace(/Date$/i, '') // Remove "Date" at the end (common in Google Forms date fields)
    .replace(/Choose.*$/, '') // Remove "Choose" and everything after it (dropdown options)
    .replace(/Required question/gi, '') // Remove "Required question" text
    .replace(/\s*\*\s*$/, '') // Remove asterisk at end (required field indicator)
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}

function findLabelAndContainerForInput(input) {
  console.log('[Chrome Form Fill] Finding label/container for input:', input.type, input.name);

  let element = input;
  while (element && element !== document.body) {
    const questionDiv = element.closest('[data-params*="question"]') || 
                       element.closest('.freebirdFormviewerViewItemsItemItem') ||
                       element.closest('[role="listitem"]');
    
    if (questionDiv) {
      // Try multiple ways to find the actual question text, avoiding "Required question"
      let questionText = questionDiv.querySelector('.freebirdFormviewerViewItemsItemItemTitle')?.textContent ||
                        questionDiv.querySelector('.exportLabel')?.textContent ||
                        questionDiv.querySelector('[aria-label]')?.getAttribute('aria-label');

      // If we found aria-labelledby, resolve the IDs to actual text
      if (!questionText) {
        const ariaLabelledBy = questionDiv.querySelector('[aria-labelledby]')?.getAttribute('aria-labelledby');
        if (ariaLabelledBy) {
          const labelIds = ariaLabelledBy.split(' ');
          const labelTexts = labelIds.map(id => document.getElementById(id)?.textContent).filter(text => text);
          if (labelTexts.length > 0) {
            questionText = labelTexts.join(' ');
            console.log(`[Chrome Form Fill] -> Resolved aria-labelledby "${ariaLabelledBy}" to text: "${questionText}"`);
          }
        }
      }

      // If still no text, try finding elements with meaningful content
      if (!questionText) {
        questionText = Array.from(questionDiv.querySelectorAll('*')).find(el =>
          el.textContent &&
          !el.textContent.includes('Required question') &&
          !el.textContent.includes('Choose') &&
          el.textContent.trim().length > 0 &&
          el.textContent.trim().length < 100
        )?.textContent;
      }

      // Last resort: use the whole div text
      if (!questionText) {
        questionText = questionDiv.textContent?.trim().split('\n')[0];
      }
      
      if (questionText && questionText.length > 0 && questionText.length < 200) {
        const fieldInput = questionDiv.querySelector('input, textarea, select');
        const cleanedLabel = cleanLabel(questionText.trim());
        console.log('[Chrome Form Fill] Found label via question div (raw):', questionText.trim());
        console.log('[Chrome Form Fill] Found label via question div (cleaned):', cleanedLabel);
        console.log('[Chrome Form Fill] Found field input inside container:', fieldInput);
        return { label: cleanedLabel, container: questionDiv, fieldInput };
      }
    }
    element = element.parentElement;
  }
  
  if (input.getAttribute('aria-label')) {
    const ariaLabel = input.getAttribute('aria-label');
    const cleanedLabel = cleanLabel(ariaLabel);
    console.log('[Chrome Form Fill] Found label via aria-label (raw):', ariaLabel);
    console.log('[Chrome Form Fill] Found label via aria-label (cleaned):', cleanedLabel);
    return { label: cleanedLabel, container: input.parentElement, fieldInput: input };
  }

  const associatedLabel = document.querySelector(`label[for="${input.id}"]`);
  if (associatedLabel) {
    const labelText = associatedLabel.textContent.trim();
    const cleanedLabel = cleanLabel(labelText);
    console.log('[Chrome Form Fill] Found label via associated label (raw):', labelText);
    console.log('[Chrome Form Fill] Found label via associated label (cleaned):', cleanedLabel);
    return { label: cleanedLabel, container: associatedLabel.parentElement, fieldInput: input };
  }

  const fallbackLabel = input.name || input.placeholder || 'Unknown Field';
  console.log('[Chrome Form Fill] Using fallback label:', fallbackLabel);
  return { label: fallbackLabel, container: input.parentElement, fieldInput: input };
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
