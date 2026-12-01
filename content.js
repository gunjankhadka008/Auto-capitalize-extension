(() => {
  "use strict";

  // ───────────────────────── Settings you can tweak ─────────────────────────
  const CONFIG = {
    smartWords: true,              // proper nouns: Nepal, Monday, I, YouTube ...
    backspaceRunMs: 400,           // backspaces closer together than this = "deleting a run", not a single override
    overrideTtlMs: 20000,          // an armed/kept override expires after this long
    wordUndoMs: 6000,              // Backspace right after an auto-fixed word restores what you typed
    respectAutocapitalizeOff: false // true = skip fields that have autocapitalize="off"
  };

  // ───────────────────────── Global state ─────────────────────────
  let enabled = true;
  let internal = false;            // true while WE are inserting text (ignore our own events)
  let customDict = new Map();
  const BASE_DICT = globalThis.AUTOCAP_DICT instanceof Map ? globalThis.AUTOCAP_DICT : new Map();
  const states = new WeakMap();    // per editable: { override, wordFix, suppress, lastBackspace }

  function setCustomWords(list) {
    customDict = new Map(
      (Array.isArray(list) ? list : [])
        .filter((w) => typeof w === "string" && w.trim())
        .map((w) => [w.trim().toLowerCase(), w.trim()])
    );
  }

  if (typeof chrome !== "undefined" && chrome.storage) {
    chrome.storage.local.get({ enabled: true, customWords: [] }, (d) => {
      enabled = Boolean(d.enabled);
      setCustomWords(d.customWords);
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.enabled) enabled = Boolean(changes.enabled.newValue);
      if (changes.customWords) setCustomWords(changes.customWords.newValue);
    });
  }

  const lookup = (key) => customDict.get(key) || (CONFIG.smartWords ? BASE_DICT.get(key) : undefined);

  function stateOf(root) {
    let s = states.get(root);
    if (!s) {
      s = {};
      states.set(root, s);
    }
    return s;
  }

  // ───────────────────────── Finding the editable ─────────────────────────
  function realTarget(event) {
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    const t = path[0] || event.target;
    return t instanceof Element ? t : null;
  }

  function editableRoot(el) {
    if (!el) return null;
    if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") return el;
    if (!el.isContentEditable) return null;
    let r = el;
    while (r.parentElement && r.parentElement.isContentEditable) r = r.parentElement;
    return r;
  }

  const CODE_SELECTORS =
    ".monaco-editor,.CodeMirror,.cm-editor,.ace_editor,.view-lines,pre,code,[data-mode-id],.jp-InputArea-editor";

  function isExcluded(el) {
    if (el.tagName === "INPUT") {
      const type = (el.type || "text").toLowerCase();
      if (!/^(text|search|tel|)$/.test(type)) return true; // email, url, password, number, date ...

      let immediateLabel = "";
      if (el.id) {
        const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl) immediateLabel = lbl.textContent || "";
      }
      if (!immediateLabel && el.parentElement) {
        const lbl = el.parentElement.querySelector("label");
        if (lbl && lbl.textContent && lbl.textContent.length < 40) immediateLabel = lbl.textContent;
      }
      const attrs = [
        el.name, el.id, el.placeholder,
        el.getAttribute("autocomplete"), el.getAttribute("aria-label"), immediateLabel
      ].filter(Boolean).join(" ").toLowerCase();
      if (/\b(email|e-mail|username|user_name|userid|user id|login|password|passcode|website|url|domain)\b/.test(attrs)) {
        return true;
      }
    }
    if (CONFIG.respectAutocapitalizeOff) {
      const ac = (el.getAttribute("autocapitalize") || "").toLowerCase();
      if (ac === "off" || ac === "none") return true;
    }
    return Boolean(el.closest && el.closest(CODE_SELECTORS));
  }

  // ───────────────────────── Caret context ─────────────────────────
  const BLOCK_TAGS = new Set([
    "P", "DIV", "LI", "UL", "OL", "H1", "H2", "H3", "H4", "H5", "H6",
    "BLOCKQUOTE", "PRE", "TD", "TH", "TR", "SECTION", "ARTICLE"
  ]);

  function blockOf(node, root) {
    let n = node.nodeType === 1 ? node : node.parentElement;
    while (n && n !== root && !BLOCK_TAGS.has(n.tagName)) n = n.parentElement;
    return n || root;
  }

  function flatten(node) {
    let out = "";
    const walk = (n) => {
      if (n.nodeType === 3) { out += n.nodeValue; return; }
      if (n.nodeType !== 1 && n.nodeType !== 11) return;
      if (n.nodeName === "BR") { out += "\n"; return; }
      if (n.nodeType === 1 && BLOCK_TAGS.has(n.nodeName) && out && !out.endsWith("\n")) out += "\n";
      n.childNodes.forEach(walk);
    };
    walk(node);
    return out.replace(/[\u200B\uFEFF]/g, "");
  }

  /* ctx = {
       root   – the input/textarea/contenteditable host
       scope  – the input itself, or the current paragraph (block) for rich editors
       before – text from start of scope to the caret (selection start)
       local  – text before the caret inside the same text node / input value
       collapsed
       select(fromLocal) – selects [fromLocal, caret) in "local" coordinates
     } */
  function getCtx(target) {
    const root = editableRoot(target);
    if (!root || isExcluded(root)) return null;

    if (root.tagName === "TEXTAREA" || root.tagName === "INPUT") {
      const s = root.selectionStart;
      const e = root.selectionEnd;
      if (typeof s !== "number") return null;
      const before = root.value.slice(0, s);
      return {
        root, scope: root, before, local: before, collapsed: s === e,
        select(from) { root.setSelectionRange(from, s); }
      };
    }

    const rn = root.getRootNode();
    const sel = (rn && typeof rn.getSelection === "function" && rn.getSelection()) || window.getSelection();
    if (!sel || !sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    if (!root.contains(range.startContainer)) return null;

    const node = range.startContainer;
    const off = range.startOffset;
    const block = blockOf(node, root);
    const r = document.createRange();
    r.selectNodeContents(block);
    r.setEnd(node, off);
    const before = flatten(r.cloneContents());
    const isText = node.nodeType === Node.TEXT_NODE;

    return {
      root, scope: block, before, sel, collapsed: range.collapsed,
      local: isText ? node.data.slice(0, off) : "",
      select(from) {
        const rr = document.createRange();
        rr.setStart(node, from);
        rr.setEnd(node, off);
        sel.removeAllRanges();
        sel.addRange(rr);
      }
    };
  }

  // ───────────────────────── Inserting text ─────────────────────────
  function exec(ctx, text) {
    let ok = false;
    internal = true;
    try { ok = document.execCommand("insertText", false, text); } catch (_) { ok = false; }
    internal = false;
    if (ok) return;

    // Fallback if a site blocks execCommand
    internal = true;
    try {
      const el = ctx.root;
      if (typeof el.setRangeText === "function") {
        el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
        el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
      } else if (ctx.sel && ctx.sel.rangeCount) {
        const rr = ctx.sel.getRangeAt(0);
        rr.deleteContents();
        const t = document.createTextNode(text);
        rr.insertNode(t);
        rr.setStartAfter(t);
        rr.collapse(true);
        ctx.sel.removeAllRanges();
        ctx.sel.addRange(rr);
        el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
      }
    } finally {
      internal = false;
    }
  }

  function replaceTail(ctx, fromLocal, text) {
    ctx.select(fromLocal);
    exec(ctx, text);
  }

  const swallow = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };

  // ───────────────────────── Rule: where does a sentence start? ─────────────────────────
  // Triggers: start of field / new line / after . ! ? … (and 。！？) + optional closing quotes/brackets + space.
  // Opening quotes/brackets directly before the caret are ignored:  "hello  →  "Hello
  const ABBREVIATIONS = new Set(["e.g.", "i.e.", "vs.", "a.m.", "p.m.", "approx."]);

  function atSentenceStart(before) {
    before = before.slice(-300);
    const b = before.replace(/["'“‘«(\[{¿¡*_]+$/, "");
    if (!b || /^[\s\u00A0]*$/.test(b)) return true;                 // start of field / block
    if (/\n[ \t\u00A0]*$/.test(b)) return true;                      // new line
    if (!/[.!?…。！？]["'”’»)\]}*_]*[\s\u00A0]+$/.test(b)) return false;
    const last = (b.match(/(\S+)[\s\u00A0]+$/) || [])[1] || "";
    return !ABBREVIATIONS.has(last.toLowerCase());
  }

  // ───────────────────────── Rule: emails / URLs stay lowercase ─────────────────────────
  const TLDS = "com|org|net|io|np|edu|gov|co|dev|app|ai|info|xyz";
  const RE_URL = /^(?:https?:\/\/|www\.)/i;
  const RE_DOMAIN = new RegExp(`^[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.(?:${TLDS})$`, "i");
  const looksLikeUrlOrEmail = (t) => t.includes("@") || RE_URL.test(t) || RE_DOMAIN.test(t);

  // ───────────────────────── Rule: smart words (proper nouns) ─────────────────────────
  const DELIM = /^[\s.,!?;:)\]}"”’'…\-—\/]$/;
  const isCapOnly = (w) => w === w.toLowerCase() || w === w[0].toUpperCase() + w.slice(1).toLowerCase();

  function findWordFix(local, ch) {
    if (!local) return null;
    const tail = local.slice(-80);
    const m = tail.match(/(?:[A-Za-z]+[ \u00A0]){0,3}[A-Za-z]+$/);
    if (!m) return null;
    const words = m[0].split(/[ \u00A0]/);

    for (let n = Math.min(words.length, 4); n >= 1; n--) {
      const typedLen = words.slice(-n).join(" ").length;
      const from = local.length - typedLen;
      const typed = local.slice(from);
      const key = typed.toLowerCase().replace(/\u00A0/g, " ");
      const proper = lookup(key);
      if (!proper) continue;

      const prev = from > 0 ? local[from - 1] : "";
      if (prev && !/[\s\u00A0(\[{"“‘'\/\-—,;:]/.test(prev)) continue;       // part of a bigger token (email, #tag, a.b ...)
      if (key === "i" && !/^[\s'’,?!;:)]$/.test(ch)) continue;                // keep "i.e." and "i-" alone
      if (typed.replace(/\u00A0/g, " ") === proper) continue;                // already correct
      if (!typed.split(/[ \u00A0]/).every(isCapOnly)) continue;              // user typed their own mixed case → respect it

      return { from, typed, proper, key };
    }
    return null;
  }

  // ───────────────────────── Typing: beforeinput ─────────────────────────
  document.addEventListener("beforeinput", (e) => {
    if (!enabled || internal || e.isComposing || !e.isTrusted) return;
    if (e.inputType !== "insertText") return;
    const ch = e.data;
    if (typeof ch !== "string" || [...ch].length !== 1) return;

    const target = realTarget(e);
    const ctx = target && getCtx(target);
    if (!ctx) return;

    const st = stateOf(ctx.root);
    const now = Date.now();
    const caret = ctx.before.length;
    const isLowerLetter = /^\p{Ll}$/u.test(ch);

    st.wordFix = null;
    if (st.suppress && !DELIM.test(ch)) st.suppress = null;

    let ov = st.override;
    if (ov && (ov.scope !== ctx.scope || now - ov.time > CONFIG.overrideTtlMs)) ov = st.override = null;

    // 1) Backspace override: user erased an auto-capital, now retypes the letter → keep it lowercase this once
    if (ov && ov.mode === "armed") {
      if (ov.pos === caret && isLowerLetter) {
        st.override = { mode: "kept", pos: caret, ch, scope: ctx.scope, time: now };
        return; // let the browser type the lowercase letter normally
      }
      st.override = null; // anything else cancels it
    }

    // 2) Emails / URLs: undo an automatic capital on the first letter of the token
    if (ctx.collapsed) {
      const tailText = ctx.local.slice(-200);
      const tok = (tailText.match(/\S*$/) || [""])[0];
      if (tok && tok.length < 200 && tok[0] !== tok[0].toLowerCase() && looksLikeUrlOrEmail(tok + ch)) {
        swallow(e);
        replaceTail(ctx, ctx.local.length - tok.length, tok[0].toLowerCase() + tok.slice(1) + ch);
        return;
      }
    }

    // 3) Smart words: when a word/phrase is finished (space or punctuation), fix its casing
    if (ctx.collapsed && CONFIG.smartWords && DELIM.test(ch)) {
      const fix = findWordFix(ctx.local, ch);
      if (fix) {
        if (st.suppress && st.suppress.scope === ctx.scope && st.suppress.pos === caret && st.suppress.word === fix.key) {
          st.suppress = null; // user undid this fix a moment ago → leave it as typed
        } else {
          swallow(e);
          const inserted = fix.proper + ch;
          replaceTail(ctx, fix.from, inserted);
          st.wordFix = {
            scope: ctx.scope, original: fix.typed, inserted, time: now,
            caret: caret - fix.typed.length + inserted.length
          };
          return;
        }
      }
    }

    // 4) Sentence capitalisation
    if (isLowerLetter && atSentenceStart(ctx.before)) {
      const up = ch.toUpperCase();
      if ([...up].length === 1 && up !== ch) {
        swallow(e);
        exec(ctx, up);
      }
    }
  }, true);

  // ───────────────────────── Backspace & Enter: keydown ─────────────────────────
  document.addEventListener("keydown", (e) => {
    if (!enabled || internal || e.isComposing || !e.isTrusted) return;
    if (e.key !== "Backspace" && e.key !== "Enter") return;

    const target = realTarget(e);
    const ctx = target && getCtx(target);
    if (!ctx) return;

    const st = stateOf(ctx.root);
    const now = Date.now();

    // Enter: finish the last word before the line break / send (e.g. "i live in nepal⏎")
    if (e.key === "Enter") {
      st.override = null;
      st.wordFix = null;
      if (ctx.collapsed && CONFIG.smartWords) {
        const fix = findWordFix(ctx.local, "\n");
        if (fix) replaceTail(ctx, fix.from, fix.proper);
      }
      return;
    }

    // Backspace
    const lastBs = st.lastBackspace || 0;
    st.lastBackspace = now;

    if (e.ctrlKey || e.altKey || e.metaKey || !ctx.collapsed) {
      st.override = null;
      st.wordFix = null;
      return;
    }

    const caret = ctx.before.length;
    const norm = (s) => s.replace(/\u00A0/g, " ");

    // (a) Backspace straight after a smart-word fix → restore what the user typed
    const wf = st.wordFix;
    if (wf && wf.scope === ctx.scope && wf.caret === caret && now - wf.time < CONFIG.wordUndoMs &&
        norm(ctx.local).endsWith(norm(wf.inserted))) {
      swallow(e);
      replaceTail(ctx, ctx.local.length - wf.inserted.length, wf.original);
      st.wordFix = null;
      st.suppress = {
        scope: ctx.scope,
        pos: caret - wf.inserted.length + wf.original.length,
        word: norm(wf.original).toLowerCase()
      };
      return;
    }
    st.wordFix = null;

    let ov = st.override;
    if (ov && (ov.scope !== ctx.scope || now - ov.time > CONFIG.overrideTtlMs)) ov = st.override = null;

    // (b) User deletes the letter they deliberately kept lowercase → they changed their mind: capitals are back on
    if (ov && ov.mode === "kept") {
      if (ov.pos === caret - 1 && ctx.before[caret - 1] === ov.ch) st.override = null;
      return;
    }

    // (c) A second Backspace while "armed" → the first one was probably an accident: capitals are back on
    if (ov && ov.mode === "armed") st.override = null;

    // (d) A single, isolated Backspace on a capital letter that sits at a sentence start → arm the override.
    //     Fast repeated Backspaces (deleting a whole word/sentence) don't count.
    const isRun = now - lastBs < CONFIG.backspaceRunMs;
    if (!isRun && caret >= 1) {
      const prev = ctx.before[caret - 1];
      if (/^\p{Lu}$/u.test(prev) && atSentenceStart(ctx.before.slice(0, caret - 1))) {
        st.override = { mode: "armed", pos: caret - 1, scope: ctx.scope, time: now };
      }
    }
  }, true);
})();