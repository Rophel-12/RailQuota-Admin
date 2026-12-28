/* =========================================================
   RAILQUOTA ADMIN
   EXCEL-ONLY WORKBOOK EDITOR
   VERSION 3.0 - DRAFT MANAGEMENT
========================================================= */


/* =========================================================
   1. SUPABASE
========================================================= */

const SUPABASE_URL =
    "https://veluyxzcrxnpuezhiury.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_JpeqU8XNZOsmH_BLLREbyQ_eZ9KtB9A";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const STORAGE_BUCKET = "railquota-files";


/* =========================================================
   2. GLOBAL STATE
========================================================= */

let currentUser = null;
let selectedFile = null;
let workbook = null;
let activeSheetName = null;
let selectedCell = null;
let savedDatasetId = null;
let review = null;
let isSaving = false;
let isDirty = false;


/* =========================================================
   3. DIVISIONS
========================================================= */

const DIVISIONS = {
    NCR: ["Jhansi", "Agra", "Prayagraj"],
    WCR: ["Jabalpur", "Bhopal", "Kota"]
};


/* =========================================================
   4. DOM HELPERS
========================================================= */

const $ = id => document.getElementById(id);

const loginScreen = $("loginScreen");
const dashboard = $("dashboard");

const loginForm = $("loginForm");
const loginButton = $("loginButton");
const loginMessage = $("loginMessage");

const signupForm = $("signupForm");

const zoneSelect = $("zoneSelect");
const divisionSelect = $("divisionSelect");

const fileInput = $("fileInput");
const dropArea = $("fileDropArea");
const uploadForm = $("uploadForm");
const uploadButton = $("uploadButton");

const selectedFileName = $("selectedFileName");
const uploadMessage = $("uploadMessage");

const previewPanel = $("previewPanel");
const previewSummary = $("previewSummary");

const workbookName = $("workbookName");
const workbookInfo = $("workbookInfo");

const sheetTabs = $("sheetTabs");
const spreadsheetContainer = $("spreadsheetContainer");

const gridSearch = $("gridSearch");
const selectedCellAddress = $("selectedCellAddress");
const cellValueInput = $("cellValueInput");

const saveDraftButton = $("saveDraftButton");
const publishButton = $("publishButton");
const publishMessage = $("publishMessage");

const currentDatasets = $("currentDatasets");
const uploadHistory = $("uploadHistory");


function setEditorStatus(message) {

    const status = $("editorStatus");

    if (status) {
        status.textContent = message;
    }
}


/* =========================================================
   5. HELPERS
========================================================= */

function showMessage(element, message, type = "") {

    if (!element) return;

    element.textContent = message;
    element.className = "message";

    if (type) {
        element.classList.add(type);
    }
}


function setLoading(button, loading, text) {

    if (!button) return;

    if (!button.dataset.originalText) {

        button.dataset.originalText =
            button.textContent;
    }

    button.disabled = loading;

    button.textContent = loading
        ? text
        : button.dataset.originalText;
}


function getExtension(filename) {

    return filename
        .split(".")
        .pop()
        .toLowerCase();
}


function markDirty() {

    isDirty = true;

    if (publishButton) {
        publishButton.disabled = true;
    }

    setEditorStatus(
        "Unsaved changes. Save a new draft before publishing."
    );
}


function updateUploadButton() {

    uploadButton.disabled = !(
        zoneSelect.value &&
        divisionSelect.value &&
        selectedFile
    );
}


/* =========================================================
   6. SIGNUP
   PRESERVED EXISTING FUNCTIONALITY
========================================================= */

if (signupForm) {

    signupForm.addEventListener("submit", async event => {

        event.preventDefault();

        const button = $("signupButton");
        const message = $("signupMessage");

        setLoading(button, true, "Creating Account...");

        try {

            const { error } =
                await supabaseClient.auth.signUp({

                    email: $("signupEmail").value.trim(),

                    password: $("signupPassword").value

                });

            if (error) throw error;

            showMessage(
                message,
                "Account created! Ask the administrator to grant admin access.",
                "success"
            );

        } catch (error) {

            showMessage(message, error.message, "error");

        } finally {

            setLoading(button, false);
        }
    });
}


/* =========================================================
   7. AUTHENTICATION
   PRESERVED EXISTING FUNCTIONALITY
========================================================= */

function showLogin() {

    loginScreen.hidden = false;
    dashboard.hidden = true;
}


function showDashboard() {

    loginScreen.hidden = true;
    dashboard.hidden = false;
}


async function verifyAdmin() {

    const { data: { session }, error } =
        await supabaseClient.auth.getSession();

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


loginForm.addEventListener("submit", async event => {

    event.preventDefault();

    setLoading(loginButton, true, "Signing In...");

    showMessage(loginMessage, "");

    try {

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({

                email: $("adminEmail").value.trim(),

                password: $("adminPassword").value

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


$("logoutButton").addEventListener("click", async () => {

    await supabaseClient.auth.signOut();

    currentUser = null;

    showLogin();
});


supabaseClient.auth.onAuthStateChange((event, session) => {

    if (event === "SIGNED_OUT") {

        currentUser = null;

        showLogin();
    }
});


/* =========================================================
   8. ZONE AND DIVISION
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


/* =========================================================
   9. FILE SELECTION
========================================================= */

function selectFile(file) {

    if (!file) return;

    const extension = getExtension(file.name);

    if (!["xlsx", "xls"].includes(extension)) {

        showMessage(
            uploadMessage,
            "Only Excel files (.xlsx and .xls) are accepted.",
            "error"
        );

        return;
    }

    if (file.size > 20 * 1024 * 1024) {

        showMessage(
            uploadMessage,
            "The file must be smaller than 20 MB.",
            "error"
        );

        return;
    }

    selectedFile = file;

    selectedFileName.textContent = file.name;

    showMessage(uploadMessage, "");

    updateUploadButton();
}


fileInput.addEventListener("change", () => {

    selectFile(fileInput.files[0]);
});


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

    selectFile(event.dataTransfer.files[0]);
});


/* =========================================================
   10. PROCESS EXCEL
========================================================= */

uploadForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!selectedFile) return;

    if (!zoneSelect.value || !divisionSelect.value) return;

    if (!window.XLSX) {

        showMessage(
            uploadMessage,
            "Excel library failed to load. Refresh the page.",
            "error"
        );

        return;
    }

    setLoading(uploadButton, true, "Reading Workbook...");

    showMessage(uploadMessage, "");

    try {

        const buffer = await selectedFile.arrayBuffer();

        workbook = XLSX.read(buffer, {

            type: "array",

            cellDates: true,

            cellFormula: true,

            cellNF: true,

            cellStyles: true

        });

        if (!workbook.SheetNames.length) {

            throw new Error(
                "This workbook contains no worksheets."
            );
        }

        activeSheetName = workbook.SheetNames[0];

        selectedCell = null;

        savedDatasetId = null;

        isDirty = false;

        review = {

            file: selectedFile,

            zone: zoneSelect.value,

            division: divisionSelect.value

        };

        workbookName.textContent = selectedFile.name;

        workbookInfo.textContent =
            `${workbook.SheetNames.length} worksheet(s)`;

        previewSummary.textContent =
            `Zone: ${review.zone} | Division: ${review.division} | ` +
            `Worksheets: ${workbook.SheetNames.join(", ")}`;

        renderSheetTabs();

        renderSpreadsheet();

        previewPanel.hidden = false;

        publishButton.disabled = true;

        showMessage(
            uploadMessage,
            "Workbook loaded successfully. Review the spreadsheet below.",
            "success"
        );

        setEditorStatus("Workbook loaded. Ready for editing.");

        previewPanel.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {

        console.error(error);

        showMessage(
            uploadMessage,
            error.message || "Could not read this Excel file.",
            "error"
        );

    } finally {

        setLoading(uploadButton, false);

        updateUploadButton();
    }
});


/* =========================================================
   11. WORKSHEET TABS
========================================================= */

function renderSheetTabs() {

    sheetTabs.innerHTML = "";

    workbook.SheetNames.forEach(name => {

        const button = document.createElement("button");

        button.type = "button";

        button.textContent = name;

        button.classList.toggle(
            "active",
            name === activeSheetName
        );

        button.addEventListener("click", () => {

            commitSelectedCell();

            activeSheetName = name;

            selectedCell = null;

            cellValueInput.value = "";

            selectedCellAddress.textContent = "—";

            renderSheetTabs();

            renderSpreadsheet();
        });

        sheetTabs.appendChild(button);
    });
}


/* =========================================================
   12. CELL DISPLAY
========================================================= */

function displayCell(cell) {

    if (!cell || cell.v === undefined || cell.v === null) {
        return "";
    }

    return cell.w !== undefined
        ? String(cell.w)
        : String(cell.v);
}


/* =========================================================
   13. RENDER SPREADSHEET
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

        th.textContent = XLSX.utils.encode_col(col);

        headerRow.appendChild(th);
    }

    thead.appendChild(headerRow);

    table.appendChild(thead);

    const tbody = document.createElement("tbody");

    for (let row = range.s.r; row <= range.e.r; row++) {

        const tr = document.createElement("tr");

        const rowNumber = document.createElement("th");

        rowNumber.className = "row-number";

        rowNumber.textContent = row + 1;

        tr.appendChild(rowNumber);

        for (let col = range.s.c; col <= range.e.c; col++) {

            const address = XLSX.utils.encode_cell({
                r: row,
                c: col
            });

            const td = document.createElement("td");

            td.dataset.address = address;

            td.textContent = displayCell(sheet[address]);

            if (
                selectedCell &&
                selectedCell.address === address &&
                selectedCell.sheetName === activeSheetName
            ) {
                td.classList.add("selected");
            }

            const query = gridSearch.value.trim().toLowerCase();

            if (
                query &&
                td.textContent.toLowerCase().includes(query)
            ) {
                td.style.background = "#fff1bd";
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

    if (
        range.e.r === 0 &&
        range.e.c === 0 &&
        !sheet.A1
    ) {

        spreadsheetContainer.innerHTML =
            '<div class="sheet-empty">This worksheet is empty.</div>';
    }
}


/* =========================================================
   14. SELECT AND EDIT CELL
========================================================= */

function selectCell(address) {

    commitSelectedCell();

    const sheet = workbook.Sheets[activeSheetName];

    const cell = sheet[address];

    selectedCell = {

        address,

        sheetName: activeSheetName

    };

    selectedCellAddress.textContent = address;

    cellValueInput.value = cell
        ? cell.f
            ? "=" + cell.f
            : cell.v ?? ""
        : "";

    renderSpreadsheet();

    cellValueInput.focus();
}


function commitSelectedCell() {

    if (!selectedCell || !workbook) return;

    const sheet = workbook.Sheets[
        selectedCell.sheetName
    ];

    if (!sheet) return;

    const address = selectedCell.address;

    const value = cellValueInput.value;

    const existing = sheet[address] || {};

    const oldValue = existing.f
        ? "=" + existing.f
        : existing.v ?? "";

    if (String(value) === String(oldValue)) return;

    if (value === "") {

        delete sheet[address];

    } else if (value.startsWith("=")) {

        sheet[address] = {

            ...existing,

            f: value.slice(1),

            t: "n"

        };

        delete sheet[address].w;

    } else {

        const newCell = {

            ...existing,

            v: value,

            t: "s"

        };

        delete newCell.f;

        delete newCell.w;

        sheet[address] = newCell;
    }

    updateSheetRange(sheet);

    markDirty();
}


cellValueInput.addEventListener("input", markDirty);

cellValueInput.addEventListener("change", () => {

    commitSelectedCell();

    renderSpreadsheet();
});


cellValueInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {

        commitSelectedCell();

        renderSpreadsheet();
    }
});


/* =========================================================
   15. UPDATE RANGE
========================================================= */

function updateSheetRange(sheet) {

    const addresses = Object.keys(sheet).filter(key =>
        !key.startsWith("!")
    );

    if (!addresses.length) {

        sheet["!ref"] = "A1";

        return;
    }

    const positions = addresses.map(address =>
        XLSX.utils.decode_cell(address)
    );

    const range = {

        s: {

            r: Math.min(...positions.map(p => p.r)),

            c: Math.min(...positions.map(p => p.c))

        },

        e: {

            r: Math.max(...positions.map(p => p.r)),

            c: Math.max(...positions.map(p => p.c))

        }

    };

    sheet["!ref"] = XLSX.utils.encode_range(range);
}


/* =========================================================
   16. ADD ROW
========================================================= */

$("addRowButton").addEventListener("click", () => {

    commitSelectedCell();

    const sheet = workbook.Sheets[activeSheetName];

    const range = XLSX.utils.decode_range(
        sheet["!ref"] || "A1"
    );

    range.e.r++;

    sheet["!ref"] = XLSX.utils.encode_range(range);

    markDirty();

    renderSpreadsheet();
});


/* =========================================================
   17. ADD COLUMN
========================================================= */

$("addColumnButton").addEventListener("click", () => {

    commitSelectedCell();

    const sheet = workbook.Sheets[activeSheetName];

    const range = XLSX.utils.decode_range(
        sheet["!ref"] || "A1"
    );

    range.e.c++;

    sheet["!ref"] = XLSX.utils.encode_range(range);

    markDirty();

    renderSpreadsheet();
});


/* =========================================================
   18. DELETE ROW
========================================================= */

$("deleteRowButton").addEventListener("click", () => {

    if (!selectedCell) {

        alert("Select a cell in the row first.");

        return;
    }

    if (!confirm("Delete this entire row?")) return;

    commitSelectedCell();

    const sheet = workbook.Sheets[activeSheetName];

    const row = XLSX.utils.decode_cell(
        selectedCell.address
    ).r;

    const updated = {};

    Object.keys(sheet).forEach(address => {

        if (address.startsWith("!")) return;

        const pos = XLSX.utils.decode_cell(address);

        if (pos.r < row) {

            updated[address] = sheet[address];

        }

        if (pos.r > row) {

            updated[
                XLSX.utils.encode_cell({
                    r: pos.r - 1,
                    c: pos.c
                })
            ] = sheet[address];
        }
    });

    Object.keys(sheet).forEach(key => {

        if (!key.startsWith("!")) delete sheet[key];

    });

    Object.assign(sheet, updated);

    if (sheet["!merges"]) {

        sheet["!merges"] = sheet["!merges"]

            .filter(m => m.e.r !== row)

            .map(m => {

                const merge = {

                    s: { ...m.s },

                    e: { ...m.e }

                };

                if (merge.s.r > row) merge.s.r--;

                if (merge.e.r > row) merge.e.r--;

                return merge;
            });
    }

    selectedCell = null;

    cellValueInput.value = "";

    updateSheetRange(sheet);

    markDirty();

    renderSpreadsheet();
});


/* =========================================================
   19. DELETE COLUMN
========================================================= */

$("deleteColumnButton").addEventListener("click", () => {

    if (!selectedCell) {

        alert("Select a cell in the column first.");

        return;
    }

    if (!confirm("Delete this entire column?")) return;

    commitSelectedCell();

    const sheet = workbook.Sheets[activeSheetName];

    const col = XLSX.utils.decode_cell(
        selectedCell.address
    ).c;

    const updated = {};

    Object.keys(sheet).forEach(address => {

        if (address.startsWith("!")) return;

        const pos = XLSX.utils.decode_cell(address);

        if (pos.c < col) {

            updated[address] = sheet[address];

        }

        if (pos.c > col) {

            updated[
                XLSX.utils.encode_cell({
                    r: pos.r,
                    c: pos.c - 1
                })
            ] = sheet[address];
        }
    });

    Object.keys(sheet).forEach(key => {

        if (!key.startsWith("!")) delete sheet[key];

    });

    Object.assign(sheet, updated);

    if (sheet["!merges"]) {

        sheet["!merges"] = sheet["!merges"]

            .filter(m => m.e.c !== col)

            .map(m => {

                const merge = {

                    s: { ...m.s },

                    e: { ...m.e }

                };

                if (merge.s.c > col) merge.s.c--;

                if (merge.e.c > col) merge.e.c--;

                return merge;
            });
    }

    selectedCell = null;

    cellValueInput.value = "";

    updateSheetRange(sheet);

    markDirty();

    renderSpreadsheet();
});


/* =========================================================
   20. SEARCH
========================================================= */

gridSearch.addEventListener("input", renderSpreadsheet);


/* =========================================================
   21. ADD WORKSHEET
========================================================= */

$("addSheetButton").addEventListener("click", () => {

    const name = prompt("Enter the new worksheet name:");

    if (!name) return;

    if (
        name.length > 31 ||
        /[\\/?*\[\]:]/.test(name)
    ) {

        alert(
            "Invalid worksheet name. Excel sheet names must be 31 characters or fewer."
        );

        return;
    }

    if (
        workbook.SheetNames.some(
            existing => existing.toLowerCase() === name.toLowerCase()
        )
    ) {

        alert("A worksheet with this name already exists.");

        return;
    }

    commitSelectedCell();

    workbook.SheetNames.push(name);

    workbook.Sheets[name] = XLSX.utils.aoa_to_sheet([
        [""]
    ]);

    activeSheetName = name;

    selectedCell = null;

    markDirty();

    renderSheetTabs();

    renderSpreadsheet();
});


/* =========================================================
   22. DOWNLOAD EDITED EXCEL
========================================================= */

$("downloadWorkbookButton").addEventListener("click", () => {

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
            `RailQuota_${review.division}_edited.xlsx`;

        anchor.click();

        URL.revokeObjectURL(url);

    } catch (error) {

        alert(
            "Could not download workbook: " + error.message
        );
    }
});


/* =========================================================
   23. DATABASE SNAPSHOT
========================================================= */

function createWorkbookSnapshot() {

    commitSelectedCell();

    const sheets = {};

    workbook.SheetNames.forEach(name => {

        const sheet = workbook.Sheets[name];

        const cells = {};

        Object.keys(sheet).forEach(address => {

            if (address.startsWith("!")) return;

            const cell = sheet[address];

            cells[address] = {

                v: cell.v ?? null,

                t: cell.t ?? null,

                f: cell.f ?? null,

                w: cell.w ?? null,

                z: cell.z ?? null

            };
        });

        sheets[name] = {

            ref: sheet["!ref"] || "A1",

            merges: sheet["!merges"] || [],

            cols: sheet["!cols"] || [],

            rows: sheet["!rows"] || [],

            cells

        };
    });

    return {

        format: "railquota-workbook-v1",

        sheetNames: [...workbook.SheetNames],

        sheets

    };
}


/* =========================================================
   24. UPLOAD ORIGINAL FILE
========================================================= */

async function uploadOriginalFile(datasetId) {

    const safeName = review.file.name.replace(
        /[^\w.\-]+/g,
        "_"
    );

    const path =
        `${review.zone}/${review.division}/${datasetId}/original-${safeName}`;

    const { error } = await supabaseClient.storage

        .from(STORAGE_BUCKET)

        .upload(path, review.file, {

            upsert: true,

            contentType: review.file.type || undefined

        });

    if (error) throw error;

    return path;
}


/* =========================================================
   25. UPLOAD EDITED EXCEL
========================================================= */

async function uploadEditedFile(datasetId) {

    commitSelectedCell();

    const output = XLSX.write(workbook, {

        bookType: "xlsx",

        type: "array"

    });

    const blob = new Blob([output], {

        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

    });

    const path =
        `${review.zone}/${review.division}/${datasetId}/edited-workbook.xlsx`;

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
   26. EXTRACT TRAIN RECORDS
========================================================= */

function cleanCell(value) {

    return String(value ?? "")

        .replace(/\r?\n/g, " ")

        .replace(/\s+/g, " ")

        .trim();
}


function normalizeHeader(value) {

    return cleanCell(value)

        .toLowerCase()

        .replace(/[.\s_-]/g, "");
}


function cleanTrainNumber(value) {

    let number = cleanCell(value);

    number = number.replace(/\s*\/\s*/g, "/");

    number = number.replace(/\s+/g, "");

    if (!/^\d{4,6}(?:\/\d{1,6})*$/.test(number)) {

        return "";
    }

    return number;
}


function getStationName(title) {

    const match = title.match(
        /FROM\s+(.+?)\s*STATION/i
    );

    if (!match) return "";

    let station = cleanCell(match[1]);

    const upper = station.toUpperCase();

    if (upper === "AGRA CANTT") return "Agra Cantt";

    if (upper === "AGRAFORT") return "Agra Fort";

    if (upper.startsWith("MATHURA")) {
        return "Mathura Junction";
    }

    return station;
}


function isCoachQuotaHeader(value) {

    const header = normalizeHeader(value);

    // Common coach/quota headings used by the different division workbooks.
    // Includes Bhopal's IA, 2A, 3A, 3E, SL, EC, CC and 2S headings,
    // as well as the Agra-style I-AC, 2-AC, 3-AC and 3E/SL headings.

    return new Set([
        "ia", "iac", "1a", "1ac", "firstac",
        "2a", "2ac", "secondac",
        "3a", "3ac", "thirdac",
        "3e", "3ec", "3esl", "3eac",
        "sl", "sleeper", "sleeperclass",
        "ec", "executivechair", "executivechaircar",
        "cc", "chaircar",
        "2s", "secondsitting",
        "gen", "general", "gs"
    ]).has(header);
}


function extractTrainRecords(sourceWorkbook, zone, division) {

    const records = [];

    sourceWorkbook.SheetNames.forEach(sheetName => {

        const sheet = sourceWorkbook.Sheets[sheetName];

        const rows = XLSX.utils.sheet_to_json(sheet, {
            header: 1,
            defval: "",
            raw: false,
            blankrows: false
        });

        let activeStation = "";
        let columns = null;

        rows.forEach((row, rowIndex) => {

            const rowText = row.map(cleanCell).join(" ");

            // Existing station-section detection for workbooks such as Agra.
            if (
                /EMERGENCY QUOTA/i.test(rowText) &&
                /FROM/i.test(rowText)
            ) {
                activeStation = getStationName(rowText);
                columns = null;
                return;
            }

            const headers = row.map(normalizeHeader);

            // Recognise the common heading variants used across divisions.
            const trainIndex = headers.findIndex(header =>
                ["tno", "trainno", "trainnumber"].includes(header)
            );

            if (trainIndex !== -1) {

                const arrivalIndex = headers.findIndex(header =>
                    header.includes("arrival") || header.includes("arriva")
                );

                const departureIndex = headers.findIndex(header =>
                    [
                        "deptime",
                        "departuretime",
                        "depttime",
                        "departure",
                        "deptimehrs"
                    ].includes(header) ||
                    (header.startsWith("dep") && header.includes("time"))
                );

                const destinationIndex = headers.findIndex(header =>
                    ["destn", "destination", "dest"].includes(header)
                );

                const frequencyIndex = headers.findIndex(header =>
                    [
                        "days",
                        "day",
                        "frequency",
                        "traindays",
                        "trainday",
                        "runningdays"
                    ].includes(header)
                );

                const allotmentIndex = headers.findIndex(header =>
                    header.includes("allotment")
                );

                const quotaColumns = [];
                const quotaIndexes = new Set();

                // Recognise coach headings wherever they appear.
                // Bhopal has no Destn column, so this must not depend on it.
                headers.forEach((header, index) => {

                    if (isCoachQuotaHeader(header)) {

                        quotaColumns.push({

                            index,

                            name: cleanCell(row[index])

                        });

                        quotaIndexes.add(index);
                    }
                });

                // Preserve support for custom coach headings in Agra-style
                // workbooks between Destn and Allotment.
                if (destinationIndex !== -1) {

                    const endIndex = allotmentIndex !== -1
                        ? allotmentIndex
                        : headers.length;

                    for (
                        let i = destinationIndex + 1;
                        i < endIndex;
                        i++
                    ) {

                        const label = cleanCell(row[i]);

                        if (label && !quotaIndexes.has(i)) {

                            quotaColumns.push({

                                index: i,

                                name: label

                            });

                            quotaIndexes.add(i);
                        }
                    }
                }

                columns = {

                    trainIndex,

                    arrivalIndex,

                    departureIndex,

                    destinationIndex,

                    frequencyIndex,

                    quotaColumns

                };

                return;
            }

            // Ignore title rows and notes until a valid header is found.
            // A later header row replaces the previous one, supporting
            // special-train sections in the same worksheet.
            if (!columns) return;

            const trainNumber = cleanTrainNumber(
                row[columns.trainIndex]
            );

            if (!trainNumber) return;

            const quotas = {};

            columns.quotaColumns.forEach(column => {

                const value = cleanCell(row[column.index]);

                // Preserve 0, -, --, -. and other supplied values.
                if (value !== "") {

                    quotas[column.name] = value;
                }
            });

            records.push({

                zone,

                division,

                train_number: trainNumber,

                origin: "",

                destination: columns.destinationIndex !== -1
                    ? cleanCell(row[columns.destinationIndex])
                    : "",

                station_code: "",

                station_name: activeStation,

                arrival_time: columns.arrivalIndex !== -1
                    ? cleanCell(row[columns.arrivalIndex])
                    : "",

                departure_time: columns.departureIndex !== -1
                    ? cleanCell(row[columns.departureIndex])
                    : "",

                frequency: columns.frequencyIndex !== -1
                    ? cleanCell(row[columns.frequencyIndex])
                    : "",

                coach_quotas: quotas,

                source_sheet: sheetName,

                source_row: rowIndex + 1

            });
        });
    });

    return records;
}


/* =========================================================
   27. SAVE STRUCTURED TRAIN RECORDS
========================================================= */

async function saveStructuredTrainRecords(datasetId) {

    const records = extractTrainRecords(

        workbook,

        review.zone,

        review.division

    );

    if (!records.length) {

        throw new Error(
            "No train records detected. Check the workbook headers."
        );
    }

    const { error: deleteError } = await supabaseClient

        .from("railquota_trains")

        .delete()

        .eq("dataset_id", datasetId);

    if (deleteError) throw deleteError;

    const finalRecords = records.map(record => ({

        ...record,

        dataset_id: datasetId

    }));

    for (let i = 0; i < finalRecords.length; i += 500) {

        const batch = finalRecords.slice(i, i + 500);

        const { error } = await supabaseClient

            .from("railquota_trains")

            .insert(batch);

        if (error) throw error;
    }

    console.log(
        `Successfully extracted ${records.length} train records.`
    );

    return records.length;
}


/* =========================================================
   28. SAVE DRAFT
========================================================= */

$("saveDraftButton").addEventListener("click", saveDraft);


async function saveDraft() {

    if (isSaving || !review || !workbook) return;

    isSaving = true;

    setLoading(saveDraftButton, true, "Saving...");

    publishButton.disabled = true;

    showMessage(publishMessage, "");

    try {

        const snapshot = createWorkbookSnapshot();

        let datasetId = savedDatasetId;

        if (!datasetId) {

            const { data, error } = await supabaseClient

                .from("railquota_datasets")

                .insert({

                    zone: review.zone,

                    division: review.division,

                    file_name: review.file.name,

                    file_type: getExtension(
                        review.file.name
                    ).toUpperCase(),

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

            const { data, error } = await supabaseClient

                .from("railquota_datasets")

                .update({

                    records: snapshot,

                    file_name: review.file.name,

                    file_type: getExtension(
                        review.file.name
                    ).toUpperCase()

                })

                .eq("id", datasetId)

                .eq("status", "draft")

                .select("id")

                .single();

            if (error) throw error;

            if (!data) {

                throw new Error(
                    "Draft could not be updated."
                );
            }
        }

        const originalPath = await uploadOriginalFile(datasetId);

        await uploadEditedFile(datasetId);

        const { error: pathError } = await supabaseClient

            .from("railquota_datasets")

            .update({

                file_path: originalPath

            })

            .eq("id", datasetId)

            .eq("status", "draft");

        if (pathError) throw pathError;

        setEditorStatus(
            "Extracting train and quota information..."
        );

        const totalRecords =
            await saveStructuredTrainRecords(datasetId);

        isDirty = false;

        publishButton.disabled = false;

        setEditorStatus(
            `Draft saved. ${totalRecords} train records extracted successfully.`
        );

        showMessage(

            publishMessage,

            `Draft saved successfully! ${totalRecords} train records extracted. You can now publish this dataset.`,

            "success"

        );

        await loadDatasets();

    } catch (error) {

        console.error(error);

        showMessage(

            publishMessage,

            "Could not save draft: " + error.message,

            "error"

        );

    } finally {

        isSaving = false;

        setLoading(saveDraftButton, false);
    }
}


/* =========================================================
   29. PUBLISH DATASET
========================================================= */

async function publishDataset(datasetId, division) {

    const confirmed = confirm(

        `Publish the ${division} dataset?\n\n` +

        "The previously published version will be archived."

    );

    if (!confirmed) return false;

    try {

        const { error } = await supabaseClient.rpc(

            "publish_railquota_dataset",

            {
                p_dataset_id: datasetId
            }

        );

        if (error) throw error;

        showMessage(

            publishMessage,

            "Published successfully! The new dataset is now the current version.",

            "success"

        );

        setEditorStatus(
            "Dataset published successfully."
        );

        if (savedDatasetId === datasetId) {

            savedDatasetId = null;

            publishButton.disabled = true;
        }

        await loadDatasets();

        return true;

    } catch (error) {

        console.error(error);

        alert(
            "Publishing failed: " + error.message
        );

        return false;
    }
}


/* =========================================================
   30. PREVIEW PUBLISH BUTTON
========================================================= */

publishButton.addEventListener("click", async () => {

    if (!savedDatasetId) {

        showMessage(

            publishMessage,

            "Save the workbook as a draft first.",

            "error"

        );

        return;
    }

    if (isDirty) {

        showMessage(

            publishMessage,

            "You have unsaved changes. Save the draft again first.",

            "error"

        );

        return;
    }

    setLoading(
        publishButton,
        true,
        "Publishing..."
    );

    await publishDataset(
        savedDatasetId,
        review.division
    );

    setLoading(publishButton, false);

    if (!savedDatasetId) {

        publishButton.disabled = true;
    }
});


/* =========================================================
   31. STORAGE CLEANUP
   RECURSIVELY FIND ALL FILES IN A DRAFT FOLDER
========================================================= */

async function getAllStorageFiles(folderPath) {

    const allPaths = [];

    async function scanFolder(path) {

        let offset = 0;

        const limit = 100;

        while (true) {

            const { data, error } = await supabaseClient.storage

                .from(STORAGE_BUCKET)

                .list(path, {

                    limit,

                    offset

                });

            if (error) throw error;

            if (!data || data.length === 0) break;

            for (const item of data) {

                const itemPath = `${path}/${item.name}`;

                // Storage folders have no file ID.
                // Files have an ID.
                if (item.id === null) {

                    await scanFolder(itemPath);

                } else {

                    allPaths.push(itemPath);
                }
            }

            if (data.length < limit) break;

            offset += limit;
        }
    }

    await scanFolder(folderPath);

    return allPaths;
}


async function removeDraftStorageFiles(dataset) {

    const folder =
        `${dataset.zone}/${dataset.division}/${dataset.id}`;

    const paths = await getAllStorageFiles(folder);

    if (!paths.length) {

        console.log("No Storage files found for this draft.");

        return;
    }

    // Supabase Storage accepts batches.
    // Remove files in groups of 100.
    for (let i = 0; i < paths.length; i += 100) {

        const batch = paths.slice(i, i + 100);

        const { error } = await supabaseClient.storage

            .from(STORAGE_BUCKET)

            .remove(batch);

        if (error) throw error;
    }

    console.log(
        `Removed ${paths.length} Storage files for draft ${dataset.id}.`
    );
}


/* =========================================================
   32. DELETE DRAFT
========================================================= */

async function deleteDraft(dataset) {

    // Never allow published or archived datasets to be deleted.
    if (dataset.status !== "draft") {

        alert("Only draft datasets can be deleted.");

        return;
    }

    const confirmed = confirm(

        `Delete this draft permanently?\n\n` +

        `${dataset.zone} · ${dataset.division}\n` +

        `${dataset.file_name}\n\n` +

        "Its associated train records and uploaded files will also be deleted.\n\n" +

        "This action cannot be undone."

    );

    if (!confirmed) return;

    try {

        // Verify the dataset still exists and is a draft.
        const { data: existing, error: checkError } =
            await supabaseClient

                .from("railquota_datasets")

                .select("id, status, zone, division")

                .eq("id", dataset.id)

                .eq("status", "draft")

                .maybeSingle();

        if (checkError) throw checkError;

        if (!existing) {

            throw new Error(
                "This draft no longer exists or is no longer a draft."
            );
        }

        // Remove Storage files FIRST.
        // If Storage cleanup fails, the database dataset
        // will not be deleted.
        await removeDraftStorageFiles(dataset);

        // Delete the draft database record.
        // railquota_trains rows are deleted automatically
        // through ON DELETE CASCADE.
        const { data, error } = await supabaseClient

            .from("railquota_datasets")

            .delete()

            .eq("id", dataset.id)

            .eq("status", "draft")

            .select("id");

        if (error) throw error;

        if (!data || !data.length) {

            throw new Error(
                "Draft could not be deleted. It may have changed status."
            );
        }

        // Clear editor reference if this draft is open.
        if (savedDatasetId === dataset.id) {

            savedDatasetId = null;

            publishButton.disabled = true;

            setEditorStatus(
                "The open draft was deleted."
            );
        }

        alert("Draft deleted successfully!");

        await loadDatasets();

    } catch (error) {

        console.error(error);

        alert(
            "Could not delete draft: " + error.message
        );
    }
}


/* =========================================================
   33. CANCEL REVIEW
========================================================= */

$("cancelPreviewButton").addEventListener("click", () => {

    if (!confirm("Discard this current review?")) return;

    workbook = null;

    activeSheetName = null;

    selectedCell = null;

    selectedFile = null;

    savedDatasetId = null;

    review = null;

    isDirty = false;

    fileInput.value = "";

    selectedFileName.textContent = "No file selected";

    previewPanel.hidden = true;

    cellValueInput.value = "";

    showMessage(uploadMessage, "");

    showMessage(publishMessage, "");

    updateUploadButton();
});


/* =========================================================
   34. LOAD DATASETS
========================================================= */

async function loadDatasets() {

    await loadCurrentDatasets();

    await loadUploadHistory();
}


/* =========================================================
   35. CURRENT DATASETS
========================================================= */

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

        if (!data || !data.length) {

            currentDatasets.innerHTML =

                '<p class="loading-text">No published datasets yet.</p>';

            return;
        }

        data.forEach(item => {

            if (!item.railquota_datasets) return;

            currentDatasets.appendChild(

                createDatasetCard({

                    ...item.railquota_datasets,

                    zone: item.zone,

                    division: item.division,

                    uploaded_at: item.updated_at

                })

            );
        });

    } catch (error) {

        console.error(error);

        currentDatasets.textContent =

            "Could not load datasets: " + error.message;
    }
}


/* =========================================================
   36. UPLOAD HISTORY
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

        if (!data || !data.length) {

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

            "Could not load history: " + error.message;
    }
}


/* =========================================================
   37. DATASET CARD
========================================================= */

function createDatasetCard(dataset) {

    const card = document.createElement("div");

    card.className = "dataset-item";

    // DATASET INFORMATION
    const info = document.createElement("div");

    info.className = "dataset-info";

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
        `dataset-badge ${dataset.status || ""}`;

    const date = document.createElement("p");

    date.textContent = dataset.uploaded_at

        ? new Date(dataset.uploaded_at).toLocaleString()

        : "";

    info.append(
        title,
        filename,
        status,
        date
    );

    card.appendChild(info);

    // Only drafts receive Publish and Delete buttons.
    if (dataset.status === "draft") {

        const actions = document.createElement("div");

        actions.className = "dataset-actions";

        // PUBLISH
        const publishDraftButton =
            document.createElement("button");

        publishDraftButton.type = "button";

        publishDraftButton.textContent = "Publish";

        publishDraftButton.className =
            "dataset-action-btn publish-draft-btn";

        publishDraftButton.addEventListener(
            "click",
            async () => {

                publishDraftButton.disabled = true;

                publishDraftButton.textContent =
                    "Publishing...";

                const success = await publishDataset(
                    dataset.id,
                    dataset.division
                );

                if (!success) {

                    publishDraftButton.disabled = false;

                    publishDraftButton.textContent = "Publish";
                }
            }
        );

        // DELETE
        const deleteDraftButton =
            document.createElement("button");

        deleteDraftButton.type = "button";

        deleteDraftButton.textContent = "Delete";

        deleteDraftButton.className =
            "dataset-action-btn delete-draft-btn";

        deleteDraftButton.addEventListener(
            "click",
            async () => {

                deleteDraftButton.disabled = true;

                deleteDraftButton.textContent =
                    "Deleting...";

                await deleteDraft(dataset);

                // Restore button if deletion failed.
                const { data } = await supabaseClient

                    .from("railquota_datasets")

                    .select("id")

                    .eq("id", dataset.id)

                    .maybeSingle();

                if (data) {

                    deleteDraftButton.disabled = false;

                    deleteDraftButton.textContent = "Delete";
                }
            }
        );

        actions.append(
            publishDraftButton,
            deleteDraftButton
        );

        card.appendChild(actions);
    }

    return card;
}


/* =========================================================
   38. REFRESH
========================================================= */

$("refreshDatasetsButton").addEventListener(
    "click",
    loadDatasets
);


/* =========================================================
   39. INITIALISE
========================================================= */

async function initialiseAdmin() {

    try {

        await verifyAdmin();

    } catch (error) {

        console.error(error);

        showLogin();
    }
}


initialiseAdmin();
