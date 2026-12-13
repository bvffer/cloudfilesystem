// Owner: Member 3 (Frontend).
// Talks to the routes documented in docs/architecture.md section 5.

"use strict";

(() => {
    const els = {
        form: document.getElementById("upload-form"),
        input: document.getElementById("file-input"),
        fileName: document.getElementById("file-name"),
        uploadButton: document.getElementById("upload-button"),
        uploadMessage: document.getElementById("upload-message"),
        filesBody: document.getElementById("files-body"),
        filesMessage: document.getElementById("files-message"),
        statCount: document.getElementById("stat-count"),
        statSize: document.getElementById("stat-size"),
    };

    const NETWORK_ERROR = "Could not reach the server. Check your connection and try again.";
    const EMPTY_FILES = "No files yet. Upload your first file above.";
    const NO_FILE_CHOSEN = "No file chosen";
    let uploading = false;

    async function requestJSON(url, options) {
        let response;
        try {
            response = await fetch(url, options);
        } catch {
            throw new Error(NETWORK_ERROR);
        }

        let data = null;
        try {
            data = await response.json();
        } catch {
            // A proxy or a crash can return HTML instead of JSON.
        }

        if (!response.ok) {
            throw new Error((data && data.error) || `Request failed (HTTP ${response.status}).`);
        }
        return data;
    }

    function setMessage(element, text, kind) {
        element.textContent = text;
        element.classList.toggle("message--error", kind === "error");
        element.classList.toggle("message--success", kind === "success");
    }

    function formatDate(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) {
            return "—";
        }
        return date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    }

    function cell(text, className) {
        const td = document.createElement("td");
        td.className = className;
        td.textContent = text;
        return td;
    }

    function createRow(file) {
        const row = document.createElement("tr");

        const actions = document.createElement("td");
        actions.className = "file-actions";

        const download = document.createElement("a");
        download.className = "btn btn--download";
        download.href = `/download/${encodeURIComponent(file.name)}`;
        download.textContent = "Download";

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "btn btn--delete";
        remove.textContent = "Delete";
        remove.addEventListener("click", () => deleteFile(file.name, remove));

        actions.append(download, remove);
        row.append(
            cell(file.name, "file-name"),
            cell(file.size_human || `${file.size} B`, "file-size"),
            cell(formatDate(file.last_modified), "file-date"),
            actions
        );
        return row;
    }

    function renderEmptyRow(text) {
        const row = document.createElement("tr");
        row.className = "empty-row";
        const td = document.createElement("td");
        td.colSpan = 4;
        td.textContent = text;
        row.append(td);
        els.filesBody.replaceChildren(row);
    }

    function renderFiles(files) {
        els.filesBody.replaceChildren();

        if (!files.length) {
            renderEmptyRow(EMPTY_FILES);
            return;
        }

        els.filesBody.append(...files.map(createRow));
    }

    async function loadFiles() {
        try {
            const data = await requestJSON("/files");
            renderFiles(data.files || []);
        } catch (error) {
            renderEmptyRow("Could not load files.");
            setMessage(els.filesMessage, error.message, "error");
        }
    }

    async function loadStats() {
        try {
            const data = await requestJSON("/storage-stats");
            els.statCount.textContent = String(data.file_count ?? "—");
            els.statSize.textContent = data.total_human || "—";
        } catch {
            els.statCount.textContent = "—";
            els.statSize.textContent = "—";
        }
    }

    function refreshAll() {
        return Promise.all([loadFiles(), loadStats()]);
    }

    async function uploadFile(event) {
        event.preventDefault();
        if (uploading) {
            return;
        }

        const file = els.input.files[0];
        if (!file) {
            setMessage(els.uploadMessage, "No file selected.", "error");
            return;
        }

        uploading = true;
        els.uploadButton.disabled = true;
        els.uploadButton.textContent = "Uploading…";
        setMessage(els.uploadMessage, "", "");

        try {
            const body = new FormData();
            body.append("file", file);
            const data = await requestJSON("/upload", { method: "POST", body });
            setMessage(els.uploadMessage, (data && data.message) || "File uploaded.", "success");
            els.input.value = "";
            els.fileName.textContent = NO_FILE_CHOSEN;
            await refreshAll();
        } catch (error) {
            setMessage(els.uploadMessage, error.message, "error");
        } finally {
            uploading = false;
            els.uploadButton.disabled = false;
            els.uploadButton.textContent = "Upload";
        }
    }

    async function deleteFile(name, button) {
        if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) {
            return;
        }

        button.disabled = true;
        try {
            const data = await requestJSON(`/delete/${encodeURIComponent(name)}`, {
                method: "POST",
            });
            setMessage(els.filesMessage, (data && data.message) || "File deleted.", "success");
            await refreshAll();
        } catch (error) {
            setMessage(els.filesMessage, error.message, "error");
            button.disabled = false;
        }
    }

    function init() {
        els.form.addEventListener("submit", uploadFile);
        els.input.addEventListener("change", () => {
            els.fileName.textContent = els.input.files[0] ? els.input.files[0].name : NO_FILE_CHOSEN;
        });
        refreshAll();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
