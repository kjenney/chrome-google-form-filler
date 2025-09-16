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
            console.log(`[Chrome Form Fill] -> Found option, trying Google Forms jsaction approach:`, option);

            // Method: Try to work with Google Forms' jsaction system
            setTimeout(() => {
              const currentOption = document.querySelector(`[data-value="${valueToFill}"]`);

              if (currentOption) {
                console.log(`[Chrome Form Fill] -> Working with current option:`, currentOption);

                // Try to trigger Google Forms' internal selection by manipulating the form state directly
                // This mimics what Google Forms does internally when an option is selected

                // Step 1: Set the option as selected in the DOM
                document.querySelectorAll('[role="option"]').forEach(opt => {
                  opt.setAttribute('aria-selected', 'false');
                });
                currentOption.setAttribute('aria-selected', 'true');

                // Step 2: Update the dropdown display to show the selected value
                const dropdownDisplay = dropdown.querySelector('.vRMGwf') || dropdown;
                if (dropdownDisplay) {
                  dropdownDisplay.textContent = valueToFill;
                  console.log(`[Chrome Form Fill] -> Updated dropdown display text`);
                }

                // Step 3: Set the dropdown as collapsed
                dropdown.setAttribute('aria-expanded', 'false');

                // Step 4: Try to find and set the underlying form input value
                const container = dropdown.closest('[role="listitem"]');
                const hiddenInput = container?.querySelector('input[type="hidden"]') ||
                                  container?.querySelector('input') ||
                                  container?.querySelector('[name]');

                if (hiddenInput) {
                  hiddenInput.value = valueToFill;
                  console.log(`[Chrome Form Fill] -> Set hidden input value:`, hiddenInput);
                }

                // Step 5: Trigger change events on the container and all relevant elements
                const elementsToTrigger = [currentOption, dropdown, container, hiddenInput].filter(el => el);

                elementsToTrigger.forEach(element => {
                  ['input', 'change', 'blur', 'focusout'].forEach(eventType => {
                    element.dispatchEvent(new Event(eventType, { bubbles: true }));
                  });
                });

                console.log(`[Chrome Form Fill] -> Triggered events on ${elementsToTrigger.length} elements`);

                // Step 6: Click outside to ensure the dropdown closes
                setTimeout(() => {
                  document.body.click();

                  // Final verification
                  setTimeout(() => {
                    const verified = dropdown.querySelector('[aria-selected="true"]');
                    const expanded = dropdown.getAttribute('aria-expanded') === 'true';
                    const displayText = dropdown.textContent?.includes(valueToFill);

                    console.log(`[Chrome Form Fill] -> Final state:`);
                    console.log(`[Chrome Form Fill] -> Selected option: ${verified?.textContent?.trim()}`);
                    console.log(`[Chrome Form Fill] -> Dropdown expanded: ${expanded}`);
                    console.log(`[Chrome Form Fill] -> Display shows value: ${displayText}`);

                    if (verified?.textContent?.trim() === valueToFill && !expanded) {
                      console.log(`[Chrome Form Fill] -> SUCCESS: Manual selection appears complete`);

                      // Additional step: Try to trigger Google Forms' internal validation
                      console.log(`[Chrome Form Fill] -> Attempting to trigger form validation`);

                      // Look for validation elements and clear errors
                      const errorElements = container?.querySelectorAll('[role="alert"], .freebirdFormviewerViewItemsItemErrorMessage');
                      if (errorElements) {
                        errorElements.forEach(error => {
                          error.style.display = 'none';
                          error.textContent = '';
                        });
                        console.log(`[Chrome Form Fill] -> Cleared ${errorElements.length} error elements`);
                      }

                      // Try to find and trigger Google Forms' validation function
                      const form = dropdown.closest('form') || document.querySelector('form');
                      if (form) {
                        // Dispatch a form validation event
                        form.dispatchEvent(new Event('checkValidity', { bubbles: true }));
                        form.dispatchEvent(new Event('validate', { bubbles: true }));
                        console.log(`[Chrome Form Fill] -> Triggered form validation events`);
                      }

                      // Try to update Google Forms' internal state by triggering more specific events
                      const dataParams = container?.getAttribute('data-params');
                      if (dataParams) {
                        console.log(`[Chrome Form Fill] -> Found data-params: ${dataParams}`);

                        // Trigger a custom event that might clear the validation error
                        container.dispatchEvent(new CustomEvent('gform-value-changed', {
                          bubbles: true,
                          detail: { value: valueToFill }
                        }));
                      }

                      // Final attempt: Try to simulate tab navigation away from the field
                      setTimeout(() => {
                        dropdown.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
                        container.dispatchEvent(new Event('focusout', { bubbles: true }));
                        console.log(`[Chrome Form Fill] -> Simulated tab navigation to trigger validation`);
                      }, 100);

                    } else {
                      console.log(`[Chrome Form Fill] -> Manual approach may not have worked fully`);
                    }
                  }, 200);
                }, 100);

              } else {
                console.log(`[Chrome Form Fill] -> Could not find current option`);
              }
            }, 400);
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
      // Try multiple ways to find the actual question text, prioritizing real content
      let questionText = null;

      // Method 1: Look for the question title element
      questionText = questionDiv.querySelector('.freebirdFormviewerViewItemsItemItemTitle')?.textContent ||
                    questionDiv.querySelector('.exportLabel')?.textContent;

      // Method 2: If we have aria-labelledby, resolve the IDs to actual text
      if (!questionText) {
        const ariaLabelledBy = questionDiv.querySelector('[aria-labelledby]')?.getAttribute('aria-labelledby');
        if (ariaLabelledBy) {
          const labelIds = ariaLabelledBy.split(' ');
          const labelTexts = labelIds.map(id => {
            const element = document.getElementById(id);
            return element?.textContent?.trim();
          }).filter(text => text && text !== 'Required question' && !text.includes('Choose'));

          if (labelTexts.length > 0) {
            questionText = labelTexts.join(' ');
            console.log(`[Chrome Form Fill] -> Resolved aria-labelledby "${ariaLabelledBy}" to text: "${questionText}"`);
          }
        }
      }

      // Method 3: Look for any element with meaningful text content
      if (!questionText) {
        const meaningfulElement = Array.from(questionDiv.querySelectorAll('*')).find(el => {
          const text = el.textContent?.trim();
          return text &&
                 text !== 'Required question' &&
                 !text.includes('Choose') &&
                 !text.includes('*') &&
                 text.length > 2 &&
                 text.length < 100 &&
                 el.children.length === 0; // Prefer leaf nodes
        });
        if (meaningfulElement) {
          questionText = meaningfulElement.textContent;
          console.log(`[Chrome Form Fill] -> Found meaningful text: "${questionText}"`);
        }
      }

      // Method 4: Try aria-label attribute
      if (!questionText) {
        questionText = questionDiv.querySelector('[aria-label]')?.getAttribute('aria-label');
      }

      // Method 5: Last resort - parse the full text content
      if (!questionText) {
        const fullText = questionDiv.textContent?.trim();
        if (fullText) {
          // Try to extract the first meaningful line that's not "Required question"
          const lines = fullText.split('\n').map(line => line.trim()).filter(line =>
            line &&
            line !== 'Required question' &&
            !line.includes('Choose') &&
            line.length > 2
          );
          if (lines.length > 0) {
            questionText = lines[0];
            console.log(`[Chrome Form Fill] -> Extracted from full text: "${questionText}"`);
          }
        }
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
