let isInternalEdit = false;

function capitalizeText(text) {
  // 1. Capitalize the very first letter of a field or new paragraph/line
  text = text.replace(/^(\s*)([a-z])/, (_, space, letter) => space + letter.toUpperCase());

  // 2. Capitalize after a full stop (.), exclamation (!), or question mark (?) + space(s)
  text = text.replace(/([.!?]\s+)([a-z])$/, (_, punctuation, letter) => punctuation + letter.toUpperCase());

  // 3. Capitalize after a newline character inside multiline textareas
  text = text.replace(/(\n\s*)([a-z])$/, (_, newline, letter) => newline + letter.toUpperCase());

  return text;
}

document.addEventListener("input", (event) => {
  if (isInternalEdit) return;

  // Use composedPath()[0] to catch inputs even inside Shadow DOM components
  const target = event.composedPath ? event.composedPath()[0] : event.target;
  if (!target) return;

  // Case A: Standard <input> and <textarea> elements
  if (
    target.tagName === "TEXTAREA" ||
    (target.tagName === "INPUT" && /^(text|search|url|email|tel|)$/i.test(target.type))
  ) {
    const start = target.selectionStart;
    const end = target.selectionEnd;

    if (start === end && start >= 1) {
      const text = target.value;
      const beforeCursor = text.slice(0, start);
      const updatedBefore = capitalizeText(beforeCursor);

      if (updatedBefore !== beforeCursor) {
        isInternalEdit = true;
        // setRangeText updates only the changed character without breaking React state
        target.setRangeText(updatedBefore, 0, start, "end");
        target.dispatchEvent(new Event("input", { bubbles: true }));
        isInternalEdit = false;
      }
    }
    return;
  }

  // Case B: Rich-text / contentEditable editors (ChatGPT, Gmail, Notion, WhatsApp, Docs)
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
      const updatedBefore = capitalizeText(beforeCursor);

      if (updatedBefore !== beforeCursor) {
        isInternalEdit = true;

        // Replace just the single lowercase character right before the cursor
        const charRange = document.createRange();
        charRange.setStart(node, offset - 1);
        charRange.setEnd(node, offset);
        charRange.deleteContents();

        const capitalizedChar = document.createTextNode(updatedBefore.slice(-1));
        charRange.insertNode(capitalizedChar);

        // Move cursor cleanly after the newly inserted uppercase letter
        const newRange = document.createRange();
        newRange.setStartAfter(capitalizedChar);
        newRange.collapse(true);
        selection.removeAllRanges();
        selection.addRange(newRange);

        // Notify frameworks (ProseMirror / React) that content changed
        editableRoot.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
        isInternalEdit = false;
      }
    }
  }
}, true);
