/* =========================================
   RAILQUOTA ADMIN PANEL
========================================= */


/* =========================================
   SUPABASE CONNECTION
========================================= */

const SUPABASE_URL = "https://veluyxzcrxnpuezhiury.supabase.co";

const SUPABASE_KEY = "sb_publishable_JpeqU8XNZOsmH_BLLREbyQ_eZ9KtB9A";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


/* =========================================
   PDF.JS CONFIGURATION
========================================= */

pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";


/* =========================================
   ELEMENTS
========================================= */

const loginScreen = document.getElementById("loginScreen");
const dashboard = document.getElementById("dashboard");

const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

const logoutButton = document.getElementById("logoutButton");

const zoneSelect = document.getElementById("zoneSelect");
const divisionSelect = document.getElementById("divisionSelect");

const uploadForm = document.getElementById("uploadForm");
const uploadButton = document.getElementById("uploadButton");

const fileInput = document.getElementById("fileInput");
const fileDropArea = document.getElementById("fileDropArea");
const selectedFileName = document.getElementById("selectedFileName");

const uploadMessage = document.getElementById("uploadMessage");

const previewPanel = document.getElementById("previewPanel");
const previewSummary = document.getElementById("previewSummary");
const previewTable = document.getElementById("previewTable");

const cancelPreviewButton = document.getElementById("cancelPreviewButton");
const publishButton = document.getElementById("publishButton");
const publishMessage = document.getElementById("publishMessage");

const currentDatasets = document.getElementById("currentDatasets");
const uploadHistory = document.getElementById("uploadHistory");
const refreshDatasetsButton = document.getElementById("refreshDatasetsButton");


/* =========================================
   STATE
========================================= */

let selectedFile = null;

let extractedRecords = [];

let currentDataset = null;

let currentUser = null;

let isProcessing = false;


/* =========================================
   ZONE AND DIVISION DATA
========================================= */

const divisions = {

    NCR: [
        "Jhansi",
        "Agra",
        "Prayagraj"
    ],

    WCR: [
        "Jabalpur",
        "Bhopal",
        "Kota"
    ]

};


/* =========================================
   MESSAGE HANDLER
========================================= */

function showMessage(element, message, type = "info") {

    element.textContent = message;

    element.className = "message " + type;

}


/* =========================================
   AUTHENTICATION
========================================= */

/* =========================================
   PDF EXTRACTION + OCR SUPPORT
========================================= */

async function extractPDF(file) {

    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
    }).promise;

    const records = [];

    let ocrWorker = null;
    let usedOCR = false;

    try {

        for (
            let pageNumber = 1;
            pageNumber <= pdf.numPages;
            pageNumber++
        ) {

            const page = await pdf.getPage(pageNumber);

            const content = await page.getTextContent();

            const items = content.items
                .filter(item => item.str && item.str.trim())
                .map(item => ({
                    text: item.str.trim(),
                    x: item.transform[4],
                    y: item.transform[5]
                }));

            // =================================
            // NORMAL PDF: SELECTABLE TEXT
            // =================================

            if (items.length > 5) {

                const lines = [];

                items.sort((a, b) => {

                    if (Math.abs(a.y - b.y) < 3) {
                        return a.x - b.x;
                    }

                    return b.y - a.y;

                });

                items.forEach(function (item) {

                    let line = lines.find(existing =>
                        Math.abs(existing.y - item.y) < 3
                    );

                    if (!line) {

                        line = {
                            y: item.y,
                            items: []
                        };

                        lines.push(line);

                    }

                    line.items.push(item);

                });

                lines.forEach(function (line) {

                    line.items.sort((a, b) => a.x - b.x);

                    const text = line.items
                        .map(item => item.text)
                        .join(" ")
                        .trim();

                    if (text) {

                        records.push({
                            page: pageNumber,
                            text: text,
                            method: "PDF Text"
                        });

                    }

                });

                continue;

            }

            // =================================
            // SCANNED PDF: OCR
            // =================================

            usedOCR = true;

            showMessage(
                uploadMessage,
                "Scanned page detected. Preparing OCR for page " +
                pageNumber + " of " + pdf.numPages + "...",
                "info"
            );

            // Create OCR worker only once
            if (!ocrWorker) {

                if (!window.Tesseract) {
                    throw new Error(
                        "OCR library failed to load. Refresh the page and try again."
                    );
                }

                ocrWorker = await Tesseract.createWorker("eng");

            }

            // Render PDF page as an image
            const viewport = page.getViewport({
                scale: 2.5
            });

            const canvas = document.createElement("canvas");

            const context = canvas.getContext("2d");

            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);

            await page.render({
                canvasContext: context,
                viewport: viewport
            }).promise;

            showMessage(
                uploadMessage,
                "Reading scanned page " +
                pageNumber + " of " + pdf.numPages +
                " using OCR. Please wait...",
                "info"
            );

            // Recognise text from rendered image
            const result = await ocrWorker.recognize(canvas);

            const text = result.data.text || "";

            const lines = text
                .split(/\r?\n/)
                .map(line => line.trim())
                .filter(line => line.length > 0);

            lines.forEach(function (line) {

                records.push({
                    page: pageNumber,
                    text: line,
                    method: "OCR"
                });

            });

            // Release page image memory
            canvas.width = 0;
            canvas.height = 0;

        }

    } finally {

        // Always stop the OCR worker
        if (ocrWorker) {
            await ocrWorker.terminate();
        }

    }

    if (!records.length) {

        throw new Error(
            "No readable text could be extracted. Please check the PDF quality."
        );

    }

    return {

        records: records,

        extractionType: usedOCR
            ? "PDF Text + OCR"
            : "PDF Text Extraction"

    };

}


async function verifyAdmin(user) {

    const { data, error } = await supabaseClient.rpc(
        "is_railquota_admin"
    );

    if (error || data !== true) {

        await supabaseClient.auth.signOut();

        showLogin();

        showMessage(
            loginMessage,
            "Access denied. This account is not an authorised administrator.",
            "error"
        );

        return false;

    }

    currentUser = user;

    showDashboard();

    return true;

}


function showLogin() {

    loginScreen.hidden = false;

    dashboard.hidden = true;

    currentUser = null;

}


async function showDashboard() {

    loginScreen.hidden = true;

    dashboard.hidden = false;

    await loadDatasets();

}


/* =========================================
   LOGIN
========================================= */

loginForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    loginButton.disabled = true;

    loginButton.textContent = "Signing in...";

    loginMessage.textContent = "";

    const email = document.getElementById("adminEmail").value.trim();

    const password = document.getElementById("adminPassword").value;

    try {

        const { data, error } = await supabaseClient.auth.signInWithPassword({

            email: email,

            password: password

        });

        if (error) throw error;

        const allowed = await verifyAdmin(data.user);

        if (!allowed) return;

    } catch (error) {

        showMessage(
            loginMessage,
            error.message || "Unable to sign in.",
            "error"
        );

    } finally {

        loginButton.disabled = false;

        loginButton.textContent = "Sign In";

    }

});


/* =========================================
   LOGOUT
========================================= */

logoutButton.addEventListener("click", async function () {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {

        alert("Unable to log out: " + error.message);

        return;

    }

    showLogin();

});


/* =========================================
   AUTH STATE LISTENER
========================================= */

supabaseClient.auth.onAuthStateChange((event, session) => {

    if (event === "SIGNED_OUT") {

        showLogin();

    }

});


/* =========================================
   ZONE SELECTION
========================================= */

zoneSelect.addEventListener("change", function () {

    const selectedZone = zoneSelect.value;

    divisionSelect.innerHTML = "";

    divisionSelect.disabled = !selectedZone;

    const placeholder = document.createElement("option");

    placeholder.value = "";

    placeholder.textContent = selectedZone
        ? "Choose a division"
        : "Select a zone first";

    divisionSelect.appendChild(placeholder);

    if (!selectedZone) {

        updateUploadButton();

        return;

    }

    divisions[selectedZone].forEach(function (division) {

        const option = document.createElement("option");

        option.value = division;

        option.textContent = division;

        divisionSelect.appendChild(option);

    });

    updateUploadButton();

});


divisionSelect.addEventListener("change", updateUploadButton);


/* =========================================
   FILE SELECTION
========================================= */

fileInput.addEventListener("change", function () {

    selectedFile = fileInput.files[0] || null;

    updateFileName();

    updateUploadButton();

});


function updateFileName() {

    if (!selectedFile) {

        selectedFileName.textContent = "No file selected";

        return;

    }

    const sizeMB = (selectedFile.size / (1024 * 1024)).toFixed(2);

    selectedFileName.textContent =
        selectedFile.name + " · " + sizeMB + " MB";

}


/* =========================================
   DRAG AND DROP
========================================= */

fileDropArea.addEventListener("dragover", function (event) {

    event.preventDefault();

    fileDropArea.classList.add("dragover");

});


fileDropArea.addEventListener("dragleave", function () {

    fileDropArea.classList.remove("dragover");

});


fileDropArea.addEventListener("drop", function (event) {

    event.preventDefault();

    fileDropArea.classList.remove("dragover");

    const file = event.dataTransfer.files[0];

    if (!file) return;

    const allowed = /\.(pdf|xlsx|xls|csv)$/i.test(file.name);

    if (!allowed) {

        showMessage(
            uploadMessage,
            "Please select a PDF, XLSX, XLS or CSV file.",
            "error"
        );

        return;

    }

    selectedFile = file;

    updateFileName();

    updateUploadButton();

});


/* =========================================
   UPLOAD BUTTON STATE
========================================= */

function updateUploadButton() {

    uploadButton.disabled = !(
        zoneSelect.value &&
        divisionSelect.value &&
        selectedFile &&
        !isProcessing
    );

}


/* =========================================
   FILE VALIDATION
========================================= */

function validateFile(file) {

    if (!file) {

        throw new Error("Please select a file.");

    }

    if (file.size > 20 * 1024 * 1024) {

        throw new Error("File size cannot exceed 20 MB.");

    }

    const extension = file.name.split(".").pop().toLowerCase();

    const allowed = ["pdf", "xlsx", "xls", "csv"];

    if (!allowed.includes(extension)) {

        throw new Error("Unsupported file format.");

    }

    return extension;

}


/* =========================================
   UPLOAD FORM
========================================= */

uploadForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (isProcessing) return;

    isProcessing = true;

    updateUploadButton();

    uploadButton.textContent = "Processing file...";

    showMessage(
        uploadMessage,
        "Reading your file. Please wait...",
        "info"
    );

    previewPanel.hidden = true;

    extractedRecords = [];

    currentDataset = null;

    try {

        const extension = validateFile(selectedFile);

        let result;

        if (extension === "pdf") {

            result = await extractPDF(selectedFile);

        } else {

            result = await extractSpreadsheet(
                selectedFile,
                extension
            );

        }

        if (!result.records.length) {

            throw new Error(
                "No readable records were found in this file."
            );

        }

        extractedRecords = result.records;

        currentDataset = {

            zone: zoneSelect.value,

            division: divisionSelect.value,

            file: selectedFile,

            fileType: extension.toUpperCase(),

            records: extractedRecords,

            extractionType: result.extractionType

        };

        showPreview(result);

        showMessage(
            uploadMessage,
            "File processed successfully. Review the preview below.",
            "success"
        );

    } catch (error) {

        console.error(error);

        showMessage(
            uploadMessage,
            error.message || "Unable to process this file.",
            "error"
        );

    } finally {

        isProcessing = false;

        uploadButton.textContent = "Upload & Process Dataset";

        updateUploadButton();

    }

});


/* =========================================
   EXCEL / CSV EXTRACTION
========================================= */

async function extractSpreadsheet(file, extension) {

    const buffer = await file.arrayBuffer();

    const workbook = XLSX.read(buffer, {

        type: "array",

        cellDates: true,

        raw: false

    });

    const records = [];

    workbook.SheetNames.forEach(function (sheetName) {

        const sheet = workbook.Sheets[sheetName];

        const rows = XLSX.utils.sheet_to_json(sheet, {

            defval: "",

            raw: false

        });

        rows.forEach(function (row, index) {

            records.push({

                _sheet: sheetName,

                _row: index + 2,

                ...row

            });

        });

    });

    return {

        records: records,

        extractionType: extension === "csv"
            ? "CSV spreadsheet"
            : "Excel workbook"

    };

}


/* =========================================
   PDF EXTRACTION
========================================= */

async function extractPDF(file) {

    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({

        data: new Uint8Array(buffer)

    }).promise;

    const records = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {

        const page = await pdf.getPage(pageNumber);

        const content = await page.getTextContent();

        const items = content.items
            .filter(item => item.str && item.str.trim())
            .map(item => ({

                text: item.str.trim(),

                x: item.transform[4],

                y: item.transform[5]

            }));

        if (!items.length) continue;

        /*
           Group text items into approximate visual lines.
           This preserves the original text and page positions.
           It does NOT assume that all division PDFs share a table format.
        */

        const lines = [];

        items.sort((a, b) => {

            if (Math.abs(a.y - b.y) < 3) {

                return a.x - b.x;

            }

            return b.y - a.y;

        });

        items.forEach(function (item) {

            let line = lines.find(existing =>

                Math.abs(existing.y - item.y) < 3

            );

            if (!line) {

                line = {

                    y: item.y,

                    items: []

                };

                lines.push(line);

            }

            line.items.push(item);

        });

        lines.forEach(function (line) {

            line.items.sort((a, b) => a.x - b.x);

            const text = line.items
                .map(item => item.text)
                .join(" ")
                .trim();

            if (text) {

                records.push({

                    page: pageNumber,

                    text: text

                });

            }

        });

    }

    if (!records.length) {

        throw new Error(
            "This PDF contains no selectable text. It may be scanned. OCR support is needed for this file."
        );

    }

    return {

        records: records,

        extractionType: "PDF text extraction"

    };

}


/* =========================================
   PREVIEW
========================================= */

function showPreview(result) {

    previewPanel.hidden = false;

    previewSummary.innerHTML = "";

    const summary = document.createElement("div");

    summary.className = "preview-summary";

    summary.textContent =
        "Division: " + currentDataset.division +
        " · Zone: " + currentDataset.zone +
        " · File: " + currentDataset.file.name +
        " · Extracted records: " + extractedRecords.length +
        " · Method: " + result.extractionType;

    previewSummary.appendChild(summary);

    renderPreviewTable(extractedRecords);

    /*
       Publishing remains disabled until the database publication
       function is configured and the dataset is reviewed.
    */

    publishButton.disabled = false;

    publishMessage.textContent = "";

    previewPanel.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

}


/* =========================================
   PREVIEW TABLE RENDERER
========================================= */

function renderPreviewTable(records) {

    const thead = previewTable.querySelector("thead");

    const tbody = previewTable.querySelector("tbody");

    thead.innerHTML = "";

    tbody.innerHTML = "";

    const firstRecord = records[0];

    const columns = Object.keys(firstRecord);

    const headerRow = document.createElement("tr");

    columns.forEach(function (column) {

        const th = document.createElement("th");

        th.textContent = column;

        headerRow.appendChild(th);

    });

    thead.appendChild(headerRow);

    const previewRecords = records.slice(0, 100);

    previewRecords.forEach(function (record) {

        const row = document.createElement("tr");

        columns.forEach(function (column) {

            const td = document.createElement("td");

            const value = record[column];

            td.textContent = value instanceof Date
                ? value.toLocaleDateString()
                : String(value ?? "");

            row.appendChild(td);

        });

        tbody.appendChild(row);

    });

}


/* =========================================
   CANCEL PREVIEW
========================================= */

cancelPreviewButton.addEventListener("click", function () {

    previewPanel.hidden = true;

    extractedRecords = [];

    currentDataset = null;

    publishMessage.textContent = "";

});


/* =========================================
   PUBLISH DATASET
========================================= */

publishButton.addEventListener("click", async function () {

    if (!currentDataset || !currentUser) return;

    const confirmed = confirm(

        "Publish this dataset for " +
        currentDataset.division +
        "?\n\nThe currently published dataset for this division will be archived."

    );

    if (!confirmed) return;

    publishButton.disabled = true;

    publishButton.textContent = "Publishing...";

    try {

        /*
           1. Upload original file to private Storage.
        */

        const safeName = currentDataset.file.name.replace(
            /[^a-zA-Z0-9._-]/g,
            "_"
        );

        const filePath =
            currentDataset.zone + "/" +
            currentDataset.division + "/" +
            Date.now() + "_" + safeName;

        const { error: storageError } = await supabaseClient
            .storage
            .from("railquota-files")
            .upload(filePath, currentDataset.file, {

                upsert: false,

                contentType: currentDataset.file.type || undefined

            });

        if (storageError) throw storageError;


        /*
           2. Save extracted records as a draft.
        */

        const { data: draft, error: insertError } = await supabaseClient
            .from("railquota_datasets")
            .insert({

                zone: currentDataset.zone,

                division: currentDataset.division,

                file_name: currentDataset.file.name,

                file_type: currentDataset.fileType,

                file_path: filePath,

                records: currentDataset.records,

                status: "draft",

                uploaded_by: currentUser.id

            })
            .select()
            .single();

        if (insertError) throw insertError;


        /*
           3. Publish through a database function.

           This function will archive the old version, publish the
           new version, and update the current dataset pointer
           atomically. We will create it in Supabase next.
        */

        const { error: publishError } = await supabaseClient.rpc(

            "publish_railquota_dataset",

            {

                p_dataset_id: draft.id

            }

        );

        if (publishError) {

            throw new Error(
                "Draft saved, but publication failed: " +
                publishError.message
            );

        }


        showMessage(
            publishMessage,
            "Dataset published successfully!",
            "success"
        );

        uploadForm.reset();

        selectedFile = null;

        selectedFileName.textContent = "No file selected";

        zoneSelect.value = "";

        divisionSelect.innerHTML =
            '<option value="">Select a zone first</option>';

        divisionSelect.disabled = true;

        extractedRecords = [];

        currentDataset = null;

        updateUploadButton();

        await loadDatasets();

        setTimeout(function () {

            previewPanel.hidden = true;

        }, 1800);


    } catch (error) {

        console.error(error);

        showMessage(
            publishMessage,
            error.message || "Unable to publish dataset.",
            "error"
        );

    } finally {

        publishButton.disabled = false;

        publishButton.textContent = "Publish Dataset";

    }

});


/* =========================================
   LOAD DATASETS
========================================= */

async function loadDatasets() {

    currentDatasets.innerHTML =
        '<p class="loading-text">Loading datasets...</p>';

    uploadHistory.innerHTML =
        '<p class="loading-text">Loading history...</p>';

    try {

        const { data, error } = await supabaseClient
            .from("railquota_datasets")
            .select("*")
            .order("uploaded_at", { ascending: false });

        if (error) throw error;

        const published = data.filter(item =>

            item.status === "published"

        );

        const archived = data.filter(item =>

            item.status === "archived"

        );

        renderDatasetList(currentDatasets, published, "published");

        renderDatasetList(uploadHistory, archived, "archived");

    } catch (error) {

        console.error(error);

        currentDatasets.innerHTML =
            '<p class="empty-text">Unable to load datasets.</p>';

        uploadHistory.innerHTML =
            '<p class="empty-text">Unable to load history.</p>';

    }

}


/* =========================================
   DATASET LIST RENDERER
========================================= */

function renderDatasetList(container, datasets, type) {

    container.innerHTML = "";

    if (!datasets.length) {

        container.innerHTML =
            '<p class="empty-text">No datasets available.</p>';

        return;

    }

    datasets.forEach(function (dataset) {

        const item = document.createElement("div");

        item.className = "dataset-item";

        const info = document.createElement("div");

        info.className = "dataset-info";

        const title = document.createElement("h3");

        title.textContent =
            dataset.zone + " · " +
            dataset.division + " · " +
            dataset.file_name;

        const description = document.createElement("p");

        const date = dataset.uploaded_at
            ? new Date(dataset.uploaded_at).toLocaleString()
            : "Unknown date";

        description.textContent =
            dataset.file_type + " · Uploaded " + date;

        const badge = document.createElement("span");

        badge.className = "dataset-badge " +
            (type === "archived" ? "archived" : "");

        badge.textContent = type;

        info.appendChild(title);

        info.appendChild(description);

        item.appendChild(info);

        item.appendChild(badge);

        container.appendChild(item);

    });

}


/* =========================================
   REFRESH BUTTON
========================================= */

refreshDatasetsButton.addEventListener("click", loadDatasets);


/* =========================================
   INITIALISE
========================================= */

checkSession();
