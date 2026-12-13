"""All Azure Blob Storage operations live here.

Owner: Member 2 (Backend), in close collaboration with Member 1 (Azure setup).

STATUS: scaffold only. Functions are listed as TODOs so the integration
contract with app.py is visible; bodies are written after design approval.

Functions the Flask routes will call:

    get_container()                    -> ContainerClient (creates it if missing)
    upload_file(file_storage)          -> dict describing the stored blob
    list_files()                       -> list[dict] (name, size, last_modified)
    download_file(blob_name)           -> (downloaded bytes/stream, content type)
    delete_file(blob_name)             -> None
    get_storage_stats()                -> dict (file_count, total_bytes)

Rules:
  * The container stays private; files are streamed through Flask, never
    exposed with a public URL or a SAS token in the first version.
  * Blob names are sanitized (no path separators, no leading dots) and made
    unique so two uploads called "report.pdf" cannot overwrite each other.
  * Credentials come only from environment variables (see .env.example).
"""

import os

from azure.storage.blob import BlobServiceClient

CONNECTION_STRING = os.getenv("AZURE_STORAGE_CONNECTION_STRING")
CONTAINER_NAME = os.getenv("AZURE_STORAGE_CONTAINER_NAME", "files")

# TODO(Member 2): build a single BlobServiceClient and reuse it.
# TODO(Member 2): implement the functions listed in the module docstring.
