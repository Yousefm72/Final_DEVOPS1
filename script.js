const MENU_ITEMS = [
    {
        id: "1",
        label: "Create File",
        command: 'echo "content" > filename',
        sample: 'echo "Hello Bash" > notes.txt'
    },
    {
        id: "2",
        label: "Create Directory",
        command: "mkdir dirname",
        sample: "mkdir docs"
    },
    {
        id: "3",
        label: "List Files and Directories",
        command: "ls -la",
        sample: "ls -la"
    },
    {
        id: "4",
        label: "Copy File",
        command: "cp source destination",
        sample: "cp notes.txt copy.txt"
    },
    {
        id: "5",
        label: "Move File",
        command: "mv source destination",
        sample: "mv notes.txt docs/notes.txt"
    },
    {
        id: "6",
        label: "Rename File or Directory",
        command: "mv oldname newname",
        sample: "mv notes.txt renamed.txt"
    },
    {
        id: "7",
        label: "Delete File",
        command: "rm filename",
        sample: "rm notes.txt"
    },
    {
        id: "8",
        label: "Delete Empty Directory",
        command: "rmdir dirname",
        sample: "rmdir tmp"
    },
    {
        id: "9",
        label: "Display File Content",
        command: "cat filename",
        sample: "cat notes.txt"
    },
    {
        id: "10",
        label: "Backup Files and Directories",
        command: 'git add -A && git commit -m "Backup"',
        sample: 'git add -A && git commit -m "Backup files and directories"'
    },
    {
        id: "11",
        label: "Restore Files and Directories",
        command: "git restore --source=backup -- .",
        sample: "git restore --source=backup --staged --worktree -- ."
    },
    {
        id: "0",
        label: "Exit",
        command: "exit",
        sample: "exit"
    }
];

const STORAGE_KEY = "file-manager-state";

const outputEl = document.getElementById("terminal-output");
const formEl = document.getElementById("choice-form");
const inputEl = document.getElementById("choice-input");
const promptEl = document.getElementById("prompt-label");
const menuButtonsEl = document.getElementById("menu-buttons");
const fileTreeEl = document.getElementById("file-tree");
const backupStatusEl = document.getElementById("backup-status");
const tooltipEl = document.getElementById("menu-tooltip");
const tooltipCommandEl = document.getElementById("tooltip-command");
const tooltipSampleEl = document.getElementById("tooltip-sample");

let state = loadState();
let sessionOpen = true;
let pending = null;

function loadState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && parsed.nodes) {
                return parsed;
            }
        }
    } catch (error) {
        console.warn("Could not load saved state", error);
    }

    return {
        nodes: {
            "": { type: "dir" }
        },
        backup: null
    };
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function print(text) {
    const line = document.createElement("div");
    line.className = "terminal-line";
    line.textContent = text === "" ? "\u00a0" : text;
    outputEl.appendChild(line);
    outputEl.scrollTop = outputEl.scrollHeight;
}

function hideMenuTooltip() {
    tooltipEl.hidden = true;
}

function showMenuTooltip(anchor, item) {
    tooltipCommandEl.textContent = item.command;
    tooltipSampleEl.textContent = item.sample;
    tooltipEl.hidden = false;

    const rect = anchor.getBoundingClientRect();
    const tipRect = tooltipEl.getBoundingClientRect();
    let left = rect.right + 10;
    let top = rect.top + rect.height / 2 - tipRect.height / 2;

    if (left + tipRect.width > window.innerWidth - 12) {
        left = rect.left - tipRect.width - 10;
    }
    if (left < 12) {
        left = 12;
    }
    if (top < 12) {
        top = 12;
    }
    if (top + tipRect.height > window.innerHeight - 12) {
        top = window.innerHeight - tipRect.height - 12;
    }

    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.top = `${top}px`;
}

function attachTooltip(element, item) {
    element.addEventListener("mouseenter", () => showMenuTooltip(element, item));
    element.addEventListener("mouseleave", hideMenuTooltip);
    element.addEventListener("focus", () => showMenuTooltip(element, item));
    element.addEventListener("blur", hideMenuTooltip);
}

function showMenu() {
    print("");
    print("====================================");
    print("      FILE MANAGEMENT SYSTEM");
    print("====================================");

    MENU_ITEMS.forEach((item) => {
        const row = document.createElement("div");
        row.className = "terminal-menu-item";
        row.textContent = `${item.id}. ${item.label}`;
        attachTooltip(row, item);
        outputEl.appendChild(row);
    });

    print("====================================");
    setPrompt("Enter your choice:");
    outputEl.scrollTop = outputEl.scrollHeight;
}

function setPrompt(text) {
    promptEl.textContent = text;
    inputEl.value = "";
    inputEl.focus();
}

function normalizePath(raw) {
    const value = String(raw || "").trim().replace(/\\/g, "/");
    if (!value || value === "." || value.startsWith("/") || value.includes("..")) {
        return null;
    }

    const parts = value.split("/").filter((part) => part && part !== ".");
    if (parts.length === 0 || parts.some((part) => part === ".." || part.includes("\0"))) {
        return null;
    }

    return parts.join("/");
}

function parentPath(path) {
    const index = path.lastIndexOf("/");
    return index === -1 ? "" : path.slice(0, index);
}

function baseName(path) {
    const index = path.lastIndexOf("/");
    return index === -1 ? path : path.slice(index + 1);
}

function exists(path) {
    return Object.prototype.hasOwnProperty.call(state.nodes, path);
}

function isDir(path) {
    return exists(path) && state.nodes[path].type === "dir";
}

function isFile(path) {
    return exists(path) && state.nodes[path].type === "file";
}

function childrenOf(path) {
    const prefix = path ? `${path}/` : "";
    return Object.keys(state.nodes)
        .filter((key) => key && key.startsWith(prefix) && !key.slice(prefix.length).includes("/"))
        .sort();
}

function listAll(path = "", indent = "") {
    const lines = [];
    childrenOf(path).forEach((child) => {
        const node = state.nodes[child];
        if (node.type === "dir") {
            lines.push(`${indent}[DIR]  ${child}/`);
            lines.push(...listAll(child, `${indent}  `));
        } else {
            lines.push(`${indent}[FILE] ${child}`);
        }
    });
    return lines;
}

function copyNode(source, destination) {
    const sourceNode = state.nodes[source];
    state.nodes[destination] = { ...sourceNode };

    if (sourceNode.type === "dir") {
        childrenOf(source).forEach((child) => {
            copyNode(child, `${destination}/${baseName(child)}`);
        });
    }
}

function deleteTree(path) {
    Object.keys(state.nodes)
        .filter((key) => key === path || key.startsWith(`${path}/`))
        .forEach((key) => {
            delete state.nodes[key];
        });
}

function renderSidePanel() {
    const items = listAll();
    fileTreeEl.innerHTML = "";

    if (items.length === 0) {
        const empty = document.createElement("li");
        empty.className = "empty";
        empty.textContent = "(empty)";
        fileTreeEl.appendChild(empty);
    } else {
        items.forEach((item) => {
            const li = document.createElement("li");
            li.textContent = item;
            fileTreeEl.appendChild(li);
        });
    }

    if (state.backup) {
        backupStatusEl.textContent = `Backup saved: ${state.backup.savedAt}`;
        backupStatusEl.classList.add("ready");
    } else {
        backupStatusEl.textContent = "No backup saved";
        backupStatusEl.classList.remove("ready");
    }
}

function renderMenuButtons() {
    menuButtonsEl.innerHTML = "";
    MENU_ITEMS.forEach((item) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = `${item.id}. ${item.label}`;
        attachTooltip(button, item);
        button.addEventListener("click", () => {
            if (!sessionOpen) {
                return;
            }
            if (pending) {
                print("Finish the current operation first, or type cancel.");
                inputEl.focus();
                return;
            }
            handleChoice(item.id);
        });
        menuButtonsEl.appendChild(button);
    });
}

function startPrompt(steps, onComplete) {
    pending = {
        steps,
        values: [],
        index: 0,
        onComplete
    };
    setPrompt(steps[0]);
}

function finishOperation(message) {
    if (message) {
        print(message);
    }
    pending = null;
    saveState();
    renderSidePanel();
    showMenu();
}

function handleChoice(choice) {
    switch (choice) {
        case "1":
            startPrompt(["Enter file name:", "Enter file content:"], ([name, content]) => {
                const path = normalizePath(name);
                if (!path) {
                    return finishOperation("Invalid file name.");
                }
                if (exists(path)) {
                    return finishOperation("Name already exists.");
                }
                if (!isDir(parentPath(path))) {
                    return finishOperation("Parent directory does not exist.");
                }
                state.nodes[path] = { type: "file", content: content };
                finishOperation("File created successfully.");
            });
            break;

        case "2":
            startPrompt(["Enter directory name:"], ([name]) => {
                const path = normalizePath(name);
                if (!path) {
                    return finishOperation("Invalid directory name.");
                }
                if (exists(path)) {
                    return finishOperation("Name already exists.");
                }
                if (!isDir(parentPath(path))) {
                    return finishOperation("Parent directory does not exist.");
                }
                state.nodes[path] = { type: "dir" };
                finishOperation("Directory created successfully.");
            });
            break;

        case "3": {
            const items = listAll();
            if (items.length === 0) {
                print("No files or directories found.");
            } else {
                print("Files and directories:");
                items.forEach((item) => print(item));
            }
            showMenu();
            break;
        }

        case "4":
            startPrompt(["Enter source file:", "Enter destination file:"], ([sourceName, destName]) => {
                const source = normalizePath(sourceName);
                const destination = normalizePath(destName);
                if (!source || !destination) {
                    return finishOperation("Invalid file name.");
                }
                if (!isFile(source)) {
                    return finishOperation("Source file not found.");
                }
                if (exists(destination)) {
                    return finishOperation("Destination already exists.");
                }
                if (!isDir(parentPath(destination))) {
                    return finishOperation("Parent directory does not exist.");
                }
                state.nodes[destination] = { ...state.nodes[source] };
                finishOperation("File copied successfully.");
            });
            break;

        case "5":
            startPrompt(["Enter source file:", "Enter destination path:"], ([sourceName, destName]) => {
                const source = normalizePath(sourceName);
                const destination = normalizePath(destName);
                if (!source || !destination) {
                    return finishOperation("Invalid file name.");
                }
                if (!isFile(source)) {
                    return finishOperation("Source file not found.");
                }
                if (exists(destination)) {
                    return finishOperation("Destination already exists.");
                }
                if (!isDir(parentPath(destination))) {
                    return finishOperation("Parent directory does not exist.");
                }
                state.nodes[destination] = { ...state.nodes[source] };
                delete state.nodes[source];
                finishOperation("File moved successfully.");
            });
            break;

        case "6":
            startPrompt(["Enter current name:", "Enter new name:"], ([oldName, newName]) => {
                const source = normalizePath(oldName);
                const destination = normalizePath(newName);
                if (!source || !destination) {
                    return finishOperation("Invalid name.");
                }
                if (!exists(source)) {
                    return finishOperation("File or directory not found.");
                }
                if (exists(destination)) {
                    return finishOperation("Destination already exists.");
                }
                if (!isDir(parentPath(destination))) {
                    return finishOperation("Parent directory does not exist.");
                }
                if (destination === source || destination.startsWith(`${source}/`)) {
                    return finishOperation("Cannot rename into itself.");
                }

                const moving = Object.keys(state.nodes)
                    .filter((key) => key === source || key.startsWith(`${source}/`))
                    .sort();

                moving.forEach((key) => {
                    const nextKey = key === source ? destination : `${destination}${key.slice(source.length)}`;
                    state.nodes[nextKey] = state.nodes[key];
                    delete state.nodes[key];
                });

                finishOperation("Renamed successfully.");
            });
            break;

        case "7":
            startPrompt(["Enter file name:"], ([name]) => {
                const path = normalizePath(name);
                if (!path || !isFile(path)) {
                    return finishOperation("File not found.");
                }
                delete state.nodes[path];
                finishOperation("File deleted successfully.");
            });
            break;

        case "8":
            startPrompt(["Enter empty directory name:"], ([name]) => {
                const path = normalizePath(name);
                if (!path || !isDir(path)) {
                    return finishOperation("Directory not found.");
                }
                if (childrenOf(path).length > 0) {
                    return finishOperation("Directory is not empty.");
                }
                delete state.nodes[path];
                finishOperation("Empty directory deleted successfully.");
            });
            break;

        case "9":
            startPrompt(["Enter file name:"], ([name]) => {
                const path = normalizePath(name);
                if (!path || !isFile(path)) {
                    return finishOperation("File not found.");
                }
                print(`Content of ${path}:`);
                print(state.nodes[path].content || "(empty file)");
                finishOperation("");
            });
            break;

        case "10":
            state.backup = {
                savedAt: new Date().toISOString().slice(0, 19).replace("T", " "),
                nodes: JSON.parse(JSON.stringify(state.nodes))
            };
            finishOperation("Backup completed successfully.");
            break;

        case "11":
            if (!state.backup) {
                print("No backup found.");
                showMenu();
                break;
            }
            state.nodes = JSON.parse(JSON.stringify(state.backup.nodes));
            finishOperation("Files and directories restored successfully.");
            break;

        case "0":
            sessionOpen = false;
            pending = null;
            print("Thank you for using the system.");
            print("Session closed. Refresh the page to start again.");
            setPrompt("Session closed");
            inputEl.disabled = true;
            formEl.querySelector("button").disabled = true;
            menuButtonsEl.querySelectorAll("button").forEach((button) => {
                button.disabled = true;
            });
            break;

        default:
            print("Invalid choice. Try again.");
            showMenu();
    }
}

function handleInput(value) {
    if (!sessionOpen) {
        return;
    }

    const text = value.trim();

    if (pending) {
        if (text.toLowerCase() === "cancel") {
            pending = null;
            print("Operation cancelled.");
            showMenu();
            return;
        }

        pending.values.push(value);
        pending.index += 1;

        if (pending.index < pending.steps.length) {
            setPrompt(pending.steps[pending.index]);
            return;
        }

        const callback = pending.onComplete;
        const values = pending.values;
        pending = null;
        callback(values);
        return;
    }

    if (!text) {
        print("Invalid choice. Try again.");
        showMenu();
        return;
    }

    handleChoice(text);
}

formEl.addEventListener("submit", (event) => {
    event.preventDefault();
    hideMenuTooltip();
    handleInput(inputEl.value);
});

outputEl.addEventListener("scroll", hideMenuTooltip);
window.addEventListener("scroll", hideMenuTooltip, true);

renderMenuButtons();
renderSidePanel();
print("Welcome to the File Management System");
showMenu();
