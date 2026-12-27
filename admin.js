/* =========================================
   RAILQUOTA ADMIN PANEL
   PDF VIEWER + EDITABLE OCR + SUPABASE
========================================= */


/* =========================================
   SUPABASE CONNECTION
========================================= */

const SUPABASE_URL =
    "https://veluyxzcrxnpuezhiury.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_JpeqU8XNZOsmH_BLLREbyQ_eZ9KtB9A";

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
   HTML ELEMENTS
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

const cancelPreviewButton =
    document.getElementById("cancelPreviewButton");

const saveDraftButton =
    document.getElementById("saveDraftButton");

const publishButton =
    document.getElementById("publishButton");

const publishMessage =
    document.getElementById("publishMessage");

const currentDatasets =
    document.getElementById("currentDatasets");

const uploadHistory =
    document.getElementById("uploadHistory");

const refreshDatasetsButton =
    document.getElementById("refreshDatasetsButton");


/* DOCUMENT VIEWER */

const pdfCanvas =
    document.getElementById("pdfCanvas");

const pdfContext =
    pdfCanvas.getContext("2d");

const pdfViewer =
    document.getElementById("pdfViewer");

const previousPageButton =
    document.getElementById("previousPage");

const nextPageButton =
    document.getElementById("nextPage");

const pageIndicator =
    document.getElementById("pageIndicator");

const zoomOutButton =
    document.getElementById("zoomOut");

const zoomInButton =
    document.getElementById("zoomIn");


/* EDITOR */

const editableRecordsContainer =
    document.getElementById("editableRecords");

const recordSearch =
    document.getElementById("recordSearch");

const addRecordButton =
    document.getElementById("addRecordButton");


/* =========================================
   APPLICATION STATE
========================================= */

let selectedFile = null;

let extractedRecords = [];

let currentDataset = null;

let currentUser = null;

let isProcessing = false;

let isPublishing = false;

let isSavingDraft = false;


/* PDF STATE */

let pdfDocument = null;

let currentPage = 1;

let pdfZoom = 1.2;

let pdfRenderTask = null;


/* DRAFT STATE */

let editingDatasetId = null;

let savedDraftFilePath = null;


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

    if (!element) return;

    element.textContent = message;

    element.className = "message " + type;

}


/* =========================================
   AUTHENTICATION
========================================= */

async function checkSession() {

    const { data, error } =
        await supabaseClient.auth.getSession();

    if (error) {

        console.error(error);

        showLogin();

        return;

    }

    if (data.session) {

        await verifyAdmin(data.session.user);

    } else {

        showLogin();

    }

}


async function verifyAdmin(user) {

    const { data, error } =
        await supabaseClient.rpc("is_railquota_admin");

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

    await showDashboard();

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

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    loginButton.disabled = true;

    loginButton.textContent = "Signing in...";

    loginMessage.textContent = "";

    const email =
        document.getElementById("adminEmail").value.trim();

    const password =
        document.getElementById("adminPassword").value;

    try {

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({

                email: email,

                password: password

            });

        if (error) throw error;

        await verifyAdmin(data.user);

    } catch (error) {

        console.error(error);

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

logoutButton.addEventListener("click", async function() {

    const { error } =
        await supabaseClient.auth.signOut();

    if (error) {

        alert("Unable to log out: " + error.message);

        return;

    }

    showLogin();

});


supabaseClient.auth.onAuthStateChange((event) => {

    if (event === "SIGNED_OUT") {

        showLogin();

    }

});


/* =========================================
   ZONE SELECTION
========================================= */

zoneSelect.addEventListener("change", function() {

    const selectedZone = zoneSelect.value;

    divisionSelect.innerHTML = "";

    divisionSelect.disabled = !selectedZone;

    const placeholder = document.createElement("option");

    placeholder.value = "";

    placeholder.textContent = selectedZone
        ? "Choose a division"
        : "Select a zone first";

    divisionSelect.appendChild(placeholder);

    if (selectedZone) {

        divisions[selectedZone].forEach(function(division) {

            const option = document.createElement("option");

            option.value = division;

            option.textContent = division;

            divisionSelect.appendChild(option);

        });

    }

    updateUploadButton();

});


divisionSelect.addEventListener(
    "change",
    updateUploadButton
);


/* =========================================
   FILE SELECTION
========================================= */

fileInput.addEventListener("change", function() {

    selectedFile = fileInput.files[0] || null;

    updateFileName();

    updateUploadButton();

});


function updateFileName() {

    if (!selectedFile) {

        selectedFileName.textContent = "No file selected";

        return;

    }

    const sizeMB =
        (selectedFile.size / (1024 * 1024)).toFixed(2);

    selectedFileName.textContent =
        selectedFile.name + " · " + sizeMB + " MB";

}


/* =========================================
   DRAG AND DROP
========================================= */

fileDropArea.addEventListener("dragover", function(event) {

    event.preventDefault();

    fileDropArea.classList.add("dragover");

});


fileDropArea.addEventListener("dragleave", function() {

    fileDropArea.classList.remove("dragover");

});


fileDropArea.addEventListener("drop", function(event) {

    event.preventDefault();

    fileDropArea.classList.remove("dragover");

    const file = event.dataTransfer.files[0];

    if (!file) return;

    if (!/\.(pdf|xlsx|xls|csv)$/i.test(file.name)) {

        showMessage(
            uploadMessage,
            "Please select a PDF, XLSX, XLS or CSV file.",
            "error"
        );

        return;

    }

    selectedFile = file;

    fileInput.value = "";

    updateFileName();

    updateUploadButton();

});


/* =========================================
   UPLOAD BUTTON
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

    const extension =
        file.name.split(".").pop().toLowerCase();

    const allowed = [
        "pdf",
        "xlsx",
        "xls",
        "csv"
    ];

    if (!allowed.includes(extension)) {

        throw new Error("Unsupported file format.");

    }

    return extension;

}


/* =========================================
   UPLOAD AND PROCESS
========================================= */

uploadForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    if (isProcessing) return;

    isProcessing = true;

    updateUploadButton();

    uploadButton.textContent = "Processing file...";

    previewPanel.hidden = true;

    extractedRecords = [];

    currentDataset = null;

    editingDatasetId = null;

    savedDraftFilePath = null;

    clearPDFViewer();

    showMessage(
        uploadMessage,
        "Preparing your file...",
        "info"
    );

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

            fileName: selectedFile.name,

            fileType: extension.toUpperCase(),

            records: extractedRecords,

            extractionType: result.extractionType

        };

        showPreview(result);

        if (extension === "pdf") {

            await openPDF(selectedFile);

        } else {

            pdfViewer.innerHTML =
                '<p class="pdf-empty">Original PDF preview is available for PDF uploads. Spreadsheet records are editable on the right.</p>';

            pdfCanvas = null;

        }

        showMessage(
            uploadMessage,
            "Processing completed. Review and correct your dataset.",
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

        uploadButton.textContent =
            "Upload & Process Dataset";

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

    workbook.SheetNames.forEach(function(sheetName) {

        const sheet = workbook.Sheets[sheetName];

        const rows = XLSX.utils.sheet_to_json(sheet, {

            defval: "",

            raw: false

        });

        rows.forEach(function(row, index) {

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
            ? "CSV extraction"
            : "Excel extraction"

    };

}


/* =========================================
   PDF TEXT EXTRACTION + OCR
========================================= */

async function extractPDF(file) {

    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({

        data: new Uint8Array(buffer)

    }).promise;

    const records = [];

    let ocrWorker = null;

    let usedOCR = false;

    let ocrPages = 0;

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


            /* SELECTABLE PDF TEXT */

            if (items.length > 5) {

                const lines = [];

                items.sort((a, b) => {

                    if (Math.abs(a.y - b.y) < 3) {

                        return a.x - b.x;

                    }

                    return b.y - a.y;

                });

                items.forEach(function(item) {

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

                lines.forEach(function(line) {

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


            /* SCANNED PDF OCR */

            usedOCR = true;

            showMessage(
                uploadMessage,
                "Preparing OCR for page " +
                pageNumber +
                " of " +
                pdf.numPages + "...",
                "info"
            );


            if (!ocrWorker) {

                if (!window.Tesseract) {

                    throw new Error(
                        "Tesseract OCR failed to load. Refresh the page."
                    );

                }

                ocrWorker = await Tesseract.createWorker(
                    "eng",
                    1,
                    {

                        logger: function(message) {

                            if (message.status === "recognizing text") {

                                const progress = Math.round(
                                    message.progress * 100
                                );

                                showMessage(
                                    uploadMessage,
                                    "OCR reading page " +
                                    pageNumber +
                                    " of " +
                                    pdf.numPages +
                                    " — " +
                                    progress +
                                    "%",
                                    "info"
                                );

                            }

                        }

                    }
                );

            }


            const viewport = page.getViewport({

                scale: 2.5

            });

            const canvas = document.createElement("canvas");

            const context = canvas.getContext("2d");

            if (!context) {

                throw new Error(
                    "Unable to create canvas for OCR."
                );

            }

            canvas.width = Math.ceil(viewport.width);

            canvas.height = Math.ceil(viewport.height);

            await page.render({

                canvasContext: context,

                viewport: viewport

            }).promise;


            const result = await ocrWorker.recognize(canvas);

            const text = result.data.text || "";

            const lines = text
                .split(/\r?\n/)
                .map(line => line.trim())
                .filter(line => line.length > 0);

            lines.forEach(function(line) {

                records.push({

                    page: pageNumber,

                    text: line,

                    method: "OCR"

                });

            });

            ocrPages++;

            canvas.width = 0;

            canvas.height = 0;

        }

    } finally {

        if (ocrWorker) {

            await ocrWorker.terminate();

        }

    }


    if (!records.length) {

        throw new Error(
            "No readable text could be extracted from this PDF."
        );

    }

    return {

        records: records,

        extractionType: usedOCR
            ? "PDF Text + OCR (" + ocrPages + " scanned pages)"
            : "PDF Text Extraction"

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
        "Zone: " + currentDataset.zone +
        " · Division: " + currentDataset.division +
        " · File: " + currentDataset.fileName +
        " · Records: " + extractedRecords.length +
        " · Method: " + result.extractionType;

    previewSummary.appendChild(summary);

    renderEditableRecords();

    publishButton.disabled = true;

    publishMessage.textContent =
        "Save your reviewed dataset as a draft before publication.";

    previewPanel.scrollIntoView({

        behavior: "smooth",

        block: "start"

    });

}


/* =========================================
   EDITABLE RECORDS
========================================= */

function renderEditableRecords() {

    editableRecordsContainer.innerHTML = "";

    const searchTerm =
        recordSearch.value.trim().toLowerCase();

    if (!extractedRecords.length) {

        editableRecordsContainer.innerHTML =
            '<p class="editor-empty">No extracted records available.</p>';

        return;

    }

    extractedRecords.forEach(function(record, index) {

        const text = String(record.text ?? "");

        if (
            searchTerm &&
            !text.toLowerCase().includes(searchTerm)
        ) {

            return;

        }

        const card = document.createElement("div");

        card.className = "editable-record";


        const number = document.createElement("div");

        number.className = "record-number";

        number.textContent = index + 1;


        const fields = document.createElement("div");

        fields.className = "record-fields";


        const textarea = document.createElement("textarea");

        textarea.value = text;

        textarea.setAttribute(
            "aria-label",
            "Edit extracted record " + (index + 1)
        );

        textarea.addEventListener("input", function() {

            extractedRecords[index].text = textarea.value;

            if (currentDataset) {

                currentDataset.records = extractedRecords;

            }

        });


        const meta = document.createElement("div");

        meta.className = "record-meta";

        meta.textContent =
            "Page " + (record.page || "—") +
            " · " + (record.method || "Imported record");


        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

        deleteButton.className = "delete-record";

        deleteButton.textContent = "×";

        deleteButton.title = "Delete this record";

        deleteButton.addEventListener("click", function() {

            const confirmed = confirm(
                "Delete this extracted record?"
            );

            if (!confirmed) return;

            extractedRecords.splice(index, 1);

            currentDataset.records = extractedRecords;

            renderEditableRecords();

            updatePreviewSummary();

        });


        fields.appendChild(textarea);

        fields.appendChild(meta);

        card.appendChild(number);

        card.appendChild(fields);

        card.appendChild(deleteButton);

        editableRecordsContainer.appendChild(card);

    });

}


function updatePreviewSummary() {

    if (!currentDataset) return;

    const summary = previewSummary.querySelector(".preview-summary");

    if (!summary) return;

    summary.textContent =
        "Zone: " + currentDataset.zone +
        " · Division: " + currentDataset.division +
        " · File: " + currentDataset.fileName +
        " · Records: " + extractedRecords.length +
        " · Method: " + currentDataset.extractionType;

}


recordSearch.addEventListener(
    "input",
    renderEditableRecords
);


/* =========================================
   ADD RECORD
========================================= */

addRecordButton.addEventListener("click", function() {

    if (!currentDataset) return;

    extractedRecords.push({

        page: currentPage || 1,

        text: "",

        method: "Manually added"

    });

    currentDataset.records = extractedRecords;

    recordSearch.value = "";

    renderEditableRecords();

    updatePreviewSummary();

    const textareas =
        editableRecordsContainer.querySelectorAll("textarea");

    if (textareas.length) {

        textareas[textareas.length - 1].focus();

    }

});


/* =========================================
   PDF VIEWER
========================================= */

async function openPDF(file) {

    if (!file) return;

    const buffer = await file.arrayBuffer();

    pdfDocument = await pdfjsLib.getDocument({

        data: new Uint8Array(buffer)

    }).promise;

    currentPage = 1;

    pdfZoom = 1.2;

    await renderPDFPage();

}


async function renderPDFPage() {

    if (!pdfDocument) return;

    if (pdfRenderTask) {

        try {

            pdfRenderTask.cancel();

        } catch (error) {

            console.warn(error);

        }

    }

    const page = await pdfDocument.getPage(currentPage);

    const viewport = page.getViewport({

        scale: pdfZoom

    });

    pdfCanvas.width = Math.ceil(viewport.width);

    pdfCanvas.height = Math.ceil(viewport.height);

    pdfCanvas.style.width = viewport.width + "px";

    pdfCanvas.style.height = viewport.height + "px";

    const renderContext = {

        canvasContext: pdfContext,

        viewport: viewport

    };

    try {

        pdfRenderTask = page.render(renderContext);

        await pdfRenderTask.promise;

    } catch (error) {

        if (error.name !== "RenderingCancelledException") {

            throw error;

        }

    }

    pageIndicator.textContent =
        "Page " + currentPage + " of " + pdfDocument.numPages;

    previousPageButton.disabled = currentPage <= 1;

    nextPageButton.disabled =
        currentPage >= pdfDocument.numPages;

}


previousPageButton.addEventListener("click", async function() {

    if (!pdfDocument || currentPage <= 1) return;

    currentPage--;

    await renderPDFPage();

});


nextPageButton.addEventListener("click", async function() {

    if (!pdfDocument || currentPage >= pdfDocument.numPages) return;

    currentPage++;

    await renderPDFPage();

});


zoomInButton.addEventListener("click", async function() {

    if (!pdfDocument) return;

    pdfZoom = Math.min(pdfZoom + 0.2, 3);

    await renderPDFPage();

});


zoomOutButton.addEventListener("click", async function() {

    if (!pdfDocument) return;

    pdfZoom = Math.max(pdfZoom - 0.2, 0.5);

    await renderPDFPage();

});


function clearPDFViewer() {

    pdfDocument = null;

    currentPage = 1;

    pdfZoom = 1.2;

    pdfCanvas.width = 0;

    pdfCanvas.height = 0;

    pageIndicator.textContent = "Page 0 of 0";

    previousPageButton.disabled = true;

    nextPageButton.disabled = true;

}


/* =========================================
   CANCEL PREVIEW
========================================= */

cancelPreviewButton.addEventListener("click", function() {

    const confirmed = confirm(
        "Close this review? Unsaved corrections will be lost."
    );

    if (!confirmed) return;

    previewPanel.hidden = true;

    extractedRecords = [];

    currentDataset = null;

    editingDatasetId = null;

    savedDraftFilePath = null;

    clearPDFViewer();

    publishMessage.textContent = "";

});


/* =========================================
   SAVE DRAFT
========================================= */

saveDraftButton.addEventListener("click", saveCurrentDraft);


async function saveCurrentDraft() {

    if (!currentDataset || !currentUser || isSavingDraft) return;

    isSavingDraft = true;

    saveDraftButton.disabled = true;

    saveDraftButton.textContent = "Saving...";

    try {

        let filePath = savedDraftFilePath;

        /* UPLOAD ORIGINAL FILE ONLY ON FIRST SAVE */

        if (!filePath) {

            const safeName =
                currentDataset.fileName.replace(
                    /[^a-zA-Z0-9._-]/g,
                    "_"
                );

            filePath =
                currentDataset.zone + "/" +
                currentDataset.division + "/" +
                Date.now() + "_" + safeName;

            const { error: storageError } =
                await supabaseClient
                    .storage
                    .from("railquota-files")
                    .upload(filePath, currentDataset.file, {

                        upsert: false,

                        contentType:
                            currentDataset.file.type || undefined

                    });

            if (storageError) throw storageError;

            savedDraftFilePath = filePath;

        }


        /* SAVE OR UPDATE DATABASE DRAFT */

        const draftData = {

            zone: currentDataset.zone,

            division: currentDataset.division,

            file_name: currentDataset.fileName,

            file_type: currentDataset.fileType,

            file_path: filePath,

            records: extractedRecords,

            status: "draft",

            uploaded_by: currentUser.id

        };


        let response;

        if (editingDatasetId) {

            response = await supabaseClient
                .from("railquota_datasets")
                .update({

                    records: extractedRecords

                })
                .eq("id", editingDatasetId)
                .eq("status", "draft")
                .select()
                .single();

        } else {

            response = await supabaseClient
                .from("railquota_datasets")
                .insert(draftData)
                .select()
                .single();

        }

        if (response.error) throw response.error;

        editingDatasetId = response.data.id;

        publishButton.disabled = false;

        showMessage(
            publishMessage,
            "Draft saved successfully. You can now publish it.",
            "success"
        );

        await loadDatasets();

    } catch (error) {

        console.error(error);

        showMessage(
            publishMessage,
            error.message || "Unable to save draft.",
            "error"
        );

    } finally {

        isSavingDraft = false;

        saveDraftButton.disabled = false;

        saveDraftButton.textContent = "Save Draft";

    }

}


/* =========================================
   PUBLISH DATASET
========================================= */

publishButton.addEventListener("click", async function() {

    if (
        !currentDataset ||
        !currentUser ||
        !editingDatasetId ||
        isPublishing
    ) {

        return;

    }

    const confirmed = confirm(

        "Publish this dataset for " +
        currentDataset.division +
        "?\n\nThe previously published dataset for this division will be archived."

    );

    if (!confirmed) return;

    isPublishing = true;

    publishButton.disabled = true;

    publishButton.textContent = "Publishing...";

    try {

        /* SAVE LATEST EDITS FIRST */

        const { error: updateError } =
            await supabaseClient
                .from("railquota_datasets")
                .update({

                    records: extractedRecords

                })
                .eq("id", editingDatasetId)
                .eq("status", "draft");

        if (updateError) throw updateError;


        /* PUBLISH USING SECURE SUPABASE FUNCTION */

        const { error: publishError } =
            await supabaseClient.rpc(
                "publish_railquota_dataset",
                {
                    p_dataset_id: editingDatasetId
                }
            );

        if (publishError) throw publishError;


        showMessage(
            publishMessage,
            "Dataset published successfully!",
            "success"
        );


        /* RESET WORKSPACE */

        uploadForm.reset();

        selectedFile = null;

        selectedFileName.textContent = "No file selected";

        zoneSelect.value = "";

        divisionSelect.innerHTML =
            '<option value="">Select a zone first</option>';

        divisionSelect.disabled = true;

        extractedRecords = [];

        currentDataset = null;

        editingDatasetId = null;

        savedDraftFilePath = null;

        clearPDFViewer();

        updateUploadButton();

        await loadDatasets();


        setTimeout(function() {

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

        isPublishing = false;

        publishButton.disabled = !editingDatasetId;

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

        const { data, error } =
            await supabaseClient
                .from("railquota_datasets")
                .select("*")
                .order("uploaded_at", {

                    ascending: false

                });

        if (error) throw error;

        const published = data.filter(item =>
            item.status === "published"
        );

        const archived = data.filter(item =>
            item.status === "archived"
        );

        renderDatasetList(
            currentDatasets,
            published,
            "published"
        );

        renderDatasetList(
            uploadHistory,
            archived,
            "archived"
        );

    } catch (error) {

        console.error(error);

        currentDatasets.innerHTML =
            '<p class="empty-text">Unable to load datasets.</p>';

        uploadHistory.innerHTML =
            '<p class="empty-text">Unable to load history.</p>';

    }

}


/* =========================================
   DATASET LIST
========================================= */

function renderDatasetList(container, datasets, type) {

    container.innerHTML = "";

    if (!datasets.length) {

        container.innerHTML =
            '<p class="empty-text">No datasets available.</p>';

        return;

    }

    datasets.forEach(function(dataset) {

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

        badge.className =
            "dataset-badge " +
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

refreshDatasetsButton.addEventListener(
    "click",
    loadDatasets
);


/* =========================================
   INITIALISE
========================================= */

clearPDFViewer();

checkSession();
