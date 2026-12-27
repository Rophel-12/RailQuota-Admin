<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#171b3e">

<title>RailQuota | Admin</title>

<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"></script>

<style>
[hidden] { display:none !important; }

:root {
    --navy:#171b3e;
    --purple:#7469c9;
    --light:#f4f3fb;
    --border:#e2e3ed;
    --text:#252744;
    --muted:#777b91;
    --white:#fff;
}

* {
    box-sizing:border-box;
    margin:0;
    padding:0;
}

body {
    font-family:Arial,sans-serif;
    background:#f5f6fa;
    color:var(--text);
}

button,input,select {
    font:inherit;
}

button {
    cursor:pointer;
}

.login-screen {
    min-height:100vh;
    display:flex;
    justify-content:center;
    align-items:center;
    padding:20px;
}

.login-card {
    background:white;
    width:100%;
    max-width:420px;
    padding:38px;
    border-radius:18px;
    box-shadow:0 12px 45px #171b3e12;
}

.admin-logo,.small-logo {
    background:var(--navy);
    color:white;
    display:flex;
    align-items:center;
    justify-content:center;
    font-weight:bold;
    border-radius:12px;
}

.admin-logo {
    width:55px;
    height:55px;
    font-size:27px;
    margin-bottom:20px;
}

.login-card h1 {
    color:var(--navy);
    margin-bottom:7px;
}

.subtitle {
    color:var(--muted);
    margin-bottom:28px;
}

.input-group,.form-group {
    margin-bottom:20px;
}

label {
    display:block;
    font-size:13px;
    font-weight:600;
    margin-bottom:9px;
}

input,select {
    width:100%;
    padding:12px;
    border:1px solid var(--border);
    border-radius:8px;
    background:white;
    outline:none;
}

input:focus,select:focus {
    border-color:var(--purple);
}

.primary-button,.secondary-button,.logout-button {
    border:0;
    border-radius:8px;
    padding:12px 19px;
    font-weight:600;
}

.primary-button {
    background:var(--navy);
    color:white;
}

.primary-button:hover {
    background:#292e60;
}

.secondary-button {
    background:#e9e7fa;
    color:var(--navy);
}

.logout-button {
    background:#fff0f0;
    color:#b33d4c;
}

button:disabled {
    opacity:.45;
    cursor:not-allowed;
}

.login-card button {
    width:100%;
}

.secure-note {
    margin-top:22px;
    color:var(--muted);
    font-size:12px;
    text-align:center;
}

.dashboard {
    min-height:100vh;
}

.dashboard-header {
    background:var(--navy);
    color:white;
    padding:17px 5%;
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:15px;
    flex-wrap:wrap;
}

.header-brand,.header-right {
    display:flex;
    align-items:center;
    gap:13px;
}

.small-logo {
    width:43px;
    height:43px;
    background:white;
    color:var(--navy);
    font-size:22px;
}

.header-brand h2 {
    font-size:19px;
}

.header-brand span {
    font-size:12px;
    color:#c5c9e2;
}

.admin-status {
    font-size:12px;
    color:#c8e9d3;
}

.dashboard-main {
    width:92%;
    max-width:1200px;
    margin:35px auto;
}

.welcome-section {
    margin-bottom:28px;
}

.eyebrow {
    font-size:11px;
    font-weight:bold;
    letter-spacing:1.5px;
    color:var(--purple);
    margin-bottom:10px;
}

.welcome-section h1 {
    font-size:30px;
    color:var(--navy);
    margin-bottom:9px;
}

.welcome-section p:last-child {
    color:var(--muted);
    font-size:14px;
}

.panel {
    background:white;
    border:1px solid var(--border);
    border-radius:13px;
    padding:25px;
    margin-bottom:24px;
    box-shadow:0 4px 18px #171b3e06;
}

.panel-heading {
    display:flex;
    justify-content:space-between;
    align-items:center;
    gap:15px;
    flex-wrap:wrap;
    margin-bottom:24px;
}

.panel-heading h2 {
    color:var(--navy);
    font-size:21px;
}

.panel-description {
    font-size:13px;
    color:var(--muted);
    margin-top:8px;
    line-height:1.6;
}

.upload-panel form {
    max-width:750px;
}

.file-upload-area {
    background:#fafaff;
    border:2px dashed #d5d1ef;
    border-radius:12px;
    padding:30px 20px;
    text-align:center;
    transition:.2s;
}

.file-upload-area.drag-over {
    background:#efedff;
    border-color:var(--purple);
}

.upload-icon {
    font-size:35px;
    color:var(--purple);
    margin-bottom:12px;
}

.file-upload-area h3 {
    font-size:16px;
    margin-bottom:8px;
}

.file-upload-area p {
    color:var(--muted);
    font-size:13px;
    margin-bottom:12px;
}

.file-formats {
    display:block;
    color:var(--purple);
    font-weight:bold;
    font-size:12px;
    margin-bottom:18px;
}

#fileInput {
    display:none;
}

.browse-button {
    display:inline-block;
    padding:11px 23px;
    background:#e8e3ff;
    color:#25264f;
    border:1px solid #d5cef5;
    border-radius:30px;
    font-size:13px;
    font-weight:600;
    cursor:pointer;
}

.browse-button:hover {
    background:#d9d1ff;
}

.selected-file {
    margin-top:15px;
    font-weight:600;
    color:var(--navy) !important;
    overflow-wrap:anywhere;
}

.message {
    margin-top:13px;
    font-size:13px;
    line-height:1.6;
}

.message.success { color:#23834e; }
.message.error { color:#c03939; }

.workbook-summary {
    padding:14px;
    border-radius:9px;
    background:var(--light);
    font-size:13px;
    line-height:1.7;
    margin-bottom:17px;
}

.workbook-toolbar {
    background:var(--navy);
    color:white;
    padding:15px;
    border-radius:9px 9px 0 0;
    display:flex;
    justify-content:space-between;
    align-items:center;
    gap:12px;
    flex-wrap:wrap;
}

.workbook-toolbar button {
    background:white;
    color:var(--navy);
    border:0;
    border-radius:6px;
    padding:9px 12px;
    font-size:12px;
    font-weight:600;
}

#workbookInfo {
    font-size:12px;
    margin-top:5px;
    color:#c9cce1;
}

.sheet-tabs {
    display:flex;
    gap:7px;
    padding:12px;
    background:#f0f0f8;
    border:1px solid var(--border);
    overflow-x:auto;
}

.sheet-tabs button {
    padding:9px 14px;
    border:1px solid var(--border);
    background:white;
    border-radius:6px;
    white-space:nowrap;
    color:var(--navy);
}

.sheet-tabs button.active {
    background:var(--navy);
    color:white;
}

.grid-actions {
    display:flex;
    flex-wrap:wrap;
    gap:8px;
    padding:12px;
    border:1px solid var(--border);
    border-top:0;
}

.grid-actions input {
    flex:1;
    min-width:160px;
    padding:9px;
}

.grid-actions button {
    background:#e9ecf8;
    color:var(--navy);
    border:0;
    border-radius:6px;
    padding:9px 12px;
    font-size:12px;
    font-weight:600;
}

.grid-actions .danger {
    background:#fff0f0;
    color:#c03939;
}

.formula-bar {
    display:flex;
    gap:10px;
    align-items:center;
    padding:12px;
    border:1px solid var(--border);
    border-top:0;
}

.formula-bar strong {
    min-width:45px;
    color:var(--navy);
}

.spreadsheet-container {
    width:100%;
    max-height:600px;
    overflow:auto;
    background:white;
    border:1px solid var(--border);
}

.spreadsheet {
    border-collapse:collapse;
    width:max-content;
    min-width:100%;
    font-size:13px;
}

.spreadsheet th,.spreadsheet td {
    min-width:105px;
    height:34px;
    padding:7px 9px;
    border:1px solid #dfe1e9;
    text-align:left;
    white-space:pre-wrap;
}

.spreadsheet thead th {
    position:sticky;
    top:0;
    background:#e9ecf5;
    z-index:3;
    text-align:center;
}

.spreadsheet .row-number {
    position:sticky;
    left:0;
    z-index:2;
    min-width:43px;
    background:#f0f1f6;
    text-align:center;
    color:#73778b;
}

.spreadsheet thead .row-number {
    z-index:4;
}

.spreadsheet td {
    cursor:cell;
}

.spreadsheet td.selected {
    outline:2px solid #5267c9;
    outline-offset:-2px;
    background:#f4f6ff;
}

.sheet-empty {
    text-align:center;
    padding:45px;
    color:var(--muted);
}

.editor-status {
    padding:11px;
    background:#f7f8fb;
    border:1px solid var(--border);
    border-top:0;
    font-size:12px;
    color:var(--muted);
}

.preview-actions {
    display:flex;
    justify-content:flex-end;
    gap:10px;
    flex-wrap:wrap;
    margin-top:20px;
}

.dataset-list {
    display:grid;
    grid-template-columns:repeat(auto-fit,minmax(230px,1fr));
    gap:13px;
}

.dataset-card {
    border:1px solid var(--border);
    border-radius:9px;
    padding:16px;
    overflow-wrap:anywhere;
}

.dataset-card h3 {
    color:var(--navy);
    font-size:15px;
    margin-bottom:9px;
}

.dataset-card p {
    font-size:12px;
    color:var(--muted);
    margin-top:7px;
}

.dataset-status {
    display:inline-block;
    padding:5px 9px;
    margin-top:10px;
    border-radius:20px;
    background:#eee;
    font-size:11px;
    font-weight:bold;
}

.dataset-status.published {
    color:#21804a;
    background:#e6f6eb;
}

.dataset-status.archived {
    color:#777;
    background:#eee;
}

.dataset-status.draft {
    color:#947019;
    background:#fff5d9;
}

.loading-text {
    color:var(--muted);
    font-size:13px;
}

.dashboard-footer {
    text-align:center;
    padding:25px;
    color:var(--muted);
    font-size:12px;
}

@media(max-width:600px) {
    .dashboard-main {
        width:94%;
        margin:22px auto;
    }

    .panel {
        padding:17px;
    }

    .welcome-section h1 {
        font-size:25px;
    }

    .grid-actions button {
        flex:1;
    }

    .preview-actions button {
        flex:1;
    }

    .login-card {
        padding:27px;
    }
}
</style>
</head>

<body>

<section class="login-screen" id="loginScreen">
    <div class="login-card">
        <div class="admin-logo">R</div>
        <h1>RailQuota</h1>
        <p class="subtitle">Administrator Access</p>

        <form id="loginForm">
            <div class="input-group">
                <label for="adminEmail">Email Address</label>
                <input type="email" id="adminEmail"
                    placeholder="Enter admin email" required>
            </div>

            <div class="input-group">
                <label for="adminPassword">Password</label>
                <input type="password" id="adminPassword"
                    placeholder="Enter password" required>
            </div>

            <button class="primary-button" id="loginButton">
                Sign In
            </button>

            <p id="loginMessage" class="message"></p>
        </form>

        <p class="secure-note">
            Restricted access · Authorised administrators only
        </p>
    </div>
</section>


<div class="dashboard" id="dashboard" hidden>

<header class="dashboard-header">
    <div class="header-brand">
        <div class="small-logo">R</div>
        <div>
            <h2>RailQuota</h2>
            <span>Administration Panel</span>
        </div>
    </div>

    <div class="header-right">
        <span class="admin-status">● Administrator</span>
        <button class="logout-button" id="logoutButton">
            Log Out
        </button>
    </div>
</header>


<main class="dashboard-main">

<section class="welcome-section">
    <p class="eyebrow">CONTROL CENTRE</p>
    <h1>Manage Railway Data</h1>
    <p>Upload, review and publish emergency quota datasets.</p>
</section>


<section class="panel">

    <div class="panel-heading">
        <div>
            <p class="eyebrow">DATA MANAGEMENT</p>
            <h2>Upload Excel Dataset</h2>
            <p class="panel-description">
                Upload the latest Excel workbook for a division.
            </p>
        </div>
    </div>

    <form id="uploadForm">

        <div class="form-group">
            <label for="zoneSelect">Select Zone</label>
            <select id="zoneSelect" required>
                <option value="">Choose a zone</option>
                <option value="NCR">North Central Railway (NCR)</option>
                <option value="WCR">West Central Railway (WCR)</option>
            </select>
        </div>

        <div class="form-group">
            <label for="divisionSelect">Select Division</label>
            <select id="divisionSelect" required disabled>
                <option value="">Select a zone first</option>
            </select>
        </div>

        <div class="form-group">
            <label>Excel Workbook</label>

            <div class="file-upload-area" id="fileDropArea">
                <div class="upload-icon">↑</div>
                <h3>Upload your railway data</h3>
                <p>Drag and drop your Excel file here or browse your device.</p>
                <span class="file-formats">XLSX · XLS</span>

                <input type="file" id="fileInput"
                    accept=".xlsx,.xls">

                <label for="fileInput" class="browse-button">
                    Browse Files
                </label>

                <p id="selectedFileName" class="selected-file">
                    No file selected
                </p>
            </div>
        </div>

        <button type="submit" id="uploadButton"
            class="primary-button" disabled>
            Upload & Process Workbook
        </button>

        <p id="uploadMessage" class="message"></p>

    </form>
</section>


<section class="panel" id="previewPanel" hidden>

    <div class="panel-heading">
        <div>
            <p class="eyebrow">REVIEW & CORRECT</p>
            <h2>Workbook Editor</h2>
            <p class="panel-description">
                Edit your spreadsheet before saving or publishing.
            </p>
        </div>
    </div>

    <div class="workbook-summary" id="previewSummary"></div>

    <div class="workbook-toolbar">
        <div>
            <strong id="workbookName">Workbook</strong>
            <div id="workbookInfo"></div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button id="addSheetButton" type="button">+ Add Sheet</button>
            <button id="downloadWorkbookButton" type="button">
                Download Excel
            </button>
        </div>
    </div>

    <div class="sheet-tabs" id="sheetTabs"></div>

    <div class="grid-actions">
        <input type="search" id="gridSearch"
            placeholder="Search worksheet...">

        <button id="addRowButton" type="button">+ Add Row</button>
        <button id="addColumnButton" type="button">+ Add Column</button>
        <button id="deleteRowButton" class="danger" type="button">
            Delete Row
        </button>
        <button id="deleteColumnButton" class="danger" type="button">
            Delete Column
        </button>
    </div>

    <div class="formula-bar">
        <strong id="selectedCellAddress">—</strong>
        <input type="text" id="cellValueInput"
            placeholder="Select a cell to edit...">
    </div>

    <div class="spreadsheet-container" id="spreadsheetContainer">
        <div class="sheet-empty">Your workbook will appear here.</div>
    </div>

    <div class="editor-status" id="editorStatus">
        Ready.
    </div>

    <p class="panel-description" style="margin-top:15px">
        The original Excel file is retained in Supabase.
        Review all values before publishing.
    </p>

    <div class="preview-actions">
        <button class="secondary-button" id="cancelPreviewButton"
            type="button">Cancel</button>

        <button class="secondary-button" id="saveDraftButton"
            type="button">Save Draft</button>

        <button class="primary-button" id="publishButton"
            type="button" disabled>Publish Dataset</button>
    </div>

    <p id="publishMessage" class="message"></p>

</section>


<section class="panel">
    <div class="panel-heading">
        <div>
            <p class="eyebrow">DATABASE</p>
            <h2>Current Datasets</h2>
            <p class="panel-description">
                Currently published datasets.
            </p>
        </div>

        <button class="secondary-button" id="refreshDatasetsButton">
            Refresh
        </button>
    </div>

    <div id="currentDatasets" class="dataset-list">
        <p class="loading-text">Loading...</p>
    </div>
</section>


<section class="panel">
    <div class="panel-heading">
        <div>
            <p class="eyebrow">ARCHIVE</p>
            <h2>Upload History</h2>
            <p class="panel-description">
                Previously uploaded and archived datasets.
            </p>
        </div>
    </div>

    <div id="uploadHistory" class="dataset-list">
        <p class="loading-text">Loading...</p>
    </div>
</section>

</main>

<footer class="dashboard-footer">
    RailQuota Administration · Secure Data Management
</footer>

</div>

<script src="admin.js"></script>

</body>
</html>
