# Azure Cloud File Storage System

A small web application that uploads, lists, downloads and deletes files in
**Azure Blob Storage**. Files never live on the local disk: the Flask server
is only a thin layer between the browser and the storage account.

Built as a 1–2 day cloud computing course project by a team of four.

```text
Browser  ->  Flask (app.py)  ->  services/blob_service.py  ->  Azure Blob Storage
```

No database. No React. No Docker. The blob list *is* the file index.

---

## Features

- Upload a file to the private container `files`
- List files with name, size and upload date
- Download a file through the Flask app
- Delete a file
- Storage statistics: number of files and total bytes used
- Filename sanitizing and automatic renaming of duplicates
- 20 MB upload limit (adjustable in `app.py`)

Deliberately **not** built: user accounts, sharing links, folders,
versioning, previews, thumbnails.

---

## Repository structure

```text
.
├── app.py                     # Flask app and routes (Member 2)
├── requirements.txt
├── .env.example               # template for local configuration
├── .gitignore
├── README.md
├── services/
│   ├── __init__.py
│   └── blob_service.py        # every Azure Blob Storage call (Member 2)
├── templates/
│   └── index.html             # single page (Member 3)
├── static/
│   ├── css/style.css
│   └── js/script.js
└── docs/
    ├── architecture.md        # diagrams, request flows, JSON contract
    └── team-responsibilities.md
```

> Current status: **scaffold**. The files, folders, contracts and docs exist;
> route and storage logic is implemented after the design is approved.

---

## Prerequisites

| Tool | Version |
|---|---|
| Python | 3.10 or newer |
| Git | any recent version |
| Azure subscription | free/trial account is enough |
| Browser | Chrome, Edge or Firefox |

On Windows, PowerShell is assumed below. macOS/Linux commands are shown where
they differ.

---

## 1. Azure setup (Member 1)

Do this once, before the team starts coding.

1. Sign in to <https://portal.azure.com>.
2. **Create a resource → Storage account**
   - Resource group: create `rg-cloudfiles-demo`
   - Storage account name: globally unique, lowercase, 3–24 chars
     (e.g. `stcloudfilesdemo01`)
   - Performance: **Standard**, Redundancy: **LRS** (cheapest)
   - Leave public network access enabled for the course
3. Open the storage account → **Data storage → Containers** →
   **+ Container**
   - Name: `files`
   - Public access level: **Private** (no anonymous access)
4. Open **Security + networking → Access keys** → copy the
   **Connection string** for `key1`.
5. Send that string to Member 2 privately (password manager, DM — not the
   group chat and never a commit).

Verify: **Storage browser → Blob containers → files** opens and is empty.

⚠️ Use a throwaway/trial subscription if possible, and delete the resource
group after the course if you are paying per use. Standard LRS storage for a
few dozen small files costs cents per month.

---

## 2. Clone and install (everyone)

```powershell
git clone https://github.com/<your-org>/azure-cloud-file-storage.git
cd azure-cloud-file-storage

python -m venv .venv
.\.venv\Scripts\Activate.ps1          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

If PowerShell blocks the activation script:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

---

## 3. Configure environment variables

```powershell
Copy-Item .env.example .env
```

Edit `.env` and fill in the real values:

```env
AZURE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;AccountName=...;AccountKey=...;EndpointSuffix=core.windows.net
AZURE_STORAGE_CONTAINER_NAME=files
```

`.env` is git-ignored. Never commit it, never paste the connection string into
an issue, a screenshot or the presentation. If a key leaks, rotate it in the
portal (*Access keys → Rotate*).

---

## 4. Run locally

```powershell
python app.py
```

Open <http://127.0.0.1:5000>. The server starts on port 5000 with Flask's
debug reloader; stop it with `Ctrl+C`.

Quick check without a browser:

```powershell
curl.exe http://127.0.0.1:5000/storage-stats
curl.exe -F "file=@README.md" http://127.0.0.1:5000/upload
curl.exe http://127.0.0.1:5000/files
```

---

## 5. HTTP API

| Method | Route | Purpose | Response |
|---|---|---|---|
| GET | `/` | The single-page UI | HTML |
| GET | `/files` | List blobs | JSON `{"files": [...]}` |
| POST | `/upload` | Upload (`multipart/form-data`, field `file`) | `201` + stored file |
| GET | `/download/<filename>` | Download a blob | file stream |
| POST | `/delete/<filename>` | Delete a blob | JSON message |
| GET | `/storage-stats` | File count + total bytes | JSON |

Exact JSON shapes are in [`docs/architecture.md`](docs/architecture.md) §5.
Errors always return `{"error": "..."}` with a 4xx/5xx status.

---

## 6. Git workflow

Small team, short timeline: protect `main`, work on short-lived branches,
merge through pull requests.

### Branch names

| Branch | Owner |
|---|---|
| `main` | protected; only merged PRs |
| `feature/azure-setup` | Member 1 (docs + `.env.example` only) |
| `feature/backend` | Member 2 |
| `feature/frontend` | Member 3 |
| `feature/testing-demo` | Member 4 |

### Daily loop

```powershell
git switch main
git pull
git switch -c feature/backend        # first time only
# ... edit files ...
git add .
git commit -m "feat(backend): add upload route"
git push -u origin feature/backend
```

Then open a pull request on GitHub. Rules:

1. Every PR needs one approving review (ask a teammate, not yourself).
2. Keep PRs small and single-purpose; do not mix CSS and backend changes.
3. Never commit `.env`, secrets, `__pycache__`, or `venv/`.
4. Pull `main` and merge it into your branch before asking for review, so
   conflicts are solved by the author:
   ```powershell
   git switch main && git pull
   git switch feature/backend
   git merge main
   ```
5. Commit messages: `feat:`, `fix:`, `docs:`, `style:`, `test:` + short
   description.
6. Only Member 4 merges into `main` after the test checklist passes, or the
   PR author merges with a teammate's approval.

### Initial repository setup (once)

```powershell
git init
git add .
git commit -m "chore: project scaffold"
git branch -M main
git remote add origin https://github.com/<your-org>/azure-cloud-file-storage.git
git push -u origin main
```

On GitHub: **Settings → Branches → Add branch protection rule** for `main`,
enable *Require a pull request before merging*.

### Integration order

1. Member 1 merges the Azure docs.
2. Member 2 merges the backend against the real storage account.
3. Member 3 merges the frontend; Members 2 and 3 fix the JSON contract
   together if anything mismatches.
4. Member 4 merges tests/demo notes and runs the full checklist on `main`.

---

## 7. Team

| Member | Role | Detail |
|---|---|---|
| 1 | Azure Infrastructure | Storage account, container, credentials |
| 2 | Backend | Flask routes + `blob_service.py` |
| 3 | Frontend | HTML, CSS, JS |
| 4 | Integration, Testing, Demo | Checklist, portal verification, presentation |

Full breakdown: [`docs/team-responsibilities.md`](docs/team-responsibilities.md).

---

## 8. Scalability demonstration

Azure Blob Storage scales on Azure's side; **our Flask app does not scale by
itself**. Say that out loud in the presentation — it is the point of the
exercise.

Demo script (5 minutes):

1. Clear the container. Show `/storage-stats` returns `file_count: 0`.
2. Upload 3 small files in the browser. Show them in the table and in
   **Azure Portal → Container `files`**. Note the size in the stats.
3. Upload ~20 more files with a short script:

   ```powershell
   for ($i = 1; $i -le 20; $i++) {
       $p = "$env:TEMP\demo-$i.txt"
       "demo file $i" | Out-File $p
       curl.exe -s -F "file=@$p" http://127.0.0.1:5000/upload | Out-Null
   }
   ```

4. Refresh the page: file count and total size grew. Refresh the portal too.
5. Explain: the storage account absorbed the files without anyone resizing a
   disk, provisioning a server, or changing configuration. Capacity, durability
   and throughput are managed by Azure.
6. Optional concurrency test with Locust (not part of `requirements.txt`):

   ```powershell
   pip install locust
   locust -f locustfile.py --host http://127.0.0.1:5000
   ```

   A minimal `locustfile.py`:

   ```python
   from locust import HttpUser, task

   class UploadUser(HttpUser):
       @task
       def list_files(self):
           self.client.get("/files")

       @task
       def stats(self):
           self.client.get("/storage-stats")
   ```

   Expect the **Flask development server** to be the bottleneck (single
   process, no worker pool, debug mode). That is exactly the distinction:
   storage scales horizontally, the app tier does not until it is deployed to
   a plan with multiple instances.
7. Close with the honest limitation: this deployment is a single small App
   Service instance; storage capacity is effectively unlimited for our use
   case, compute is not.

---

## 9. Deploy to Azure App Service (optional, if time permits)

Only attempted after everything works locally.

1. Create an **App Service** (Linux, Python 3.11, free F1 tier) in the same
   resource group.
2. Add Application Settings (Configuration → Application settings):
   `AZURE_STORAGE_CONNECTION_STRING` and `AZURE_STORAGE_CONTAINER_NAME`.
   Do not upload `.env`.
3. Set the startup command:
   `gunicorn --bind=0.0.0.0 --timeout 600 app:app`
4. Deploy with **Deployment Center → GitHub** (choose the repo and `main`),
   or from the CLI:
   ```powershell
   az webapp up --name <app-name> --resource-group rg-cloudfiles-demo --runtime "PYTHON:3.11"
   ```
5. Open the public URL and repeat the upload/download/delete checks.

The free F1 tier sleeps after inactivity; the first request may take ~30 s.

---

## 10. Troubleshooting

| Symptom | Cause / fix |
|---|---|
| `ModuleNotFoundError: azure` | Virtualenv not activated, or `pip install -r requirements.txt` not run |
| `ValueError: Connection string is required` | `.env` missing or `AZURE_STORAGE_CONNECTION_STRING` empty |
| `ResourceNotFoundError` on container | Container name typo, or Member 1 has not created `files` |
| `403` / `AuthenticationFailed` | Wrong key or expired connection string; copy it again from the portal |
| `413 Request Entity Too Large` | File above `MAX_CONTENT_LENGTH` (20 MB) |
| Upload button does nothing | Check the browser console; usually the form field is not named `file` |
| File appears twice with `(1)` | Duplicate handling working as intended |
| Stats show `--` | `/storage-stats` failed; check the Flask console output |

---

## 11. Constraints of this project

- Target: a working demo in 1–2 days, not production software.
- Single page, single Flask process, no authentication.
- The container is private; no direct browser-to-blob uploads.
- Scale demonstration is about **Azure Storage**, not auto-scaling compute.

---

## License

Course project — use freely for learning.
