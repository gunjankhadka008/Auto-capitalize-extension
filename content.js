let isExtensionEnabled = true;

// Read initial On/Off state from Chrome storage
if (typeof chrome !== "undefined" && chrome.storage) {
  chrome.storage.local.get({ enabled: true }, (data) => {
    isExtensionEnabled = data.enabled;
  });

  // Update immediately across all open tabs when user flips the popup switch
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.enabled) {
      isExtensionEnabled = changes.enabled.newValue;
    }
  });
}
let isInternalEdit = false;
const ignoredPositions = new WeakMap();
const justBackspacedZero = new WeakSet();

function isEmailOrUrlField(target) {
  if (!target || target.tagName !== "INPUT") return false;

  const type = (target.type || "").toLowerCase();
  if (["email", "url", "password", "username"].includes(type)) return true;

  const attrs = [
    target.name,
    target.id,
    target.placeholder,
    target.getAttribute("autocomplete"),
    target.getAttribute("aria-label")
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return /\b(email|e-mail|username|user_name|userid|login|website|url|domain)\b/.test(attrs);
}

function getIgnoredSet(element) {
  let set = ignoredPositions.get(element);
  if (!set) {
    set = new Set();
    ignoredPositions.set(element, set);
  }
  return set;
}

// Track Backspace/Delete as a single-use override at the deleted character's index
document.addEventListener("keydown", (event) => {
  if (!isExtensionEnabled || isInternalEdit) return;

  if (event.key === "Backspace" || event.key === "Delete") {
    const target = event.composedPath ? event.composedPath()[0] : event.target;
    if (!target) return;

    const editableRoot = target.isContentEditable ? target : target.closest?.('[contenteditable="true"]');
    const activeEl = editableRoot || target;
    const ignored = getIgnoredSet(activeEl);

    if (typeof target.selectionStart === "number") {
      const deletedIdx = event.key === "Backspace" ? target.selectionStart - 1 : target.selectionStart;
      if (deletedIdx >= 0) {
        ignored.add(deletedIdx);
        if (deletedIdx === 0) justBackspacedZero.add(activeEl);
      }
    } else if (editableRoot) {
      const sel = window.getSelection();
      if (sel && sel.rangeCount) {
        const offset = sel.getRangeAt(0).startOffset;
        const deletedIdx = event.key === "Backspace" ? offset - 1 : offset;
        if (deletedIdx >= 0) {
          ignored.add(deletedIdx);
          if (deletedIdx === 0) justBackspacedZero.add(editableRoot);
        }
      }
    }
  }
}, true);

function transformText(text, cursorIndex, ignoredSet) {
  // Rule A: Auto-revert to lowercase if user just typed '@' for an email
  const emailRevert = text.replace(
    /(^|\s)([A-Z][a-zA-Z0-9._%+-]*@)$/,
    (_, prefix, emailStart) => prefix + emailStart.toLowerCase()
  );
  if (emailRevert !== text) return emailRevert;

  // Rule B: Auto-revert URLs/domains typed without spaces
  const urlRevert = text.replace(
    /(^|\s)((?:https?:\/\/|www\.)\S*|[A-Z][a-z0-9-]+\.(?:com|org|net|io|np|edu|gov|co|dev|app|ai))$/i,
    (_, prefix, domain) => prefix + domain.toLowerCase()
  );
  if (urlRevert !== text) return urlRevert;

  // Single-use Backspace Override: skip capitalization ONCE, then immediately re-arm!
  const charIndex = cursorIndex - 1;
  if (ignoredSet && ignoredSet.has(charIndex)) {
    ignoredSet.delete(charIndex);
    return text;
  }

  // Rule C: Capitalize very first letter of field/line (ignoring leading spaces)
  text = text.replace(/^(\s*)([a-z])$/, (_, space, letter) => space + letter.toUpperCase());

  // Rule D: Capitalize after . ! ? followed by space(s)
  text = text.replace(
  /([.!?…]+["')\]”’]?[\s\u00A0]+)([a-z])$/,
  (_, punctuation, letter) => punctuation + letter.toUpperCase()
);

  // Rule E: Capitalize after a newline inside multiline textareas
  text = text.replace(/(\n\s*)([a-z])$/, (_, newline, letter) => newline + letter.toUpperCase());

  return text;
}

document.addEventListener("input", (event) => {
  if (isInternalEdit) return;

  const target = event.composedPath ? event.composedPath()[0] : event.target;
  if (!target) return;

  if (isEmailOrUrlField(target)) return;

  // Case 1: Standard <input> and <textarea>
  if (
    target.tagName === "TEXTAREA" ||
    (target.tagName === "INPUT" && /^(text|search|tel|)$/i.test(target.type))
  ) {
    const start = target.selectionStart;
    const end = target.selectionEnd;

    if (target.value.length === 0) {
      if (!justBackspacedZero.has(target)) {
        ignoredPositions.delete(target);
      }
      justBackspacedZero.delete(target);
      return;
    }

    if (start === end && start >= 1) {
      const text = target.value;
      const beforeCursor = text.slice(0, start);
      const ignored = getIgnoredSet(target);
      const updatedBefore = transformText(beforeCursor, start, ignored);

      if (updatedBefore !== beforeCursor) {
        isInternalEdit = true;
        target.setRangeText(updatedBefore, 0, start, "end");
        target.dispatchEvent(new Event("input", { bubbles: true }));
        isInternalEdit = false;
      }
    }
    return;
  }

  // Case 2: Rich-text / contentEditable editors (ChatGPT, Gmail, Notion, etc.)
  const editableRoot = target.isContentEditable ? target : target.closest?.('[contenteditable="true"]');
  if (editableRoot) {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    const node = range.startContainer;

    if (node.nodeType === Node.TEXT_NODE) {
      const offset = range.startOffset;
      const text = node.textContent;
      const beforeCursor = text.slice(0, offset);
      const ignored = getIgnoredSet(editableRoot);
      const updatedBefore = transformText(beforeCursor, offset, ignored);

      if (updatedBefore !== beforeCursor) {
        isInternalEdit = true;

        let diffStart = 0;
        while (diffStart < beforeCursor.length && beforeCursor[diffStart] === updatedBefore[diffStart]) {
          diffStart++;
        }

        const replaceRange = document.createRange();
        replaceRange.setStart(node, diffStart);
        replaceRange.setEnd(node, offset);
        replaceRange.deleteContents();

        const replacementNode = document.createTextNode(updatedBefore.slice(diffStart));
        replaceRange.insertNode(replacementNode);

        const newRange = document.createRange();
        newRange.setStartAfter(replacementNode);
        newRange.collapse(true);
        selection.removeAllRanges();
        selection.addRange(newRange);

        editableRoot.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
        isInternalEdit = false;
      }
    }
  }
}, true);
