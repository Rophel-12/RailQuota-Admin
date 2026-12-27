<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="theme-color" content="#171b3e">

    <title>RailQuota | Admin</title>

    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>

    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap"
        rel="stylesheet">

    <!-- Stylesheet -->
    <link rel="stylesheet" href="admin.css">

    <!-- Libraries -->
    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>

    <script src="https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"></script>

</head>

<body>

    <!-- =====================================================
         LOGIN SCREEN
    ====================================================== -->

    <section id="loginScreen" class="login-screen">

        <div class="login-container">

            <div class="login-brand">
                <h1>RailQuota</h1>
                <p>Administration Portal</p>
            </div>

            <!-- LOGIN -->

            <div class="auth-box">

                <h2>Welcome Back</h2>

                <p class="section-description">
                    Sign in to manage railway quota datasets.
                </p>

                <form id="loginForm">

                    <div class="form-group">
                        <label for="adminEmail">Email Address</label>

                        <input
                            type="email"
                            id="adminEmail"
                            placeholder="Enter your email"
                            required
                        >
                    </div>

                    <div class="form-group">
                        <label for="adminPassword">Password</label>

                        <input
                            type="password"
                            id="adminPassword"
                            placeholder="Enter your password"
                            required
                        >
                    </div>

                    <button
                        type="submit"
                        id="loginButton"
                        class="primary-button"
                    >
                        Sign In
                    </button>

                    <p id="loginMessage" class="message"></p>

                </form>

            </div>


            <!-- SIGNUP -->

            

        </div>

    </section>


    <!-- =====================================================
         DASHBOARD
    ====================================================== -->

    <main id="dashboard" hidden>

        <!-- HEADER -->

        <header class="dashboard-header">

            <div class="header-brand">
                <h1>RailQuota</h1>
                <span>Admin Dashboard</span>
            </div>

            <button
                type="button"
                id="logoutButton"
                class="logout-button"
            >
                Logout
            </button>

        </header>


        <div class="dashboard-container">

            <!-- =================================================
                 UPLOAD SECTION
            ================================================== -->

            <section class="panel upload-panel">

                <div class="panel-heading">

                    <div>
                        <h2>Upload Railway Dataset</h2>

                        <p>
                            Upload an Excel workbook for any supported
                            railway division.
                        </p>
                    </div>

                </div>


                <form id="uploadForm">

                    <div class="form-row">

                        <div class="form-group">

                            <label for="zoneSelect">
                                Railway Zone
                            </label>

                            <select id="zoneSelect" required>

                                <option value="">
                                    Choose a zone
                                </option>

                                <option value="NCR">
                                    North Central Railway (NCR)
                                </option>

                                <option value="WCR">
                                    West Central Railway (WCR)
                                </option>

                            </select>

                        </div>


                        <div class="form-group">

                            <label for="divisionSelect">
                                Division
                            </label>

                            <select
                                id="divisionSelect"
                                disabled
                                required
                            >

                                <option value="">
                                    Choose a division
                                </option>

                            </select>

                        </div>

                    </div>


                    <!-- FILE UPLOAD -->

                    <div
                        id="fileDropArea"
                        class="file-upload-area"
                    >

                        <div class="upload-icon">
                            ↑
                        </div>

                        <h3>Upload Excel Workbook</h3>

                        <p>
                            Drag and drop your file here or browse
                            your computer.
                        </p>

                        <label
                            for="fileInput"
                            class="browse-button"
                        >
                            Browse Files
                        </label>

                        <input
                            type="file"
                            id="fileInput"
                            accept=".xlsx,.xls"
                            hidden
                        >

                        <p id="selectedFileName">
                            No file selected
                        </p>

                        <small>
                            Supported formats: XLSX, XLS · Maximum 20 MB
                        </small>

                    </div>


                    <button
                        type="submit"
                        id="uploadButton"
                        class="primary-button"
                        disabled
                    >
                        Load Workbook
                    </button>

                    <p id="uploadMessage" class="message"></p>

                </form>

            </section>



            <!-- =================================================
                 WORKBOOK EDITOR
            ================================================== -->

            <section
                id="previewPanel"
                class="panel preview-panel"
                hidden
            >

                <div class="panel-heading">

                    <div>
                        <h2>Workbook Editor</h2>

                        <p>
                            Review and edit your Excel workbook
                            before publishing.
                        </p>
                    </div>

                </div>


                <div class="workbook-header">

                    <div>
                        <h3 id="workbookName">
                            Workbook
                        </h3>

                        <p id="workbookInfo"></p>
                    </div>

                    <button
                        type="button"
                        id="downloadWorkbookButton"
                        class="secondary-button"
                    >
                        Download Excel
                    </button>

                </div>


                <div
                    id="previewSummary"
                    class="workbook-summary"
                ></div>


                <!-- SHEET TABS -->

                <div
                    id="sheetTabs"
                    class="sheet-tabs"
                ></div>


                <!-- TOOLBAR -->

                <div class="spreadsheet-toolbar">

                    <input
                        type="text"
                        id="gridSearch"
                        placeholder="Search spreadsheet..."
                    >

                    <div class="spreadsheet-actions">

                        <button
                            type="button"
                            id="addRowButton"
                            class="tool-button"
                        >
                            + Row
                        </button>

                        <button
                            type="button"
                            id="addColumnButton"
                            class="tool-button"
                        >
                            + Column
                        </button>

                        <button
                            type="button"
                            id="deleteRowButton"
                            class="tool-button danger-button"
                        >
                            Delete Row
                        </button>

                        <button
                            type="button"
                            id="deleteColumnButton"
                            class="tool-button danger-button"
                        >
                            Delete Column
                        </button>

                        <button
                            type="button"
                            id="addSheetButton"
                            class="tool-button"
                        >
                            + Worksheet
                        </button>

                    </div>

                </div>


                <!-- SPREADSHEET -->

                <div
                    id="spreadsheetContainer"
                    class="spreadsheet-container"
                ></div>


                <!-- CELL EDITOR -->

                <div class="cell-editor">

                    <div class="cell-editor-heading">

                        <span>Selected Cell</span>

                        <strong id="selectedCellAddress">—</strong>

                    </div>

                    <input
                        type="text"
                        id="cellValueInput"
                        placeholder="Select a cell to edit its value"
                    >

                </div>


                <p id="editorStatus" class="editor-status">
                    Workbook ready.
                </p>


                <!-- SAVE / PUBLISH -->

                <div class="editor-footer">

                    <button
                        type="button"
                        id="cancelPreviewButton"
                        class="secondary-button"
                    >
                        Cancel Review
                    </button>

                    <div class="editor-main-actions">

                        <button
                            type="button"
                            id="saveDraftButton"
                            class="secondary-button"
                        >
                            Save Draft
                        </button>

                        <button
                            type="button"
                            id="publishButton"
                            class="primary-button"
                            disabled
                        >
                            Publish Dataset
                        </button>

                    </div>

                </div>


                <p id="publishMessage" class="message"></p>

            </section>



            <!-- =================================================
                 CURRENT DATASETS
            ================================================== -->

            <section class="panel">

                <div class="panel-heading">

                    <div>
                        <h2>Currently Published</h2>

                        <p>
                            The active dataset for each division.
                        </p>
                    </div>

                    <button
                        type="button"
                        id="refreshDatasetsButton"
                        class="secondary-button"
                    >
                        Refresh
                    </button>

                </div>

                <div
                    id="currentDatasets"
                    class="dataset-list"
                >

                    <p class="loading-text">
                        Loading datasets...
                    </p>

                </div>

            </section>



            <!-- =================================================
                 UPLOAD HISTORY
            ================================================== -->

            <section class="panel">

                <div class="panel-heading">

                    <div>
                        <h2>Upload History</h2>

                        <p>
                            Manage drafts and view previously
                            published or archived datasets.
                        </p>
                    </div>

                </div>

                <div
                    id="uploadHistory"
                    class="dataset-list"
                >

                    <p class="loading-text">
                        Loading history...
                    </p>

                </div>

            </section>

        </div>

    </main>


    <!-- JAVASCRIPT -->

    <script src="admin.js"></script>

</body>

</html>
