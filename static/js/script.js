// Owner: Member 3 (Frontend).
//
// STATUS: scaffold only. Responsibilities, for after design approval:
//
//   1. On page load, call GET /files and GET /storage-stats and render them.
//   2. On upload-form submit, POST multipart/form-data to /upload, then
//      refresh the table and stats.
//   3. Download button  -> window.location = /download/<encoded name>
//   4. Delete button    -> confirm() then POST /delete/<encoded name>,
//                          then refresh the table and stats.
//   5. Show errors from the JSON {"error": "..."} responses.
//
// Response shapes are documented in docs/architecture.md.

"use strict";
