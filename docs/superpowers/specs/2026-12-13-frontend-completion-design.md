# Frontend Completion Design

**Date:** 2026-12-13
**Status:** Approved in conversation ("go ahead")
**Scope:** `templates/index.html`, `static/css/style.css`, `static/js/script.js`

## Intent

The three frontend files are scaffold stubs: the HTML is a bare skeleton, the
CSS says "replace these rules with your own styling", and the JS contains only
a TODO list. Finish them so the page performs the five behaviours the scaffold
promises, against the JSON contract already fixed in
`docs/architecture.md` section 5, and looks presentable for the course demo.

## Goals

- Load and render the file list and storage stats on page load.
- Upload a file, refresh the table and stats, keep the button disabled while
  the request is in flight.
- Download through an encoded `/download/<name>` link.
- Delete after an explicit confirmation, then refresh.
- Show every server `{"error": ...}` and network failure as readable text.
- A finished Azure-blue card UI that works at 360 px width.
- An empty state and a loading state that explain themselves.

## Non-goals

- No backend, Azure, or `services/blob_service.py` changes.
- No changes to the six route paths, query/body shapes, or field name `file`.
- No new runtime dependencies; `requirements.txt` stays as it is.
- No login, sharing, folders, previews, pagination, drag-and-drop, or dark-mode
  toggle beyond `prefers-color-scheme`.
- No framework, bundler, or build step.

## Constraints

- Element ids and `name="file"` are the integration contract with Member 2 and
  must keep working: `file-input`, `upload-form`, `upload-button`,
  `upload-message`, `stat-count`, `stat-size`, `files-table`, `files-body`,
  `files-message`.
- Server strings (file names, error text) are untrusted: render with
  `textContent`/DOM nodes, never string-built `innerHTML`.
- File names are URL-encoded with `encodeURIComponent` in download links.
- The page must not require the backend to exist to render: load failures show
  a message, not an unhandled rejection.

## Approaches considered

1. **Wire the JS only, leave CSS untouched** — smallest diff, but the CSS is
   explicitly a placeholder and the result would look unfinished at the demo.
2. **Finish the existing Azure-blue look** — chosen. Keeps the team's palette
   and card layout, adds the missing states and responsive behaviour.
3. **Bold visual redesign** — rejected. More time than the 1-2 day project
   allows, and it would diverge from what the other members have seen.

## Design

### Markup

Keep the current card order (header, upload, stats, files). Add:

- A styled file picker: hidden `input[type=file]`, a `<label>` acting as the
  button, and a `#file-name` span showing the chosen name or "No file chosen".
- Stats as two `.stat` tiles with `.stat-value` (`#stat-count`, `#stat-size`)
  and `.stat-label`.
- A `.table-wrap` around the table for narrow screens.
- An empty/loading row `.empty-row` with `colspan="4"` inside `#files-body`.
- `aria-live="polite"` on the two message paragraphs.

### Styles

- Keep the CSS variables and Azure blue; add surface, danger and success
  colours plus a `prefers-color-scheme: dark` block.
- Primary button, ghost download button, danger delete button; hover,
  `:focus-visible` ring, and disabled states.
- `.message--error` / `.message--success` colours; muted empty row.
- Responsive: stats grid collapses, upload form stacks under 640 px, table
  scrolls inside `.table-wrap` instead of widening the page.
- Respect `prefers-reduced-motion` for transitions.

### JavaScript

Single `"use strict"` IIFE, no globals.

- `requestJSON(url, options)` → parsed JSON; throws `Error` carrying the
  server's `error` field or `"Request failed (HTTP <status>)."`.
- `refreshAll()` → `loadFiles()` + `loadStats()` in parallel.
- `renderFiles(files)` → one `<tr>` per file: name, `size_human`, formatted
  `last_modified`, action cell.
- `formatDate(iso)` → `toLocaleString` medium date + short time; `"—"` when
  the value cannot be parsed.
- `setMessage(el, text, kind)` → sets text and `.message--success` /
  `.message--error`; clears previous kind.
- Upload: `FormData` with field `file`, disabled button + "Uploading…",
  success message from the response, refresh, clear the picker.
- Delete: `confirm('Delete "<name>"? This cannot be undone.')`, POST, refresh,
  per-row button disabled while in flight.
- Message copy is fixed so tests can assert it: empty state "No files yet.
  Upload your first file above."; network failure "Could not reach the
  server. Check your connection and try again."; list failure "Could not load
  files."

## Left to the builder

Exact spacing, type scale, colour shades, helper function names, and the
throwaway test harness internals (a local mock server plus Playwright specs
kept outside the repository; nothing test-related is committed because the
project has no test stack).

## Verification

Playwright against a temporary mock Flask app that renders the real template
and serves the real static files, with API responses stubbed per test:
rendering, empty state, name escaping, upload success and failure, delete
confirmation, encoded download link, 360 px overflow, and message colours.
