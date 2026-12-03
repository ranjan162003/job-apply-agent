// Injected into the page (and its frames) by the side panel when the user scans.
// It reads the page, marks each field, and fills fields only when the side panel asks.

import type { ApplyCopilotPageApi, FrameScan } from "../shared/fields";
import { extractFields, ID_ATTRIBUTE } from "./extract";
import { ensureBlocks } from "./blocks";
import { chooseOption, openAndListOptions } from "./dropdowns";
import { attachFile, fillFields } from "./fill";
import { detectSite, jobContext } from "./sites";

const VERSION = "0.3.1";
const HIGHLIGHT_CLASS = "apply-copilot-highlight";

function ensureHighlightStyle(doc: Document) {
  if (doc.getElementById("apply-copilot-style")) return;
  const style = doc.createElement("style");
  style.id = "apply-copilot-style";
  style.textContent = `.${HIGHLIGHT_CLASS} {
    outline: 3px solid #6366f1 !important;
    outline-offset: 3px !important;
    border-radius: 4px;
    transition: outline-color 0.3s ease;
  }`;
  doc.head.appendChild(style);
}

function scan(): FrameScan {
  const site = detectSite(location.hostname);
  return {
    url: location.href,
    site,
    job: jobContext(document, site, location.hostname),
    fields: extractFields(document),
  };
}

function highlight(fieldId: string): boolean {
  const target = document.querySelector<HTMLElement>(`[${ID_ATTRIBUTE}="${CSS.escape(fieldId)}"]`);
  if (!target) return false;
  // Hidden inputs (custom radios, file pickers): point at the visible wrapper instead.
  const visible = target.closest("label") ?? (target.offsetParent ? target : target.parentElement) ?? target;
  ensureHighlightStyle(document);
  visible.scrollIntoView({ block: "center", behavior: "smooth" });
  visible.classList.add(HIGHLIGHT_CLASS);
  window.setTimeout(() => visible.classList.remove(HIGHLIGHT_CLASS), 2200);
  return true;
}

// Injecting twice (a rescan) must not redefine anything.
if (!window.__applyCopilot || window.__applyCopilot.version !== VERSION) {
  const api: ApplyCopilotPageApi = {
    version: VERSION,
    scan,
    highlight,
    fill: (requests, overwrite) => fillFields(document, requests, overwrite),
    attachFile: (fieldId, base64, filename, mimeType) => attachFile(document, fieldId, base64, filename, mimeType),
    listOptions: (fieldId, searchText) => openAndListOptions(document, fieldId, searchText),
    chooseOption: (fieldId, optionText) => chooseOption(document, fieldId, optionText),
    ensureBlocks: (kind, wanted) => ensureBlocks(document, kind, wanted),
  };
  window.__applyCopilot = api;
}
