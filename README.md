# Auto Capitalize

Makes your life easier by saving you a **Shift** keypress every time you type. Automatically capitalizes the first letter of every sentence and common proper nouns across all websites—including Google Search, Gmail, ChatGPT, Notion, Messenger, Instagram DMs and other social media—while smartly ignoring emails, URLs, and manual backspace overrides.

## Features
* **Smart Sentence Capitalization:** Capitalizes the first letter of a text field, a new line, and after sentence-ending punctuation (`.` `?` `!` `…`, plus their full-width versions), including closing quotes/brackets and opening quotes like `"hello`. Common abbreviations such as `e.g.` and `i.e.` are skipped.
* **Smart Words (Proper Nouns):** Fixes the casing of "I", countries, cities, languages, nationalities, days, months, popular brands and common names as you finish typing them (e.g. `united states` → `United States`, `youtube` → `YouTube`).
* **Works in Rich Editors:** Messenger, Instagram DMs, WhatsApp Web, Facebook comments and other Lexical/React-based editors are supported.
* **Single-Use Backspace Override:** Hit Backspace once on an auto-capitalized letter and retype it to keep it lowercase. Delete that letter again and capitalization switches back on. Backspace right after an auto-fixed word (like `Nepal`) restores exactly what you typed.
* **Email & URL Safe:** Detects email addresses (`@`) and website domains (`.com`, `.np`, `https://`, etc.) and keeps them lowercase.
* **Code-Editor Safe:** Skips password, email, URL and number fields as well as code editors (Monaco, CodeMirror, Ace).
* **1-Click On/Off Toggle:** Pause or resume auto-capitalization anytime directly from the toolbar popup.
* **100% Private & Lightweight:** Runs completely locally in your browser with zero tracking or external network requests.

## How to Install
1. Download the latest **`Auto-Capitalize-2.0.1.zip`** file from the [Releases](https://github.com/gunjankhadka008/Auto-capitalize-extension/releases) page and unzip it.
2. Open Chrome and navigate to `chrome://extensions`.
3. Toggle **Developer mode** ON in the top-right corner.
4. Click **Load unpacked** and select the unzipped folder. *(Keep the unzipped folder on your computer so Chrome can load it).*
5. Refresh any tabs that were already open so the extension can start working in them.

## Add Your Own Words
Want names or places that aren't in the built-in dictionary? Right-click the extension popup, choose **Inspect**, and run this in the console:

```js
chrome.storage.local.set({ customWords: ["Bhaktapur", "Anjali"] });
```

Words are matched case-insensitively and typed back in exactly the casing you provide.

## Changelog
### 2.0.1
* Added the extension icon.
* Popup links now point to this repository.

### 2.0.0
* Rebuilt the typing engine so it works in Messenger and Instagram DMs.
* Added smart capitalization for proper nouns, "I", and brands.
* Improved the Backspace override and applied it to every sentence trigger.
* Added support for more punctuation, quotes and abbreviations.
* Added a custom words list.

---

## Feedback, Bugs & Feature Requests
Found a bug, edge case, or have an idea to make **Auto Capitalize** even better? I'd love to hear from you!
* **Email:** [gunjankhadka8@gmail.com](mailto:gunjankhadka8@gmail.com)
* **GitHub Issues:** [Open an Issue](https://github.com/gunjankhadka008/Auto-capitalize-extension/issues)

---

## Connect & Follow
Follow my journey, projects, and updates:
* **LinkedIn:** [Gunjan Khadka](https://linkedin.com)
* **Instagram:** [@yvrj.khadka](https://instagram.com)

---

## Support the Developer (100% Free & Optional)
**Auto Capitalize** is—and will always remain—**100% free and open-source**. There are no paywalls, subscriptions, or expectations to pay anything. However, if it saves you time and you ever feel like buying me a coffee, any voluntary support is genuinely appreciated:

* **Supporters in Nepal (Fonepay / Rastriya Banijya Bank / eSewa / Khalti):**

  <img src="support-qr.png" alt="Support via QR" width="280" />