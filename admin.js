/* =========================================================
   RAILQUOTA ADMIN PANEL
   Excel Workbook Editor + Supabase Integration
========================================================= */


/* =========================================================
   1. SUPABASE CONFIGURATION
========================================================= */

const SUPABASE_URL =
    "https://veluyxzcrxnpuezhiury.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_JPeqU8XNZOsmH_BLLREbyQ_eZ9KtB9A";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


/* =========================================================
   2. GLOBAL STATE
========================================================= */

let currentUser = null;

let selectedFile = null;

let workbook = null;

let activeSheetName = null;

let selectedCell = null;

let savedDatasetId = null;

let pdfDocument = null;
let pdfPageNumber = 1;
let pdfScale = 1.2;

let originalFilePath = null;

let isSaving = false;

const STORAGE_BUCKET = "railquota-files";


/* =========================================================
   3. DIVISION CONFIGURATION
========================================================= */

const DIVISIONS = {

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


/* =========================================================
   4. DOM ELEMENTS
========================================================= */

const $ = id => document.getElementById(id);

const loginScreen = $("loginScreen");
const dashboard = $("dashboard");

const loginForm = $("loginForm");
const loginButton = $("loginButton");
const loginMessage = $("loginMessage");

const logoutButton = $("logoutButton");

const zoneSelect = $("zoneSelect");
const divisionSelect = $("divisionSelect");

const uploadForm = $("uploadForm");
const fileInput = $("fileInput");
const uploadButton = $("uploadButton");

const selectedFileName = $("selectedFileName");
const uploadMessage = $("uploadMessage");

const previewPanel = $("previewPanel");
const previewSummary = $("previewSummary");

const workbookName = $("workbookName");
const workbookInfo = $("workbookInfo");

const sheetTabs = $("sheetTabs");

const spreadsheetContainer =
    $("spreadsheetContainer");

const gridSearch = $("gridSearch");

const selectedCellAddress =
    $("selectedCellAddress");

const cellValueInput = $("cellValueInput");

const editorStatus = $("editorStatus");

const saveDraftButton = $("saveDraftButton");
const publishButton = $("publishButton");

const publishMessage = $("publishMessage");

const currentDatasets = $("currentDatasets");
const uploadHistory = $("uploadHistory");


/* =========================================================
   5. MESSAGE HELPERS
========================================================= */

function showMessage(element, message, type = "") {

    if (!element) return;

    element.textContent = message;

    element.className = "message";

    if (type) {
        element.classList.add(type);
    }

}


function setEditorStatus(message) {

    if (editorStatus) {
        editorStatus.textContent = message;
    }

}


function setLoading(button, loading, text) {

    if (!button) return;

    button.disabled = loading;

    if (!button.dataset.originalText) {
        button.dataset.originalText =
            button.textContent;
    }

    button.textContent = loading
        ? text
        : button.dataset.originalText;

}


/* =========================================================
   6. AUTHENTICATION
========================================================= */

async function checkAdminAccess() {

    const {
        data: { session },
        error
    } = await supabaseClient.auth.getSession();

    if (error || !session) {

        showLogin();

        return;

    }

    const { data, error: adminError } =
        await supabaseClient.rpc("is_railquota_admin");

    if (adminError || data !== true) {

        await supabaseClient.auth.signOut();

        showLogin();

        showMessage(
            loginMessage,
            "This account is not authorised.",
            "error"
        );

        return;

    }

    currentUser = session.user;

    showDashboard();

    await loadDatasets();

}


function showLogin() {

    loginScreen.hidden = false;

    dashboard.hidden = true;

}


function showDashboard() {

    loginScreen.hidden = true;

    dashboard.hidden = false;

}


loginForm.addEventListener("submit", async event => {

    event.preventDefault();

    setLoading(loginButton, true, "Signing In...");

    showMessage(loginMessage, "");

    const email = $("adminEmail").value.trim();

    const password = $("adminPassword").value;

    try {

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({

                email,
                password

            });

        if (error) throw error;

        const { data: isAdmin, error: adminError } =
            await supabaseClient.rpc("is_railquota_admin");

        if (adminError || isAdmin !== true) {

            await supabaseClient.auth.signOut();

            throw new Error(
                "This account does not have administrator access."
            );

        }

        currentUser = data.user;

        showDashboard();

        await loadDatasets();

    } catch (error) {

        showMessage(
            loginMessage,
            error.message,
            "error"
        );

    } finally {

        setLoading(loginButton, false);

    }

});


logoutButton.addEventListener("click", async () => {

    await supabaseClient.auth.signOut();

    currentUser = null;

    showLogin();

});


/* =========================================================
   7. DIVISION SELECTOR
========================================================= */

zoneSelect.addEventListener("change", () => {

    const zone = zoneSelect.value;

    divisionSelect.innerHTML =
        '<option value="">Choose a division</option>';

    divisionSelect.disabled = !zone;

    if (zone && DIVISIONS[zone]) {

        DIVISIONS[zone].forEach(division => {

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


function updateUploadButton() {

    uploadButton.disabled = !(
        zoneSelect.value &&
        divisionSelect.value &&
        selectedFile
    );

}


/* =========================================================
   8. FILE SELECTION
========================================================= */

fileInput.addEventListener("change", () => {

    selectedFile = fileInput.files[0] || null;

    selectedFileName.textContent =
        selectedFile
            ? selectedFile.name
            : "No file selected";

    updateUploadButton();

});


const dropArea = $("fileDropArea");

dropArea.addEventListener("dragover", event => {

    event.preventDefault();

    dropArea.classList.add("drag-over");

});


dropArea.addEventListener("dragleave", () => {

    dropArea.classList.remove("drag-over");

});


dropArea.addEventListener("drop", event => {

    event.preventDefault();

    dropArea.classList.remove("drag-over");

    const file = event.dataTransfer.files[0];

    if (!file) return;

    const extension = getExtension(file.name);

    if (!["xlsx", "xls", "csv", "pdf"].includes(extension)) {

        showMessage(
            uploadMessage,
            "Unsupported file format.",
            "error"
        );

        return;

    }

    selectedFile = file;

    fileInput.value = "";

    selectedFileName.textContent = file.name;

    updateUploadButton();

});


function getExtension(filename) {

    return filename
        .split(".")
        .pop()
        .toLowerCase();

}


/* =========================================================
   9. UPLOAD AND PROCESS FILE
========================================================= */

uploadForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!selectedFile) return;

    if (!zoneSelect.value || !divisionSelect.value) return;

    setLoading(
        uploadButton,
        true,
        "Processing File..."
    );

    showMessage(uploadMessage, "");

    try {

        const extension = getExtension(selectedFile.name);

        if (extension === "pdf") {

            await processPDF(selectedFile);

        } else {

            await processExcel(selectedFile);

        }

        previewPanel.hidden = false;

        savedDatasetId = null;

        originalFilePath = null;

        publishButton.disabled = true;

        showMessage(
            uploadMessage,
            "File processed successfully. Review the dataset below.",
            "success"
        );

        previewPanel.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {

        console.error(error);

        showMessage(
            uploadMessage,
            error.message || "Could not process the file.",
            "error"
        );

    } finally {

        setLoading(uploadButton, false);

        updateUploadButton();

    }

});


/* =========================================================
   10. EXCEL WORKBOOK PROCESSING
========================================================= */

async function processExcel(file) {

    if (!window.XLSX) {

        throw new Error("Excel library failed to load.");

    }

    const buffer = await file.arrayBuffer();

    workbook = XLSX.read(buffer, {

        type: "array",

        cellStyles: true,

        cellFormula: true,

        cellNF: true,

        cellDates: true,

        dense: false

    });

    if (!workbook.SheetNames.length) {

        throw new Error("No worksheets found.");

    }

    activeSheetName = workbook.SheetNames[0];

    selectedCell = null;

    workbookName.textContent = file.name;

    workbookInfo.textContent =
        `${workbook.SheetNames.length} worksheet(s)`;

    $("pdfSection").hidden = true;

    renderWorkbookTabs();

    renderSpreadsheet();

    const summary = workbook.SheetNames.map(name => {

        const sheet = workbook.Sheets[name];

        const range = sheet["!ref"] || "A1";

        return `${name}: ${range}`;

    });

    previewSummary.textContent =
        `Zone: ${zoneSelect.value} | Division: ${divisionSelect.value} | ` +
        `Worksheets: ${summary.join(" · ")}`;

    setEditorStatus(
        "Workbook loaded. Select a cell to edit it."
    );

}


/* =========================================================
   11. WORKSHEET TABS
========================================================= */

function renderWorkbookTabs() {

    sheetTabs.innerHTML = "";

    workbook.SheetNames.forEach(name => {

        const button = document.createElement("button");

        button.textContent = name;

        button.type = "button";

        button.classList.toggle(
            "active",
            name === activeSheetName
        );

        button.addEventListener("click", () => {

            commitSelectedCell();

            activeSheetName = name;

            selectedCell = null;

            cellValueInput.value = "";

            renderWorkbookTabs();

            renderSpreadsheet();

        });

        sheetTabs.appendChild(button);

    });

}


/* =========================================================
   12. SPREADSHEET RENDERING
========================================================= */

function renderSpreadsheet() {

    const sheet = workbook.Sheets[activeSheetName];

    spreadsheetContainer.innerHTML = "";

    if (!sheet) return;

    const range = XLSX.utils.decode_range(
        sheet["!ref"] || "A1"
    );

    const table = document.createElement("table");

    table.className = "spreadsheet";

    const thead = document.createElement("thead");

    const headerRow = document.createElement("tr");

    const corner = document.createElement("th");

    corner.className = "row-number";

    corner.textContent = "#";

    headerRow.appendChild(corner);

    for (let col = range.s.c; col <= range.e.c; col++) {

        const th = document.createElement("th");

        th.textContent =
            XLSX.utils.encode_col(col);

        headerRow.appendChild(th);

    }

    thead.appendChild(headerRow);

    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    for (let row = range.s.r; row <= range.e.r; row++) {

        const tr = document.createElement("tr");

        const number = document.createElement("th");

        number.className = "row-number";

        number.textContent = row + 1;

        tr.appendChild(number);

        for (let col = range.s.c; col <= range.e.c; col++) {

            const address =
                XLSX.utils.encode_cell({
                    r: row,
                    c: col
                });

            const td = document.createElement("td");

            const cell = sheet[address];

            td.textContent = cell
                ? getCellDisplayValue(cell)
                : "";

            td.dataset.address = address;

            if (
                selectedCell &&
                selectedCell.address === address
            ) {

                td.classList.add("selected");

            }

            td.addEventListener("click", () => {

                selectCell(address);

            });

            tr.appendChild(td);

        }

        tbody.appendChild(tr);

    }

    table.appendChild(tbody);

    spreadsheetContainer.appendChild(table);

    if (range.e.r === 0 && range.e.c === 0 &&
        !sheet.A1) {

        spreadsheetContainer.innerHTML =
            '<div class="sheet-empty">This worksheet is empty.</div>';

    }

}


function getCellDisplayValue(cell) {

    if (cell.w !== undefined) return cell.w;

    if (cell.v === undefined) return "";

    return String(cell.v);

}


/* =========================================================
   13. CELL SELECTION
========================================================= */

function selectCell(address) {

    commitSelectedCell();

    selectedCell = {

        address,

        sheetName: activeSheetName

    };

    const sheet = workbook.Sheets[activeSheetName];

    const cell = sheet[address];

    selectedCellAddress.textContent = address;

    cellValueInput.value = cell
        ? cell.f
            ? "=" + cell.f
            : cell.v ?? ""
        : "";

    renderSpreadsheet();

    const selected = spreadsheetContainer.querySelector(
        `[data-address="${address}"]`
    );

    if (selected) {

        selected.classList.add("selected");

    }

}


function commitSelectedCell() {

    if (!selectedCell || !workbook) return;

    const sheet = workbook.Sheets[
        selectedCell.sheetName
    ];

    if (!sheet) return;

    const address = selectedCell.address;

    const value = cellValueInput.value;

    if (value === "") {

        delete sheet[address];

    } else {

        const existing = sheet[address] || {};

        if (value.startsWith("=")) {

            sheet[address] = {

                ...existing,

                f: value.slice(1),

                v: existing.v ?? null,

                t: "n"

            };

            delete sheet[address].w;

        } else {

            const oldType = existing.t;

            let newCell = {

                ...existing,

                v: value,

                t: "s"

            };

            // Preserve an existing numeric cell as numeric
            // when the new value is a valid number.

            if (
                oldType === "n" &&
                value.trim() !== "" &&
                Number.isFinite(Number(value))
            ) {

                newCell.v = Number(value);

                newCell.t = "n";

            }

            delete newCell.f;

            delete newCell.w;

            sheet[address] = newCell;

        }

    }

    updateSheetRange(sheet);

}


cellValueInput.addEventListener("input", () => {

    setEditorStatus("Unsaved cell changes.");

});


cellValueInput.addEventListener("change", () => {

    commitSelectedCell();

    renderSpreadsheet();

    setEditorStatus("Cell updated.");

});


cellValueInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {

        commitSelectedCell();

        renderSpreadsheet();

    }

});


/* =========================================================
   14. UPDATE SHEET RANGE
========================================================= */

function updateSheetRange(sheet) {

    const cells = Object.keys(sheet).filter(key => {

        return !key.startsWith("!");

    });

    if (!cells.length) {

        sheet["!ref"] = "A1";

        return;

    }

    const range = XLSX.utils.decode_range(
        cells[0]
    );

    cells.forEach(address => {

        const position = XLSX.utils.decode_cell(address);

        range.s.r = Math.min(range.s.r, position.r);

        range.s.c = Math.min(range.s.c, position.c);

        range.e.r = Math.max(range.e.r, position.r);

        range.e.c = Math.max(range.e.c, position.c);

    });

    sheet["!ref"] =
        XLSX.utils.encode_range(range);

}


/* =========================================================
   15. ADD ROW
========================================================= */

$("addRowButton").addEventListener("click", () => {

    commitSelectedCell();

    const sheet = workbook.Sheets[activeSheetName];

    const range = XLSX.utils.decode_range(
        sheet["!ref"] || "A1"
    );

    const newRow = range.e.r + 1;

    range.e.r = newRow;

    sheet["!ref"] =
        XLSX.utils.encode_range(range);

    renderSpreadsheet();

    setEditorStatus(
        `Row ${newRow + 1} added.`
    );

});


/* =========================================================
   16. ADD COLUMN
========================================================= */

$("addColumnButton").addEventListener("click", () => {

    commitSelectedCell();

    const sheet = workbook.Sheets[activeSheetName];

    const range = XLSX.utils.decode_range(
        sheet["!ref"] || "A1"
    );

    range.e.c++;

    sheet["!ref"] =
        XLSX.utils.encode_range(range);

    renderSpreadsheet();

    setEditorStatus("Column added.");

});


/* =========================================================
   17. DELETE ROW
========================================================= */

$("deleteRowButton").addEventListener("click", () => {

    if (!selectedCell) {

        alert("Select a cell in the row you want to delete.");

        return;

    }

    if (!confirm("Delete the selected row?")) return;

    commitSelectedCell();

    const sheet = workbook.Sheets[activeSheetName];

    const selectedRow = XLSX.utils.decode_cell(
        selectedCell.address
    ).r;

    const cells = Object.keys(sheet).filter(key => {

        return !key.startsWith("!");

    });

    const updated = {};

    cells.forEach(address => {

        const position = XLSX.utils.decode_cell(address);

        if (position.r < selectedRow) {

            updated[address] = sheet[address];

        } else if (position.r > selectedRow) {

            updated[
                XLSX.utils.encode_cell({
                    r: position.r - 1,
                    c: position.c
                })
            ] = sheet[address];

        }

    });

    Object.keys(sheet).forEach(key => {

        if (!key.startsWith("!")) {

            delete sheet[key];

        }

    });

    Object.assign(sheet, updated);

    updateSheetRange(sheet);

    selectedCell = null;

    cellValueInput.value = "";

    renderSpreadsheet();

    setEditorStatus("Row deleted.");

});


/* =========================================================
   18. DELETE COLUMN
========================================================= */

$("deleteColumnButton").addEventListener("click", () => {

    if (!selectedCell) {

        alert("Select a cell in the column you want to delete.");

        return;

    }

    if (!confirm("Delete the selected column?")) return;

    commitSelectedCell();

    const sheet = workbook.Sheets[activeSheetName];

    const selectedColumn = XLSX.utils.decode_cell(
        selectedCell.address
    ).c;

    const cells = Object.keys(sheet).filter(key => {

        return !key.startsWith("!");

    });

    const updated = {};

    cells.forEach(address => {

        const position = XLSX.utils.decode_cell(address);

        if (position.c < selectedColumn) {

            updated[address] = sheet[address];

        } else if (position.c > selectedColumn) {

            updated[
                XLSX.utils.encode_cell({
                    r: position.r,
                    c: position.c - 1
                })
            ] = sheet[address];

        }

    });

    Object.keys(sheet).forEach(key => {

        if (!key.startsWith("!")) {

            delete sheet[key];

        }

    });

    Object.assign(sheet, updated);

    updateSheetRange(sheet);

    selectedCell = null;

    cellValueInput.value = "";

    renderSpreadsheet();

    setEditorStatus("Column deleted.");

});


/* =========================================================
   19. SEARCH WORKSHEET
========================================================= */

gridSearch.addEventListener("input", () => {

    const query = gridSearch.value.toLowerCase();

    const cells = spreadsheetContainer.querySelectorAll(
        "td"
    );

    cells.forEach(cell => {

        const matches = cell.textContent
            .toLowerCase()
            .includes(query);

        cell.style.backgroundColor =
            query && matches
                ? "#fff1bd"
                : "";

    });

});


/* =========================================================
   20. ADD WORKSHEET
========================================================= */

$("addSheetButton").addEventListener("click", () => {

    const name = prompt("Enter worksheet name:");

    if (!name) return;

    if (workbook.SheetNames.includes(name)) {

        alert("A worksheet with this name already exists.");

        return;

    }

    const sheet = XLSX.utils.aoa_to_sheet([[""]]);

    workbook.SheetNames.push(name);

    workbook.Sheets[name] = sheet;

    activeSheetName = name;

    selectedCell = null;

    renderWorkbookTabs();

    renderSpreadsheet();

    setEditorStatus(
        `Worksheet "${name}" created.`
    );

});


/* =========================================================
   21. DOWNLOAD EXCEL WORKBOOK
========================================================= */

$("downloadWorkbookButton").addEventListener("click", () => {

    if (!workbook) return;

    commitSelectedCell();

    try {

        const output = XLSX.write(workbook, {

            bookType: "xlsx",

            type: "array"

        });

        const blob = new Blob([output], {

            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

        });

        const url = URL.createObjectURL(blob);

        const anchor = document.createElement("a");

        anchor.href = url;

        anchor.download =
            `RailQuota_${divisionSelect.value}_edited.xlsx`;

        anchor.click();

        URL.revokeObjectURL(url);

        setEditorStatus("Workbook downloaded.");

    } catch (error) {

        console.error(error);

        alert("Could not download the workbook.");

    }

});


/* =========================================================
   22. PDF PROCESSING
========================================================= */

async function processPDF(file) {

    if (!window.pdfjsLib) {

        throw new Error("PDF library failed to load.");

    }

    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

    const buffer = await file.arrayBuffer();

    pdfDocument = await pdfjsLib.getDocument({

        data: buffer

    }).promise;

    pdfPageNumber = 1;

    pdfScale = 1.2;

    workbook = null;

    activeSheetName = null;

    sheetTabs.innerHTML = "";

    spreadsheetContainer.innerHTML =
        '<div class="sheet-empty">PDF uploaded. It is available below as a reference document. For editable data, upload the division Excel workbook.</div>';

    $("pdfSection").hidden = false;

    workbookName.textContent = file.name;

    workbookInfo.textContent =
        `${pdfDocument.numPages} PDF page(s)`;

    previewSummary.textContent =
        `Zone: ${zoneSelect.value} | Division: ${divisionSelect.value} | PDF reference`;

    await renderPDFPage();

}


async function renderPDFPage() {

    if (!pdfDocument) return;

    const page = await pdfDocument.getPage(
        pdfPageNumber
    );

    const viewport = page.getViewport({

        scale: pdfScale

    });

    const canvas = $("pdfCanvas");

    const context = canvas.getContext("2d");

    canvas.width = viewport.width;

    canvas.height = viewport.height;

    await page.render({

        canvasContext: context,

        viewport

    }).promise;

    $("pageIndicator").textContent =
        `Page ${pdfPageNumber} of ${pdfDocument.numPages}`;

}


$("previousPage").addEventListener("click", async () => {

    if (!pdfDocument || pdfPageNumber <= 1) return;

    pdfPageNumber--;

    await renderPDFPage();

});


$("nextPage").addEventListener("click", async () => {

    if (
        !pdfDocument ||
        pdfPageNumber >= pdfDocument.numPages
    ) return;

    pdfPageNumber++;

    await renderPDFPage();

});


$("zoomIn").addEventListener("click", async () => {

    if (!pdfDocument) return;

    pdfScale += 0.2;

    await renderPDFPage();

});


$("zoomOut").addEventListener("click", async () => {

    if (!pdfDocument) return;

    pdfScale = Math.max(0.5, pdfScale - 0.2);

    await renderPDFPage();

});


/* =========================================================
   23. CREATE WORKBOOK JSON FOR DATABASE
========================================================= */

function createWorkbookSnapshot() {

    commitSelectedCell();

    if (!workbook) return null;

    const sheets = {};

    workbook.SheetNames.forEach(name => {

        const sheet = workbook.Sheets[name];

        sheets[name] = {

            ref: sheet["!ref"] || "A1",

            merges: sheet["!merges"] || [],

            cols: sheet["!cols"] || [],

            rows: sheet["!rows"] || [],

            cells: {}

        };

        Object.keys(sheet).forEach(address => {

            if (address.startsWith("!")) return;

            const cell = sheet[address];

            sheets[name].cells[address] = {

                v: cell.v ?? null,

                t: cell.t ?? null,

                f: cell.f ?? null,

                w: cell.w ?? null,

                z: cell.z ?? null

            };

        });

    });

    return {

        format: "railquota-workbook-v1",

        sheetNames: [...workbook.SheetNames],

        sheets

    };

}


/* =========================================================
   24. SAVE ORIGINAL / EDITED WORKBOOK TO STORAGE
========================================================= */

async function uploadWorkbookToStorage(file, datasetId) {

    const extension = getExtension(file.name);

    const storagePath =
        `${zoneSelect.value}/${divisionSelect.value}/${datasetId}/${file.name}`;

    const { error } = await supabaseClient.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, file, {

            upsert: true,

            contentType: file.type || undefined

        });

    if (error) throw error;

    return storagePath;

}


async function uploadEditedWorkbook(datasetId) {

    if (!workbook) return null;

    commitSelectedCell();

    const output = XLSX.write(workbook, {

        bookType: "xlsx",

        type: "array"

    });

    const blob = new Blob([output], {

        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

    });

    const path =
        `${zoneSelect.value}/${divisionSelect.value}/${datasetId}/edited-workbook.xlsx`;

    const { error } = await supabaseClient.storage
        .from(STORAGE_BUCKET)
        .upload(path, blob, {

            upsert: true,

            contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

        });

    if (error) throw error;

    return path;

}


/* =========================================================
   25. SAVE DRAFT
========================================================= */

saveDraftButton.addEventListener("click", saveDraft);


async function saveDraft() {

    if (isSaving) return;

    if (!selectedFile) {

        showMessage(
            publishMessage,
            "No uploaded file found.",
            "error"
        );

        return;

    }

    if (!workbook && getExtension(selectedFile.name) !== "pdf") {

        showMessage(
            publishMessage,
            "No workbook is available.",
            "error"
        );

        return;

    }

    isSaving = true;

    setLoading(saveDraftButton, true, "Saving Draft...");

    publishButton.disabled = true;

    showMessage(publishMessage, "");

    try {

        const snapshot = createWorkbookSnapshot();

        let datasetId = savedDatasetId;

        if (!datasetId) {

            const { data, error } = await supabaseClient
                .from("railquota_datasets")
                .insert({

                    zone: zoneSelect.value,

                    division: divisionSelect.value,

                    file_name: selectedFile.name,

                    file_type: getExtension(selectedFile.name).toUpperCase(),

                    records: snapshot,

                    status: "draft",

                    uploaded_by: currentUser.id

                })
                .select("id")
                .single();

            if (error) throw error;

            datasetId = data.id;

            savedDatasetId = datasetId;

        } else {

            const { error } = await supabaseClient
                .from("railquota_datasets")
                .update({

                    records: snapshot,

                    file_name: selectedFile.name,

                    file_type: getExtension(selectedFile.name).toUpperCase()

                })
                .eq("id", datasetId)
                .eq("status", "draft");

            if (error) throw error;

        }

        originalFilePath = await uploadWorkbookToStorage(
            selectedFile,
            datasetId
        );

        const editedPath = await uploadEditedWorkbook(
            datasetId
        );

        const { error: pathError } = await supabaseClient
            .from("railquota_datasets")
            .update({

                file_path: originalFilePath

            })
            .eq("id", datasetId);

        if (pathError) throw pathError;

        publishButton.disabled = false;

        showMessage(
            publishMessage,
            "Draft saved successfully. Review it before publishing.",
            "success"
        );

        await loadDatasets();

    } catch (error) {

        console.error(error);

        showMessage(
            publishMessage,
            error.message,
            "error"
        );

    } finally {

        isSaving = false;

        setLoading(saveDraftButton, false);

    }

}


/* =========================================================
   26. PUBLISH DATASET
========================================================= */

publishButton.addEventListener("click", async () => {

    if (!savedDatasetId) {

        showMessage(
            publishMessage,
            "Save the dataset as a draft first.",
            "error"
        );

        return;

    }

    if (!confirm(
        "Publish this dataset? It will become the current version for this division."
    )) return;

    setLoading(
        publishButton,
        true,
        "Publishing..."
    );

    try {

        const { error } = await supabaseClient.rpc(
            "publish_railquota_dataset",
            {

                p_dataset_id: savedDatasetId

            }
        );

        if (error) throw error;

        showMessage(
            publishMessage,
            "Dataset published successfully!",
            "success"
        );

        publishButton.disabled = true;

        await loadDatasets();

    } catch (error) {

        console.error(error);

        showMessage(
            publishMessage,
            error.message,
            "error"
        );

    } finally {

        setLoading(publishButton, false);

    }

});


/* =========================================================
   27. CANCEL REVIEW
========================================================= */

$("cancelPreviewButton").addEventListener("click", () => {

    if (!confirm("Discard the current review?")) return;

    workbook = null;

    activeSheetName = null;

    selectedFile = null;

    selectedCell = null;

    savedDatasetId = null;

    originalFilePath = null;

    fileInput.value = "";

    selectedFileName.textContent = "No file selected";

    previewPanel.hidden = true;

    pdfDocument = null;

    $("pdfSection").hidden = true;

    showMessage(uploadMessage, "");

    showMessage(publishMessage, "");

    updateUploadButton();

});


/* =========================================================
   28. LOAD DATABASE DATASETS
========================================================= */

async function loadDatasets() {

    await loadCurrentDatasets();

    await loadUploadHistory();

}


async function loadCurrentDatasets() {

    currentDatasets.innerHTML =
        '<p class="loading-text">Loading datasets...</p>';

    try {

        const { data, error } = await supabaseClient
            .from("railquota_current")
            .select(`
                zone,
                division,
                updated_at,
                railquota_datasets (
                    id,
                    file_name,
                    file_type,
                    status,
                    published_at
                )
            `)
            .order("updated_at", {

                ascending: false

            });

        if (error) throw error;

        currentDatasets.innerHTML = "";

        if (!data.length) {

            currentDatasets.innerHTML =
                '<p class="loading-text">No published datasets yet.</p>';

            return;

        }

        data.forEach(item => {

            const dataset = item.railquota_datasets;

            if (!dataset) return;

            const card = createDatasetCard({

                ...dataset,

                zone: item.zone,

                division: item.division,

                updated_at: item.updated_at

            });

            currentDatasets.appendChild(card);

        });

    } catch (error) {

        console.error(error);

        currentDatasets.textContent =
            "Could not load current datasets: " + error.message;

    }

}


/* =========================================================
   29. LOAD UPLOAD HISTORY
========================================================= */

async function loadUploadHistory() {

    uploadHistory.innerHTML =
        '<p class="loading-text">Loading history...</p>';

    try {

        const { data, error } = await supabaseClient
            .from("railquota_datasets")
            .select("*")
            .order("uploaded_at", {

                ascending: false

            })
            .limit(50);

        if (error) throw error;

        uploadHistory.innerHTML = "";

        if (!data.length) {

            uploadHistory.innerHTML =
                '<p class="loading-text">No upload history available.</p>';

            return;

        }

        data.forEach(dataset => {

            uploadHistory.appendChild(
                createDatasetCard(dataset)
            );

        });

    } catch (error) {

        console.error(error);

        uploadHistory.textContent =
            "Could not load upload history: " + error.message;

    }

}


/* =========================================================
   30. DATASET CARD
========================================================= */

function createDatasetCard(dataset) {

    const card = document.createElement("div");

    card.className = "dataset-card";

    const title = document.createElement("h3");

    title.textContent =
        `${dataset.zone} · ${dataset.division}`;

    const filename = document.createElement("p");

    filename.textContent =
        dataset.file_name || "Unnamed dataset";

    const status = document.createElement("span");

    status.textContent =
        dataset.status || "Unknown";

    status.className =
        `dataset-status ${dataset.status || ""}`;

    const date = document.createElement("p");

    date.textContent =
        dataset.uploaded_at
            ? new Date(dataset.uploaded_at).toLocaleString()
            : "";

    card.appendChild(title);

    card.appendChild(filename);

    card.appendChild(status);

    card.appendChild(date);

    return card;

}


/* =========================================================
   31. REFRESH DATASETS
========================================================= */

$("refreshDatasetsButton").addEventListener(
    "click",
    loadDatasets
);


/* =========================================================
   32. INITIALISE APPLICATION
========================================================= */

async function initialiseAdmin() {

    try {

        await checkAdminAccess();

    } catch (error) {

        console.error(error);

        showLogin();

    }

}


initialiseAdmin();
