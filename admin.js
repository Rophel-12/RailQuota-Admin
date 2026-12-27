```javascript
/* =========================================================
   RAILQUOTA ADMIN
   EXCEL WORKBOOK EDITOR + STRUCTURED DATA EXTRACTION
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
const editorStatus = $("editorStatus");

const saveDraftButton = $("saveDraftButton");
const publishButton = $("publishButton");
const publishMessage = $("publishMessage");

const currentDatasets = $("currentDatasets");
const uploadHistory = $("uploadHistory");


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

function setEditorStatus(message) {
    if (editorStatus) {
        editorStatus.textContent = message;
    }
}

function setLoading(button, loading, text) {
    if (!button) return;

    if (!button.dataset.originalText) {
        button.dataset.originalText = button.textContent;
    }

    button.disabled = loading;

    button.textContent = loading
        ? text
        : button.dataset.originalText;
}

function getExtension(filename) {
    return filename.split(".").pop().toLowerCase();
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
    if (!uploadButton) return;

    uploadButton.disabled = !(
        zoneSelect.value &&
        divisionSelect.value &&
        selectedFile
    );
}


/* =========================================================
   6. AUTHENTICATION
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
   7. ZONE AND DIVISION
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
   8. FILE SELECTION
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
   9. PROCESS EXCEL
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

        setEditorStatus(
            "Workbook loaded. Ready for editing."
        );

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
   10. WORKSHEET TABS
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
   11. CELL DISPLAY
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
   12. RENDER SPREADSHEET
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
   13. SELECT AND EDIT CELL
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
   14. UPDATE RANGE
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
   15. ADD ROW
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
   16. ADD COLUMN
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
   17. DELETE ROW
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
   18. DELETE COLUMN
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
   19. SEARCH
========================================================= */

gridSearch.addEventListener(
    "input",
    renderSpreadsheet
);


/* =========================================================
   20. ADD WORKSHEET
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
   21. DOWNLOAD EDITED EXCEL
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
   22. DATABASE SNAPSHOT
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
   23. UPLOAD ORIGINAL FILE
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
   24. UPLOAD EDITED EXCEL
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
   25. EXCEL HEADER DETECTION
========================================================= */

function cleanHeader(value) {
    return String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/[\n\r._-]+/g, " ")
        .replace(/\s+/g, " ");
}


function cellText(value) {
    if (value === null || value === undefined) {
        return "";
    }

    return String(value).trim();
}


function isTrainNumber(value) {
    const text = cellText(value).replace(/\s/g, "");

    return /^\d{4,6}$/.test(text);
}


function getHeaderType(header) {
    const h = cleanHeader(header);

    if (/^(s no|serial no|serial number|sr no|sr number|index|#)$/.test(h))
        return "serial";

    if (/^(train no|train number|train num|train #|train)$/.test(h))
        return "train_number";

    if (/^(from|origin|source|starting station|start station)$/.test(h))
        return "origin";

    if (/^(to|destination|dest|upto|up to)$/.test(h))
        return "destination";

    if (/^(station code|stn code|station id)$/.test(h))
        return "station_code";

    if (/^(station name|station|stn name)$/.test(h))
        return "station_name";

    if (/^(departure|departure time|dep time|time)$/.test(h))
        return "departure_time";

    if (/^(days|train days|frequency|runs on|running days)$/.test(h))
        return "frequency";

    if (/^(train name|name of train)$/.test(h))
        return "train_name";

    if (/^(arrival|arrival time|arr time)$/.test(h))
        return "arrival";

    return "coach";
}


/* =========================================================
   26. EXTRACT TRAIN RECORDS
========================================================= */

function extractTrainRecords() {
    if (!workbook || !review) {
        throw new Error(
            "No workbook is currently loaded."
        );
    }

    const records = [];

    workbook.SheetNames.forEach(sheetName => {
        const sheet = workbook.Sheets[sheetName];

        if (!sheet || !sheet["!ref"]) return;

        const rows = XLSX.utils.sheet_to_json(sheet, {
            header: 1,
            defval: "",
            raw: false,
            blankrows: false
        });

        let activeHeaders = null;
        let headerTypes = null;

        let sectionStationName = "";
        let sectionStationCode = "";

        rows.forEach((row, rowIndex) => {
            const values = row.map(cellText);

            const normalized = values.map(cleanHeader);

            const trainColumn = normalized.findIndex(header =>
                getHeaderType(header) === "train_number"
            );

            /*
             * Detect header rows.
             */

            if (trainColumn !== -1) {
                activeHeaders = values;
                headerTypes = normalized.map(getHeaderType);

                return;
            }

            const nonEmpty = values.filter(Boolean);

            /*
             * Detect station section headings.
             */

            if (
                nonEmpty.length === 1 &&
                !isTrainNumber(nonEmpty[0]) &&
                !activeHeaders
            ) {
                sectionStationName = nonEmpty[0];
                return;
            }

            if (!activeHeaders || !headerTypes) return;

            const numberIndex =
                headerTypes.indexOf("train_number");

            const trainNumber =
                values[numberIndex] || "";

            if (!isTrainNumber(trainNumber)) {
                if (
                    nonEmpty.length === 1 &&
                    nonEmpty[0].length > 2
                ) {
                    sectionStationName = nonEmpty[0];
                }

                return;
            }

            const record = {
                dataset_id: null,

                zone: review.zone,
                division: review.division,

                train_number: trainNumber.replace(/\s/g, ""),

                origin: "",
                destination: "",

                station_code: sectionStationCode,
                station_name: sectionStationName,

                departure_time: "",
                frequency: "",

                coach_quotas: {},

                source_sheet: sheetName,
                source_row: rowIndex + 1
            };

            headerTypes.forEach((type, colIndex) => {
                const header = activeHeaders[colIndex];

                const value = values[colIndex] ?? "";

                if (!value) return;

                switch (type) {
                    case "train_number":
                    case "serial":
                    case "train_name":
                    case "arrival":
                        break;

                    case "origin":
                        record.origin = value;
                        break;

                    case "destination":
                        record.destination = value;
                        break;

                    case "station_code":
                        record.station_code = value;
                        break;

                    case "station_name":
                        record.station_name = value;
                        break;

                    case "departure_time":
                        record.departure_time = value;
                        break;

                    case "frequency":
                        record.frequency = value;
                        break;

                    case "coach":
                        record.coach_quotas[header.trim()] = value;
                        break;
                }
            });

            const hasUsefulData =
                record.origin ||
                record.destination ||
                record.station_name ||
                record.departure_time ||
                Object.keys(record.coach_quotas).length;

            if (hasUsefulData) {
                records.push(record);
            }
        });
    });

    if (!records.length) {
        throw new Error(
            "No train records detected. Check for a Train No or Train Number header."
        );
    }

    return records;
}


/* =========================================================
   27. SAVE STRUCTURED TRAIN RECORDS
========================================================= */

async function saveStructuredTrainRecords(datasetId) {
    const records = extractTrainRecords();

    /*
     * Delete only rows belonging to this draft.
     */

    const { error: deleteError } = await supabaseClient
        .from("railquota_trains")
        .delete()
        .eq("dataset_id", datasetId);

    if (deleteError) throw deleteError;

    const rows = records.map(record => ({
        ...record,
        dataset_id: datasetId
    }));

    /*
     * Insert in batches.
     */

    const batchSize = 500;

    for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);

        const { error } = await supabaseClient
            .from("railquota_trains")
            .insert(batch);

        if (error) throw error;
    }

    return records.length;
}


/* =========================================================
   28. SAVE DRAFT
========================================================= */

$("saveDraftButton").addEventListener(
    "click",
    saveDraft
);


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

        /*
         * Upload original workbook.
         */

        const originalPath =
            await uploadOriginalFile(datasetId);

        /*
         * Upload edited workbook.
         */

        await uploadEditedFile(datasetId);

        /*
         * Update original file path.
         */

        const { error: pathError } = await supabaseClient
            .from("railquota_datasets")
            .update({
                file_path: originalPath
            })
            .eq("id", datasetId)
            .eq("status", "draft");

        if (pathError) throw pathError;

        /*
         * Extract structured train data.
         */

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
   29. PUBLISH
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

    const confirmed = confirm(
        `Publish the ${review.division} dataset?\n\n` +
        "The previously published version will be archived."
    );

    if (!confirmed) return;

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

        savedDatasetId = null;

        showMessage(
            publishMessage,

            "Published successfully! The new dataset is now the current version.",

            "success"
        );

        publishButton.disabled = true;

        setEditorStatus(
            "Dataset published successfully."
        );

        await loadDatasets();

    } catch (error) {
        console.error(error);

        showMessage(
            publishMessage,
            "Publishing failed: " + error.message,
            "error"
        );

    } finally {
        setLoading(publishButton, false);

        if (!savedDatasetId) {
            publishButton.disabled = true;
        }
    }
});


/* =========================================================
   30. CANCEL REVIEW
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
   31. LOAD DATASETS
========================================================= */

async function loadDatasets() {
    await loadCurrentDatasets();
    await loadUploadHistory();
}


/* =========================================================
   32. CURRENT DATASETS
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
   33. HISTORY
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
   34. DATASET CARD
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

    date.textContent = dataset.uploaded_at
        ? new Date(dataset.uploaded_at).toLocaleString()
        : "";

    card.append(title, filename, status, date);

    return card;
}


/* =========================================================
   35. REFRESH
========================================================= */

$("refreshDatasetsButton").addEventListener(
    "click",
    loadDatasets
);


/* =========================================================
   36. INITIALISE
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
```
