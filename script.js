const workspace = {
    directories: new Set(),
    files: new Map()
};

const actionView = document.getElementById("action-view");
const actionTitle = document.getElementById("action-title");
const actionHelp = document.getElementById("action-help");
const actionForm = document.getElementById("action-form");
const fileList = document.getElementById("file-list");
const consoleOutput = document.getElementById("console-output");
const menuButtons = document.querySelectorAll(".menu-item");

const actions = {
    mkdir: {
        title: "יצירת תיקייה",
        help: "הזינו שם תיקייה חדש. השם לא יכול לכלול / או להיות . או ..",
        fields: [{ name: "dirname", label: "שם התיקייה" }],
        run: createDirectory
    },
    touch: {
        title: "יצירת קובץ",
        help: "הזינו שם קובץ חדש. הקובץ ייווצר ריק במרחב העבודה.",
        fields: [{ name: "filename", label: "שם הקובץ" }],
        run: createFile
    },
    list: {
        title: "הצגת קבצים",
        help: "רשימת הקבצים והתיקיות במרחב העבודה.",
        fields: [],
        run: displayFiles
    },
    search: {
        title: "חיפוש קובץ",
        help: "הזינו שם קובץ לחיפוש במרחב העבודה.",
        fields: [{ name: "filename", label: "שם הקובץ" }],
        run: searchFile
    },
    copy: {
        title: "העתקת קובץ",
        help: "הזינו קובץ מקור ושם קובץ יעד.",
        fields: [
            { name: "source", label: "קובץ מקור" },
            { name: "destination", label: "קובץ יעד" }
        ],
        run: copyFile
    },
    rename: {
        title: "שינוי שם קובץ",
        help: "הזינו את השם הנוכחי ואת השם החדש.",
        fields: [
            { name: "oldname", label: "שם נוכחי" },
            { name: "newname", label: "שם חדש" }
        ],
        run: renameFile
    },
    delete: {
        title: "מחיקת קובץ",
        help: "הזינו שם קובץ למחיקה. תתבקשו לאשר לפני המחיקה.",
        fields: [{ name: "filename", label: "שם הקובץ" }],
        run: deleteFile
    },
    count: {
        title: "ספירת קבצים",
        help: "המערכת תספור רק קבצים רגילים, בלי תיקיות.",
        fields: [],
        run: countFiles
    },
    exit: {
        title: "יציאה",
        help: "סיום השימוש במערכת.",
        fields: [],
        run: exitSystem
    }
};

menuButtons.forEach((button) => {
    button.addEventListener("click", () => {
        const actionName = button.dataset.action;
        setActiveMenu(button);
        renderAction(actionName);
    });
});

function setActiveMenu(activeButton) {
    menuButtons.forEach((button) => {
        button.classList.toggle("is-active", button === activeButton);
    });
}

function renderAction(actionName) {
    const action = actions[actionName];
    actionTitle.textContent = action.title;
    actionHelp.textContent = action.help;
    fileList.hidden = true;
    fileList.innerHTML = "";
    actionForm.hidden = action.fields.length === 0 && actionName !== "delete";
    actionForm.innerHTML = "";

    if (action.fields.length > 0) {
        action.fields.forEach((field) => {
            const label = document.createElement("label");
            label.textContent = field.label;
            const input = document.createElement("input");
            input.type = "text";
            input.name = field.name;
            input.autocomplete = "off";
            input.required = true;
            label.appendChild(input);
            actionForm.appendChild(label);
        });

        const actionsRow = document.createElement("div");
        actionsRow.className = "form-actions";
        const submit = document.createElement("button");
        submit.type = "submit";
        submit.className = "btn btn-primary";
        submit.textContent = "בצע";
        actionsRow.appendChild(submit);
        actionForm.appendChild(actionsRow);
        actionForm.hidden = false;
        actionForm.onsubmit = (event) => {
            event.preventDefault();
            const data = Object.fromEntries(new FormData(actionForm).entries());
            action.run(data);
        };
        actionForm.querySelector("input")?.focus();
        return;
    }

    actionForm.hidden = true;
    actionForm.onsubmit = null;
    action.run({});
}

function isValidName(name) {
    return Boolean(name) && !name.includes("/") && name !== "." && name !== "..";
}

function nameExists(name) {
    return workspace.files.has(name) || workspace.directories.has(name);
}

function writeConsole(message) {
    consoleOutput.textContent = message;
}

function createDirectory({ dirname }) {
    const name = dirname.trim();
    if (!isValidName(name)) {
        writeConsole("Invalid directory name.");
        return;
    }
    if (nameExists(name)) {
        writeConsole("Name already exists.");
        return;
    }
    workspace.directories.add(name);
    writeConsole("Directory created successfully.");
}

function createFile({ filename }) {
    const name = filename.trim();
    if (!isValidName(name)) {
        writeConsole("Invalid file name.");
        return;
    }
    if (nameExists(name)) {
        writeConsole("Name already exists.");
        return;
    }
    workspace.files.set(name, "");
    writeConsole("File created successfully.");
}

function displayFiles() {
    const rows = [];
    [...workspace.directories].sort().forEach((name) => {
        rows.push({ name, type: "תיקייה" });
    });
    [...workspace.files.keys()].sort().forEach((name) => {
        rows.push({ name, type: "קובץ" });
    });

    fileList.hidden = false;
    if (rows.length === 0) {
        fileList.innerHTML = '<div class="file-row">אין קבצים או תיקיות להצגה.</div>';
        writeConsole("Files and directories:\n(empty)");
        return;
    }

    fileList.innerHTML = rows
        .map((row) => `<div class="file-row"><span>${escapeHtml(row.name)}</span><span class="file-type">${row.type}</span></div>`)
        .join("");

    const listing = rows.map((row) => `${row.type === "תיקייה" ? "d" : "-"}  ${row.name}`).join("\n");
    writeConsole(`Files and directories:\n${listing}`);
}

function searchFile({ filename }) {
    const name = filename.trim();
    if (workspace.files.has(name)) {
        writeConsole(`File found: ${name}`);
        return;
    }
    writeConsole("File not found.");
}

function copyFile({ source, destination }) {
    const from = source.trim();
    const to = destination.trim();
    if (!isValidName(to) || from.includes("/")) {
        writeConsole("Invalid file name.");
        return;
    }
    if (!workspace.files.has(from)) {
        writeConsole("Source file not found.");
        return;
    }
    if (nameExists(to)) {
        writeConsole("Destination already exists.");
        return;
    }
    workspace.files.set(to, workspace.files.get(from));
    writeConsole("File copied successfully.");
}

function renameFile({ oldname, newname }) {
    const from = oldname.trim();
    const to = newname.trim();
    if (!isValidName(to) || from.includes("/")) {
        writeConsole("Invalid file name.");
        return;
    }
    if (!workspace.files.has(from)) {
        writeConsole("File not found.");
        return;
    }
    if (nameExists(to)) {
        writeConsole("Destination already exists.");
        return;
    }
    workspace.files.set(to, workspace.files.get(from));
    workspace.files.delete(from);
    writeConsole("File renamed successfully.");
}

function deleteFile({ filename }) {
    const name = filename.trim();
    if (!workspace.files.has(name)) {
        writeConsole("File not found.");
        return;
    }

    const confirmed = window.confirm(`Delete file? (y/n)\n${name}`);
    if (!confirmed) {
        writeConsole("Operation cancelled.");
        return;
    }

    workspace.files.delete(name);
    writeConsole("File deleted successfully.");
}

function countFiles() {
    writeConsole(`Number of files: ${workspace.files.size}`);
}

function exitSystem() {
    writeConsole("Thank you for using the system.");
}

function escapeHtml(value) {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");
}
