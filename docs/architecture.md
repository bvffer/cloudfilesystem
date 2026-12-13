# Architecture

## 1. One-sentence summary

A browser talks to a small Flask app; the Flask app is the only thing that
talks to Azure Blob Storage, using the official Python SDK and a connection
string kept in environment variables.

```text
+-------------------+        HTTP         +----------------------+   HTTPS (SDK)   +---------------------------+
|  Browser          | ------------------> |  Flask app (app.py)  | --------------> |  Azure Storage Account    |
|  HTML/CSS/JS      | <------------------ |  routes + templates  | <-------------- |  private container: files |
+-------------------+                     +----------------------+                 +---------------------------+
                                                   |
                                                   v
                                       services/blob_service.py
                                       (all SDK calls live here)
```

## 2. Components

| Layer | Files | Responsibility |
|---|---|---|
| UI | `templates/index.html`, `static/css/style.css`, `static/js/script.js` | Upload form, file table, stats, error messages |
| Routes | `app.py` | Validate the request, call the service layer, return HTML or JSON |
| Storage service | `services/blob_service.py` | One place for every Azure Blob Storage call |
| Azure | Storage account + container `files` (private) | Durable object storage for the uploaded files |

There is no database. The blob list itself is the file index: names, sizes
and last-modified timestamps all come from Azure.

## 3. Request flows

**Upload** — `POST /upload` (multipart form, field name `file`)

1. Browser sends the file.
2. Flask checks that a file was provided and that it is within the size limit
   (`MAX_CONTENT_LENGTH`, 20 MB proposed).
3. `blob_service.upload_file()` sanitizes the name, makes it unique if needed,
   and uploads with `overwrite=False`.
4. Response: `201` plus the stored file object; the UI refreshes the table.

**List** — `GET /files`

`blob_service.list_files()` walks `container.list_blobs()` and returns name,
size and last-modified time for each blob. No pagination in v1 (the demo has
tens of files, not millions).

**Download** — `GET /download/<filename>`

The blob is streamed back through Flask with
`Content-Disposition: attachment`. The container stays private, so no public
URL or SAS token is handed out.

**Delete** — `POST /delete/<filename>`

`container.delete_blob(name)`. A missing blob returns `404` with a JSON error,
which the UI shows instead of crashing.

**Stats** — `GET /storage-stats`

`blob_service.get_storage_stats()` sums `blob.size` over the listing and
returns the count plus total bytes. This is a demo-scale operation: it costs
one list call per page load.

## 4. Environment configuration

| Variable | Example | Used by |
|---|---|---|
| `AZURE_STORAGE_CONNECTION_STRING` | `DefaultEndpointsProtocol=https;AccountName=...` | `blob_service.py` |
| `AZURE_STORAGE_CONTAINER_NAME` | `files` | `blob_service.py` |

Loaded with `python-dotenv` from a local `.env` file. In Azure App Service
the same two values are set as Application Settings. `.env` is in
`.gitignore`; only `.env.example` is committed.

## 5. HTTP / JSON contract (frontend ↔ backend)

This is the integration point between Member 2 and Member 3. It is fixed
before either side writes code so both can work in parallel.

```jsonc
// GET /files
{
  "files": [
    {
      "name": "report.pdf",          // blob name, already unique
      "size": 184320,                // bytes
      "size_human": "180.0 KB",      // formatted server-side
      "last_modified": "2026-12-13T09:31:12+00:00",
      "download_url": "/download/report.pdf"
    }
  ]
}

// GET /storage-stats
{
  "file_count": 3,
  "total_bytes": 552960,
  "total_human": "540.0 KB"
}

// POST /upload -> 201
{
  "message": "report.pdf uploaded",
  "file": { /* same object shape as in /files */ }
}

// POST /delete/<name> -> 200
{ "message": "report.pdf deleted" }

// Any error -> 4xx/5xx
{ "error": "No file selected." }
```

Blob names are always URL-encoded by the frontend when building links
(`encodeURIComponent`) and decoded by Flask automatically.

## 6. Validation and safety rules

- **Filenames**: take `os.path.basename()` of the client-supplied name,
  replace anything outside `[A-Za-z0-9._ -]`, reject empty results and names
  starting with `.`.
- **Duplicates**: if the blob already exists, append ` (1)`, ` (2)`, ...
  before the extension. Two students uploading `notes.txt` must not silently
  destroy each other's file.
- **Size**: Flask rejects bodies over `MAX_CONTENT_LENGTH` with `413`.
  The UI shows a readable message.
- **Secrets**: connection string only in `.env` / App Service settings. Never
  in JS, never in the repo, never in a screenshot for the presentation.
- **Container**: private (`Private` access level). Downloads always go
  through Flask.

## 7. What this architecture deliberately does not do

- No database, no users, no login — the course goal is object storage.
- No background jobs, no thumbnails, no file versioning.
- No direct browser-to-blob upload (SAS) — that would hide the storage layer
  behind CORS configuration we do not need for a 2-day project.
- No horizontal app scaling. The Flask app runs as a single instance; only
  the *storage* is cloud-scalable. See the scalability section of the README.

## 8. Integration points at a glance

| From | To | Artifact |
|---|---|---|
| Member 1 | Member 2 | Storage account + container `files` + connection string, shared privately |
| Member 1 | Member 4 | Access to the Azure Portal for the demo |
| Member 2 | Member 3 | The JSON contract in section 5, plus the six routes in `app.py` |
| Member 3 | Member 2 | HTML element ids and form field name (`file`), already in the skeleton |
| Member 4 | Everyone | Bug reports in GitHub issues, test checklist, demo script |
