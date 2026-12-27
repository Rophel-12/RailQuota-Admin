/* =========================================================
   RAILQUOTA ADMIN
   SUPABASE + EXCEL WORKBOOK EDITOR
   DYNAMIC DIVISION DATA EXTRACTION
========================================================= */


/* =========================================================
   1. SUPABASE CONFIGURATION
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
   2. DOM ELEMENTS
========================================================= */

const $ = id => document.getElementById(id);

const loginScreen = $("loginScreen");
const dashboard = $("dashboard");

const loginForm = $("loginForm");
const loginMessage = $("loginMessage");

const uploadForm = $("uploadForm");

const zoneSelect = $("zoneSelect");
const divisionSelect = $("divisionSelect");

const fileInput = $("fileInput");
const browseButton = $("browseButton");
const fileName = $("fileName");

const loadWorkbookButton = $("loadWorkbookButton");

const previewPanel = $("previewPanel");
const workbookTitle = $("workbookTitle");

const sheetTabs = $("sheetTabs");
const workbookTable = $("workbookTable");

const currentDatasets = $("currentDatasets");
const uploadHistory = $("uploadHistory");


/* =========================================================
   3. APPLICATION STATE
========================================================= */

let currentUser = null;

let selectedFile = null;

let workbook = null;
let activeSheetName = null;

let currentDatasetId = null;
let currentDatasetPath = null;

let selectedCell = null;

let isSaving = false;


/* =========================================================
   4. DIVISIONS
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


zoneSelect.addEventListener("change", () => {

    const zone = zoneSelect.value;

    divisionSelect.innerHTML =
        `<option value="">Select Division</option>`;

    if (!zone || !DIVISIONS[zone]) {
        divisionSelect.disabled = true;
        return;
    }

    DIVISIONS[zone].forEach(division => {

        const option = document.createElement("option");

        option.value = division;
        option.textContent = division;

        divisionSelect.appendChild(option);

    });

    divisionSelect.disabled = false;

});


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


function showToast(message) {

    const toast = $("toast");

    toast.textContent = message;

    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);

}


function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, char => {

        const map = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return map[char];

    });

}


function formatDate(value) {

    if (!value) return "Unknown date";

    return new Date(value).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    });

}


function normaliseTrainNumber(value) {

    return String(value ?? "")
        .replace(/\s+/g, "")
        .trim()
        .toUpperCase();

}


/* =========================================================
   6. AUTHENTICATION
========================================================= */

async function checkSession() {

    const {
        data: { session },
        error
    } = await supabaseClient.auth.getSession();

    if (error) {
        console.error(error);
        return;
    }

    if (!session) {
        showLogin();
        return;
    }

    currentUser = session.user;

    await verifyAdmin();

}


function showLogin() {

    loginScreen.classList.remove("hidden");
    dashboard.classList.add("hidden");

}


function showDashboard() {

    loginScreen.classList.add("hidden");
    dashboard.classList.remove("hidden");

    $("adminEmail").textContent =
        currentUser?.email || "";

}


async function verifyAdmin() {

    const { data, error } = await supabaseClient
        .from("railquota_admins")
        .select("user_id")
        .eq("user_id", currentUser.id)
        .maybeSingle();

    if (error || !data) {

        await supabaseClient.auth.signOut();

        currentUser = null;

        showLogin();

        showMessage(
            loginMessage,
            "You do not have administrator access.",
            "error"
        );

        return;

    }

    showDashboard();

    await refreshDashboardData();

}


loginForm.addEventListener("submit", async event => {

    event.preventDefault();

    showMessage(loginMessage, "Signing in...");

    const email = $("email").value.trim();
    const password = $("password").value;

    const { data, error } =
        await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

    if (error) {

        showMessage(loginMessage, error.message, "error");
        return;

    }

    currentUser = data.user;

    await verifyAdmin();

});


$("logoutButton").addEventListener("click", async () => {

    await supabaseClient.auth.signOut();

    currentUser = null;

    showLogin();

});


supabaseClient.auth.onAuthStateChange(
    async (event, session) => {

        if (event === "SIGNED_OUT") {
            currentUser = null;
            showLogin();
        }

    }
);


/* =========================================================
   7. FILE UPLOAD
========================================================= */

browseButton.addEventListener("click", () => {
    fileInput.click();
});


fileInput.addEventListener("change", () => {

    selectedFile = fileInput.files[0] || null;

    updateSelectedFile();

});


function updateSelectedFile() {

    if (!selectedFile) {

        fileName.textContent = "No file selected";

        loadWorkbookButton.disabled = true;

        return;

    }

    fileName.textContent = selectedFile.name;

    loadWorkbookButton.disabled = false;

}


const uploadArea = document.querySelector(".upload-area");

uploadArea.addEventListener("dragover", event => {

    event.preventDefault();

    uploadArea.classList.add("dragging");

});


uploadArea.addEventListener("dragleave", () => {

    uploadArea.classList.remove("dragging");

});


uploadArea.addEventListener("drop", event => {

    event.preventDefault();

    uploadArea.classList.remove("dragging");

    const file = event.dataTransfer.files[0];

    if (!file) return;

    const validExtension =
        /\.(xlsx|xls|csv)$/i.test(file.name);

    if (!validExtension) {

        showMessage(
            $("uploadMessage"),
            "Please upload an Excel or CSV file.",
            "error"
        );

        return;

    }

    selectedFile = file;

    updateSelectedFile();

});


$("resetUploadButton").addEventListener("click", () => {

    selectedFile = null;

    fileInput.value = "";

    fileName.textContent = "No file selected";

    loadWorkbookButton.disabled = true;

    zoneSelect.value = "";

    divisionSelect.innerHTML =
        `<option value="">Select Division</option>`;

    divisionSelect.disabled = true;

    showMessage($("uploadMessage"), "");

});


/* =========================================================
   8. LOAD EXCEL WORKBOOK
========================================================= */

uploadForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!selectedFile) return;

    if (!zoneSelect.value || !divisionSelect.value) {

        showMessage(
            $("uploadMessage"),
            "Select a zone and division first.",
            "error"
        );

        return;

    }

    try {

        showMessage(
            $("uploadMessage"),
            "Reading workbook..."
        );

        const buffer = await selectedFile.arrayBuffer();

        workbook = XLSX.read(buffer, {
            type: "array",
            cellDates: false
        });

        if (!workbook.SheetNames.length) {
            throw new Error("The workbook contains no sheets.");
        }

        activeSheetName = workbook.SheetNames[0];

        currentDatasetId = null;
        currentDatasetPath = null;

        workbookTitle.textContent = selectedFile.name;

        previewPanel.classList.remove("hidden");

        renderSheetTabs();
        renderWorkbook();

        showMessage(
            $("uploadMessage"),
            "Workbook loaded successfully.",
            "success"
        );

        previewPanel.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    } catch (error) {

        console.error(error);

        showMessage(
            $("uploadMessage"),
            error.message || "Unable to read workbook.",
            "error"
        );

    }

});


/* =========================================================
   9. WORKBOOK SHEET HELPERS
========================================================= */

function getActiveSheet() {

    if (!workbook || !activeSheetName) return null;

    return workbook.Sheets[activeSheetName];

}


function getSheetRows() {

    const sheet = getActiveSheet();

    if (!sheet) return [];

    return XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: "",
        raw: false
    });

}


function updateActiveSheet(rows) {

    workbook.Sheets[activeSheetName] =
        XLSX.utils.aoa_to_sheet(rows);

}


/* =========================================================
   10. SHEET TABS
========================================================= */

function renderSheetTabs() {

    sheetTabs.innerHTML = "";

    workbook.SheetNames.forEach(name => {

        const button = document.createElement("button");

        button.className =
            "sheet-tab" +
            (name === activeSheetName ? " active" : "");

        button.textContent = name;

        button.addEventListener("click", () => {

            activeSheetName = name;

            selectedCell = null;

            renderSheetTabs();
            renderWorkbook();

        });

        sheetTabs.appendChild(button);

    });

}


/* =========================================================
   11. WORKBOOK TABLE
========================================================= */

function renderWorkbook() {

    const rows = getSheetRows();

    const tableBody = workbookTable.querySelector("tbody");

    tableBody.innerHTML = "";

    if (!rows.length) {
        rows.push([""]);
        updateActiveSheet(rows);
    }

    const maxColumns = Math.max(
        1,
        ...rows.map(row => row.length)
    );

    const headerRow = document.createElement("tr");

    const corner = document.createElement("th");

    corner.className = "row-number";
    corner.textContent = "#";

    headerRow.appendChild(corner);

    for (let column = 0; column < maxColumns; column++) {

        const th = document.createElement("th");

        th.textContent = XLSX.utils.encode_col(column);

        headerRow.appendChild(th);

    }

    tableBody.appendChild(headerRow);


    rows.forEach((row, rowIndex) => {

        const tr = document.createElement("tr");

        const rowHeader = document.createElement("th");

        rowHeader.className = "row-number";
        rowHeader.textContent = rowIndex + 1;

        tr.appendChild(rowHeader);


        for (let column = 0; column < maxColumns; column++) {

            const td = document.createElement("td");

            const input = document.createElement("input");

            input.type = "text";

            input.value = row[column] ?? "";

            input.dataset.row = rowIndex;
            input.dataset.column = column;

            input.addEventListener("focus", () => {

                selectedCell = {
                    row: rowIndex,
                    column
                };

                $("cellReference").value =
                    XLSX.utils.encode_cell({
                        r: rowIndex,
                        c: column
                    });

                $("formulaInput").value = input.value;

            });


            input.addEventListener("change", () => {

                const currentRows = getSheetRows();

                while (currentRows.length <= rowIndex) {
                    currentRows.push([]);
                }

                while (currentRows[rowIndex].length <= column) {
                    currentRows[rowIndex].push("");
                }

                currentRows[rowIndex][column] = input.value;

                updateActiveSheet(currentRows);

                $("formulaInput").value = input.value;

            });


            td.appendChild(input);

            tr.appendChild(td);

        }

        tableBody.appendChild(tr);

    });

}


/* =========================================================
   12. FORMULA BAR
========================================================= */

$("applyCellButton").addEventListener("click", () => {

    if (!selectedCell) {

        showToast("Select a cell first.");

        return;

    }

    const { row, column } = selectedCell;

    const rows = getSheetRows();

    while (rows.length <= row) {
        rows.push([]);
    }

    while (rows[row].length <= column) {
        rows[row].push("");
    }

    rows[row][column] = $("formulaInput").value;

    updateActiveSheet(rows);

    renderWorkbook();

    showToast("Cell updated.");

});


/* =========================================================
   13. ADD ROW
========================================================= */

$("addRowButton").addEventListener("click", () => {

    const rows = getSheetRows();

    const maxColumns = Math.max(
        1,
        ...rows.map(row => row.length)
    );

    rows.push(Array(maxColumns).fill(""));

    updateActiveSheet(rows);

    renderWorkbook();

});


/* =========================================================
   14. DELETE ROW
========================================================= */

$("deleteRowButton").addEventListener("click", () => {

    if (!selectedCell) {

        showToast("Select a cell in the row first.");

        return;

    }

    const rows = getSheetRows();

    rows.splice(selectedCell.row, 1);

    updateActiveSheet(rows);

    selectedCell = null;

    renderWorkbook();

});


/* =========================================================
   15. ADD COLUMN
========================================================= */

$("addColumnButton").addEventListener("click", () => {

    const rows = getSheetRows();

    rows.forEach(row => {
        row.push("");
    });

    updateActiveSheet(rows);

    renderWorkbook();

});


/* =========================================================
   16. DELETE COLUMN
========================================================= */

$("deleteColumnButton").addEventListener("click", () => {

    if (!selectedCell) {

        showToast("Select a cell in the column first.");

        return;

    }

    const rows = getSheetRows();

    rows.forEach(row => {
        row.splice(selectedCell.column, 1);
    });

    updateActiveSheet(rows);

    selectedCell = null;

    renderWorkbook();

});


/* =========================================================
   17. ADD SHEET
========================================================= */

$("addSheetButton").addEventListener("click", () => {

    let name = prompt("Enter the new sheet name:");

    if (!name) return;

    name = name.trim();

    if (!name) return;

    if (workbook.SheetNames.includes(name)) {

        showToast("A sheet with that name already exists.");

        return;

    }

    workbook.Sheets[name] =
        XLSX.utils.aoa_to_sheet([[""]]);

    workbook.SheetNames.push(name);

    activeSheetName = name;

    renderSheetTabs();
    renderWorkbook();

});


/* =========================================================
   18. DELETE SHEET
========================================================= */

$("deleteSheetButton").addEventListener("click", () => {

    if (workbook.SheetNames.length <= 1) {

        showToast("A workbook must contain at least one sheet.");

        return;

    }

    if (!confirm(`Delete sheet "${activeSheetName}"?`)) {
        return;
    }

    delete workbook.Sheets[activeSheetName];

    workbook.SheetNames =
        workbook.SheetNames.filter(
            name => name !== activeSheetName
        );

    activeSheetName = workbook.SheetNames[0];

    selectedCell = null;

    renderSheetTabs();
    renderWorkbook();

});


/* =========================================================
   19. WORKBOOK SNAPSHOT
========================================================= */

function getWorkbookSnapshot() {

    const snapshot = {};

    workbook.SheetNames.forEach(name => {

        snapshot[name] = XLSX.utils.sheet_to_json(
            workbook.Sheets[name],
            {
                header: 1,
                defval: "",
                raw: false
            }
        );

    });

    return snapshot;

}


/* =========================================================
   20. HEADER RECOGNITION
========================================================= */

function cleanHeader(value) {

    return String(value ?? "")
        .toLowerCase()
        .replace(/[\r\n]+/g, " ")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .replace(/\s+/g, " ");

}


function cellText(value) {

    if (value === null || value === undefined) {
        return "";
    }

    return String(value)
        .replace(/\r?\n/g, " ")
        .trim();

}


function isTrainNumber(value) {

    const text = cellText(value);

    if (!text) return false;

    return /^\d{4,6}(?:\s*\/\s*\d{2,6})*$/.test(text);

}


function getHeaderType(value) {

    const header = cleanHeader(value);

    if (
        header === "t no" ||
        header === "train no" ||
        header === "train number" ||
        header === "train no number" ||
        header === "train"
    ) {
        return "train_number";
    }

    if (header.includes("origin") || header === "from") {
        return "origin";
    }

    if (
        header.includes("destination") ||
        header === "destn" ||
        header === "dest"
    ) {
        return "destination";
    }

    if (
        header.includes("station code") ||
        header === "stn code"
    ) {
        return "station_code";
    }

    if (
        header.includes("station name") ||
        header === "station"
    ) {
        return "station_name";
    }

    if (
        header.includes("arrival") ||
        header === "arr time"
    ) {
        return "arrival_time";
    }

    if (
        header.includes("departure") ||
        header === "dep time"
    ) {
        return "departure_time";
    }

    if (
        header === "days" ||
        header === "frequency" ||
        header.includes("running days")
    ) {
        return "frequency";
    }

    if (
        header === "sn" ||
        header === "s no" ||
        header === "serial no" ||
        header === "serial number" ||
        header.includes("train name") ||
        header === "allotment"
    ) {
        return null;
    }

    return "coach";

}


/* =========================================================
   21. CELL VALUE
========================================================= */

function getCellValue(row, index) {

    if (index === undefined || index === null) {
        return "";
    }

    return cellText(row[index]);

}


/* =========================================================
   22. STATION NAME FROM SECTION TITLE
========================================================= */

function extractStationName(title) {

    const text = cellText(title);

    const match = text.match(
        /passing\s+from\s+(.+?)\s+station/i
    );

    if (match) {
        return match[1].trim();
    }

    return "";

}


/* =========================================================
   23. FIND HEADER ROW
========================================================= */

function findHeaderMap(row) {

    const map = {};

    row.forEach((value, index) => {

        const type = getHeaderType(value);

        if (!type) return;

        if (type === "coach") {

            const label = cellText(value);

            if (!label) return;

            if (!map.coach) {
                map.coach = [];
            }

            map.coach.push({
                index,
                label
            });

        } else {

            map[type] = index;

        }

    });

    if (map.train_number === undefined) {
        return null;
    }

    return map;

}


/* =========================================================
   24. EXTRACT TRAIN RECORDS
========================================================= */

function extractTrainRecords() {

    const records = [];

    const zone = zoneSelect.value;
    const division = divisionSelect.value;

    workbook.SheetNames.forEach(sheetName => {

        const sheet = workbook.Sheets[sheetName];

        const rows = XLSX.utils.sheet_to_json(sheet, {
            header: 1,
            defval: "",
            raw: false
        });

        let headerMap = null;
        let stationName = "";

        rows.forEach((row, rowIndex) => {

            const joined = row
                .map(cellText)
                .join(" ")
                .trim();

            const newStation = extractStationName(joined);

            if (newStation) {

                stationName = newStation;

                headerMap = null;

                return;

            }

            const possibleHeader = findHeaderMap(row);

            if (possibleHeader) {

                headerMap = possibleHeader;

                return;

            }

            if (!headerMap) return;

            const trainNumber = getCellValue(
                row,
                headerMap.train_number
            );

            if (!isTrainNumber(trainNumber)) {
                return;
            }

            const coachQuotas = {};

            (headerMap.coach || []).forEach(coach => {

                const value = getCellValue(
                    row,
                    coach.index
                );

                if (value !== "") {

                    coachQuotas[coach.label] = value;

                }

            });


            const record = {

                dataset_id: null,

                zone,
                division,

                train_number: normaliseTrainNumber(trainNumber),

                origin: getCellValue(
                    row,
                    headerMap.origin
                ),

                destination: getCellValue(
                    row,
                    headerMap.destination
                ),

                station_code: getCellValue(
                    row,
                    headerMap.station_code
                ),

                station_name:
                    getCellValue(row, headerMap.station_name) ||
                    stationName,

                departure_time: getCellValue(
                    row,
                    headerMap.departure_time
                ),

                arrival_time: getCellValue(
                    row,
                    headerMap.arrival_time
                ),

                frequency: getCellValue(
                    row,
                    headerMap.frequency
                ),

                coach_quotas: coachQuotas,

                source_sheet: sheetName,

                source_row: rowIndex + 1

            };


            records.push(record);

        });

    });

    return records;

}


/* =========================================================
   25. SAVE STRUCTURED TRAIN RECORDS
========================================================= */

async function saveStructuredTrainRecords(datasetId) {

    const records = extractTrainRecords();

    if (!records.length) {

        throw new Error(
            "No train records were detected. Check the workbook's train number and header columns."
        );

    }


    const { error: deleteError } = await supabaseClient
        .from("railquota_trains")
        .delete()
        .eq("dataset_id", datasetId);

    if (deleteError) {
        throw deleteError;
    }


    const preparedRecords = records.map(record => ({

        ...record,

        dataset_id: datasetId

    }));


    const batchSize = 250;

    for (
        let index = 0;
        index < preparedRecords.length;
        index += batchSize
    ) {

        const batch = preparedRecords.slice(
            index,
            index + batchSize
        );

        const { error } = await supabaseClient
            .from("railquota_trains")
            .insert(batch);

        if (error) {
            throw error;
        }

    }

    return records.length;

}


/* =========================================================
   26. UPLOAD WORKBOOK TO STORAGE
========================================================= */

async function uploadWorkbookToStorage(datasetId) {

    const extension =
        selectedFile.name.split(".").pop().toLowerCase();

    const path =
        `${zoneSelect.value}/${divisionSelect.value}/${datasetId}/${Date.now()}.${extension}`;


    const { error } = await supabaseClient.storage
        .from(STORAGE_BUCKET)
        .upload(path, selectedFile, {
            upsert: true
        });

    if (error) {
        throw error;
    }

    return path;

}


/* =========================================================
   27. SAVE DRAFT
========================================================= */

async function saveDraft() {

    if (!workbook || !selectedFile) {

        showToast("Load a workbook first.");

        return;

    }

    if (isSaving) return;

    isSaving = true;

    const saveButton = $("saveDraftButton");

    saveButton.disabled = true;

    showMessage(
        $("editorMessage"),
        "Saving workbook and extracting train records..."
    );


    try {

        const zone = zoneSelect.value;
        const division = divisionSelect.value;

        const snapshot = getWorkbookSnapshot();

        let datasetId = currentDatasetId;

        let filePath = currentDatasetPath;


        if (!datasetId) {

            const { data, error } = await supabaseClient
                .from("railquota_datasets")
                .insert({

                    zone,
                    division,

                    file_name: selectedFile.name,

                    file_type: selectedFile.type ||
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

                    file_path: "",

                    records: snapshot,

                    status: "draft",

                    uploaded_by: currentUser.id

                })
                .select()
                .single();

            if (error) throw error;

            datasetId = data.id;

            currentDatasetId = datasetId;

        } else {

            const { error } = await supabaseClient
                .from("railquota_datasets")
                .update({

                    file_name: selectedFile.name,

                    records: snapshot,

                    status: "draft"

                })
                .eq("id", datasetId)
                .eq("status", "draft");

            if (error) throw error;

        }


        if (filePath) {

            await supabaseClient.storage
                .from(STORAGE_BUCKET)
                .remove([filePath]);

        }


        filePath = await uploadWorkbookToStorage(datasetId);

        currentDatasetPath = filePath;


        const { error: updateError } = await supabaseClient
            .from("railquota_datasets")
            .update({
                file_path: filePath
            })
            .eq("id", datasetId)
            .eq("status", "draft");

        if (updateError) throw updateError;


        const extractedCount =
            await saveStructuredTrainRecords(datasetId);


        showMessage(
            $("editorMessage"),
            `Draft saved successfully. ${extractedCount} train records extracted.`,
            "success"
        );

        showToast("Draft saved successfully.");

        await refreshDashboardData();


    } catch (error) {

        console.error("SAVE DRAFT ERROR:", error);

        showMessage(
            $("editorMessage"),
            error.message || "Unable to save draft.",
            "error"
        );

    } finally {

        isSaving = false;

        saveButton.disabled = false;

    }

}


$("saveDraftButton").addEventListener(
    "click",
    saveDraft
);


/* =========================================================
   28. PUBLISH DATASET
========================================================= */

async function publishDataset(datasetId) {

    if (!confirm("Publish this dataset? It will replace the currently published dataset for this division.")) {
        return;
    }

    try {

        showToast("Publishing dataset...");

        const { error } = await supabaseClient.rpc(
            "publish_railquota_dataset",
            {
                p_dataset_id: datasetId
            }
        );

        if (error) throw error;

        showToast("Dataset published successfully.");

        await refreshDashboardData();


    } catch (error) {

        console.error("PUBLISH ERROR:", error);

        showToast(
            error.message || "Unable to publish dataset."
        );

    }

}


$("publishButton").addEventListener("click", async () => {

    if (!currentDatasetId) {

        showToast("Save the workbook as a draft first.");

        return;

    }

    await publishDataset(currentDatasetId);

});


/* =========================================================
   29. DELETE DRAFT
========================================================= */

async function deleteDraft(dataset) {

    if (dataset.status !== "draft") {

        showToast("Only draft datasets can be deleted.");

        return;

    }

    if (!confirm(
        `Delete draft "${dataset.file_name}"? This cannot be undone.`
    )) {
        return;
    }


    try {

        /*
           Storage cleanup is attempted first.
           A storage failure must not prevent database deletion.
        */

        if (dataset.file_path) {

            const { error: storageError } =
                await supabaseClient.storage
                    .from(STORAGE_BUCKET)
                    .remove([dataset.file_path]);

            if (storageError) {
                console.warn(
                    "Storage cleanup warning:",
                    storageError
                );
            }

        }


        /*
           Delete only this draft.
           Associated train rows are removed through ON DELETE CASCADE.
        */

        const { data, error } = await supabaseClient
            .from("railquota_datasets")
            .delete()
            .eq("id", dataset.id)
            .eq("status", "draft")
            .select("id");


        if (error) throw error;

        if (!data || data.length === 0) {

            throw new Error(
                "Draft was not deleted. Check administrator permissions."
            );

        }


        if (currentDatasetId === dataset.id) {

            currentDatasetId = null;
            currentDatasetPath = null;

        }

        showToast("Draft deleted successfully.");

        await refreshDashboardData();


    } catch (error) {

        console.error("DELETE ERROR:", error);

        showToast(
            error.message || "Unable to delete draft."
        );

    }

}


/* =========================================================
   30. LOAD DATASETS
========================================================= */

async function loadDatasets() {

    currentDatasets.innerHTML =
        `<p class="muted">Loading datasets...</p>`;


    const { data, error } = await supabaseClient
        .from("railquota_datasets")
        .select("*")
        .order("uploaded_at", {
            ascending: false
        });


    if (error) {

        console.error(error);

        currentDatasets.innerHTML =
            `<p class="muted">Unable to load datasets.</p>`;

        return;

    }


    if (!data || !data.length) {

        currentDatasets.innerHTML =
            `<p class="muted">No datasets uploaded yet.</p>`;

        return;

    }


    currentDatasets.innerHTML = "";


    data.forEach(dataset => {

        const card = document.createElement("div");

        card.className = "dataset-card";


        const statusClass =
            `status-${dataset.status}`;


        const info = document.createElement("div");

        info.className = "dataset-info";

        info.innerHTML = `

            <h3>${escapeHTML(dataset.file_name)}</h3>

            <p>
                ${escapeHTML(dataset.zone)}
                /
                ${escapeHTML(dataset.division)}
            </p>

            <p>
                Uploaded: ${escapeHTML(formatDate(dataset.uploaded_at))}
            </p>

            <p>
                Published:
                ${escapeHTML(
                    dataset.published_at
                        ? formatDate(dataset.published_at)
                        : "Not published"
                )}
            </p>

        `;


        const right = document.createElement("div");

        right.className = "dataset-right";


        const badge = document.createElement("span");

        badge.className =
            `status-badge ${statusClass}`;

        badge.textContent = dataset.status;


        right.appendChild(badge);


        if (dataset.status === "draft") {

            const actions = document.createElement("div");

            actions.className = "dataset-actions";


            const publishButton =
                document.createElement("button");

            publishButton.className =
                "publish-draft-button";

            publishButton.textContent = "Publish";

            publishButton.style.cursor = "pointer";

            publishButton.addEventListener("click", () => {
                publishDataset(dataset.id);
            });


            const deleteButton =
                document.createElement("button");

            deleteButton.className =
                "delete-draft-button";

            deleteButton.textContent = "Delete";

            deleteButton.style.cursor = "pointer";

            deleteButton.addEventListener("click", () => {
                deleteDraft(dataset);
            });


            actions.appendChild(publishButton);
            actions.appendChild(deleteButton);

            right.appendChild(actions);

        }


        card.appendChild(info);
        card.appendChild(right);

        currentDatasets.appendChild(card);

    });

}


/* =========================================================
   31. UPLOAD HISTORY
========================================================= */

async function loadUploadHistory() {

    uploadHistory.innerHTML =
        `<p class="muted">Loading history...</p>`;


    const { data, error } = await supabaseClient
        .from("railquota_datasets")
        .select("*")
        .order("uploaded_at", {
            ascending: false
        })
        .limit(50);


    if (error) {

        console.error(error);

        uploadHistory.innerHTML =
            `<p class="muted">Unable to load history.</p>`;

        return;

    }


    if (!data || !data.length) {

        uploadHistory.innerHTML =
            `<p class="muted">No upload history available.</p>`;

        return;

    }


    uploadHistory.innerHTML = "";


    data.forEach(dataset => {

        const card = document.createElement("div");

        card.className = "history-card";


        const info = document.createElement("div");

        info.className = "history-info";

        info.innerHTML = `

            <h3>${escapeHTML(dataset.file_name)}</h3>

            <p>
                ${escapeHTML(dataset.zone)}
                /
                ${escapeHTML(dataset.division)}
            </p>

            <p>
                ${escapeHTML(formatDate(dataset.uploaded_at))}
            </p>

        `;


        const badge = document.createElement("span");

        badge.className =
            `status-badge status-${dataset.status}`;

        badge.textContent = dataset.status;


        card.appendChild(info);
        card.appendChild(badge);

        uploadHistory.appendChild(card);

    });

}


/* =========================================================
   32. REFRESH DASHBOARD
========================================================= */

async function refreshDashboardData() {

    await Promise.all([
        loadDatasets(),
        loadUploadHistory()
    ]);

}


$("refreshDatasetsButton").addEventListener(
    "click",
    refreshDashboardData
);


/* =========================================================
   33. CANCEL EDITING
========================================================= */

$("cancelEditButton").addEventListener("click", () => {

    if (!confirm("Cancel the current workbook editing session?")) {
        return;
    }

    workbook = null;

    activeSheetName = null;

    selectedCell = null;

    currentDatasetId = null;

    currentDatasetPath = null;

    selectedFile = null;

    fileInput.value = "";

    fileName.textContent = "No file selected";

    loadWorkbookButton.disabled = true;

    previewPanel.classList.add("hidden");

    showMessage($("uploadMessage"), "");

    showMessage($("editorMessage"), "");

    showToast("Editing session cancelled.");

});


/* =========================================================
   34. INITIALISE
========================================================= */

document.addEventListener("DOMContentLoaded", async () => {

    await checkSession();

});
