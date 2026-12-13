# Team responsibilities

Four members, four independent workstreams, one shared integration contract.
Each member can work without waiting for the others as long as the
"Integration point" column is respected.

## Overview

| Member | Role | Owns | Main files |
|---|---|---|---|
| 1 | Azure Infrastructure | Storage account, container, credentials, Azure docs | `docs/architecture.md` (Azure parts), `.env.example` |
| 2 | Backend | Flask app + blob service | `app.py`, `services/blob_service.py` |
| 3 | Frontend | UI, styling, client-side calls | `templates/index.html`, `static/` |
| 4 | Integration, Testing & Demo | Test plan, verification in Azure, scalability demo, presentation | `README.md` (verification parts), demo notes |

---

## Member 1 — Azure Infrastructure

**Goal:** a working, private blob container and a connection string the
backend can use, available on day 1 so nobody is blocked.

Tasks
1. Create a resource group, e.g. `rg-cloudfiles-demo`.
2. Create a Storage account: Standard performance, LRS redundancy, the
   region closest to the team. Note the account name.
3. Create a container named `files` with **Private** access level.
4. Copy the connection string from *Access keys* and send it to Member 2
   through a private channel (not the group chat, not GitHub).
5. Open *Storage browser → Blob containers → files* and confirm it is empty
   and reachable.
6. Add the two variables to `.env.example` documentation and record the exact
   portal path used for each step.

Deliverable
- Azure Storage account + private `files` container.
- Credentials delivered to Member 2.
- A short "Azure setup" section (already drafted in the README) verified to
  match what you actually clicked.

Integration point
- Container name must be exactly `files` and match
  `AZURE_STORAGE_CONTAINER_NAME`.
- Do not enable public access, do not create SAS tokens, do not rotate keys
  after hand-off without telling Member 2.

Watch out for
- The free/trial subscription may restrict regions — pick an allowed one.
- Storage account names are globally unique, lowercase, 3–24 characters.

---

## Member 2 — Backend Development

**Goal:** the six Flask routes, backed by `services/blob_service.py`.

Tasks
1. Configure `app.py`: load `.env`, set `MAX_CONTENT_LENGTH`, render
   `index.html` on `/`.
2. Implement in `blob_service.py`:
   - one reusable `BlobServiceClient`;
   - `get_container()` — create the container if it does not exist;
   - `upload_file()` with filename sanitizing, duplicate suffixing, size check;
   - `list_files()` returning the JSON shape in `docs/architecture.md`;
   - `download_file()` streaming with the original filename;
   - `delete_file()`;
   - `get_storage_stats()`.
3. Implement the routes: `/`, `/files`, `/upload`, `/download/<filename>`,
   `/delete/<filename>`, `/storage-stats`.
4. Return JSON for the API routes and HTML only for `/`.
5. Handle errors: missing file, too large (413), not found (404), Azure
   failures (502) — always as `{"error": "..."}`.

Deliverable
- `python app.py` serves the page and all six routes work against the real
  storage account, testable with the browser or `curl`.

Integration point
- The JSON contract is fixed in `docs/architecture.md` §5. If it must change,
  tell Member 3 before changing it.
- The upload form field name is `file`.

Watch out for
- Never put SDK calls in `app.py`.
- Never log the connection string.
- `blob.last_modified` can be timezone-aware; convert with
  `.isoformat()` and let the frontend format it.

---

## Member 3 — Frontend Development

**Goal:** the file manager page, usable without reading the backend code.

Tasks
1. Finish `templates/index.html` — keep the ids already defined
   (`upload-form`, `file-input`, `upload-button`, `files-body`, `stat-count`,
   `stat-size`, `upload-message`).
2. Style `static/css/style.css`: readable table, clear primary button, error
   and empty states, usable at 1280px and on a phone.
3. Implement `static/js/script.js`:
   - `loadFiles()` and `loadStats()` on page load;
   - upload via `FormData` to `POST /upload`, then refresh both views;
   - download link per row using `encodeURIComponent(name)`;
   - delete with a `confirm()` dialog, then refresh;
   - disable the upload button while uploading, show progress text.
4. Escape file names when injecting them into the DOM (use
   `textContent` / `createElement`, not string concatenation with
   `innerHTML`) so a filename like `<img onerror=...>` cannot run code.
5. Empty state: "No files uploaded yet."

Deliverable
- A page that lists, uploads, downloads and deletes files against the real
  backend, plus a visible storage-stats area.

Integration point
- Consume exactly the endpoints and JSON shapes in `docs/architecture.md` §5.
  Do not invent new routes; request them from Member 2 instead.

Watch out for
- `{{ url_for(...) }}` is Jinja — it only works inside `templates/`, not in
  `static/js/script.js`.
- Percent signs and spaces in filenames: always `encodeURIComponent`.

---

## Member 4 — Integration, Testing and Cloud Demonstration

**Goal:** prove the system works, prove the files are really in Azure, and own
the presentation.

Tasks
1. Write a test checklist (happy path + edge cases) and run it against the
   integrated app after Members 2 and 3 merge.
2. Verify in the Azure Portal that every uploaded file appears in the `files`
   container with the expected size.
3. Edge cases to test:
   - upload with no file selected;
   - upload a file over the size limit;
   - upload two files with the same name (both kept, second renamed);
   - filename with spaces and unicode;
   - download and compare bytes/hash with the original;
   - delete, then confirm the blob is gone from the portal;
   - refresh the page — stats still correct.
4. Concurrency: 5–10 parallel uploads using a small Python script; optionally
   Locust with 10–20 users. Record response times and any failures.
5. Scalability demo (see README §"Scalability demonstration"): 1 file, then
   ~20 files, show container in portal, show stats growth.
6. Prepare the final presentation: architecture slide, live demo script,
   team roles, limitations, lessons learned.

Deliverable
- Test results (pass/fail per case) in the PR description or a `testing.md`
  note if needed.
- A rehearsed 5–8 minute demo.
- Clear statement of the difference between storage scalability and app
  compute scalability.

Integration point
- Files issues for Members 1–3 with reproduction steps; does not silently fix
  other people's code unless agreed.

Watch out for
- Do not upload confidential files for the demo.
- Delete the resource group after the course if the subscription is
  pay-as-you-go.

---

## Shared definition of done

- [ ] `pip install -r requirements.txt` works on a clean machine.
- [ ] `.env` is created from `.env.example`; `.env` is not in Git.
- [ ] Upload, list, download, delete and stats all work in the browser.
- [ ] Files are visible in the Azure Portal container `files`.
- [ ] No secrets in the repository or in the presentation screenshots.
- [ ] README instructions are accurate enough for a stranger to run the app.
