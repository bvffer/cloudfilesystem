"""Flask entry point for the Azure Cloud File Storage System.

Owner: Member 2 (Backend).

STATUS: scaffold only. The routes below are documented but intentionally not
implemented yet -- implementation starts after the design is approved.

Route map (implemented in Member 2's branch):
    GET  /                      -> render templates/index.html
    GET  /files                 -> JSON list of blobs
    POST /upload                -> store an uploaded file in Azure Blob Storage
    GET  /download/<filename>   -> stream a blob back to the browser
    POST /delete/<filename>     -> delete a blob
    GET  /storage-stats         -> JSON: file count + total bytes

All Azure calls belong in services/blob_service.py, never in this file.
See docs/architecture.md for the JSON contract shared with the frontend.
"""

from dotenv import load_dotenv
from flask import Flask, render_template

load_dotenv()

app = Flask(__name__)


@app.get("/")
def index():
    return render_template("index.html")


# TODO(Member 2): app.config["MAX_CONTENT_LENGTH"] = 20 * 1024 * 1024
# TODO(Member 2): register the remaining five routes listed in the module docstring.


if __name__ == "__main__":
    app.run(debug=True)
