# Google Form Auto Fill - Chrome Extension

A Chrome extension that automatically fills Google forms with predetermined values.

## Installation Instructions

### Load the Extension in Chrome

1. **Enable Developer Mode**
   - Open Chrome and navigate to `chrome://extensions/`
   - Toggle the "Developer mode" switch in the top right corner

2. **Load the Extension**
   - Click the "Load unpacked" button
   - Navigate to and select this project folder (`claude_task_18`)
   - The extension should now appear in your extensions list

3. **Pin the Extension (Optional)**
   - Click the puzzle piece icon in Chrome's toolbar
   - Find "Google Form Auto Fill" and click the pin icon to keep it visible

### Usage

1. Navigate to any Google Form (`https://docs.google.com/forms/*`)
2. Click the extension icon in your toolbar
3. Use the popup interface to configure and trigger auto-fill functionality

### Files Overview

- `manifest.json` - Extension configuration and permissions
- `content.js` - Script that runs on Google Forms pages
- `popup.html` - Extension popup interface
- `popup.js` - Popup functionality
- `icon16.png`, `icon48.png`, `icon128.png` - Extension icons (if present)

### Permissions

This extension requires:
- `activeTab` - Access to the currently active tab
- `storage` - Store configuration data
- Host permission for `https://docs.google.com/*` - Access Google Forms

### Troubleshooting

- If the extension doesn't appear after loading, try refreshing the `chrome://extensions/` page
- Make sure all required icon files are present, or remove icon references from `manifest.json`
- Check the Chrome Developer Tools console for any error messages