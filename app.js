// ========== Tushar Dashboard ==========
(function() {
  "use strict";

  // ========== DOM ELEMENTS ==========
  var dom = {
    app: document.getElementById("app"),
    sidebar: document.getElementById("sidebar"),
    logo: document.getElementById("logo"),
    themeBtn: document.getElementById("theme-btn"),
    collapseBtn: document.getElementById("collapse-btn"),
    searchInput: document.getElementById("search-input"),
    toolsList: document.getElementById("tools-list"),
    utilitiesList: document.getElementById("utilities-list"),
    bookmarksCount: document.getElementById("bookmarks-count"),
    notesCount: document.getElementById("notes-count"),
    tasksCount: document.getElementById("tasks-count"),
    newSpaceBtn: document.getElementById("new-space-btn"),
    spacesList: document.getElementById("spaces-list"),
    activityList: document.getElementById("activity-list"),
    clearActivityBtn: document.getElementById("clear-activity-btn"),
    exportBtn: document.getElementById("export-btn"),
    importBtn: document.getElementById("import-btn"),
    importInput: document.getElementById("import-input"),
    main: document.getElementById("main"),
    mobileMenuBtn: document.getElementById("mobile-menu-btn"),
    pageTitle: document.getElementById("page-title"),
    spaceOptionsBtn: document.getElementById("space-options-btn"),
    newPageBtn: document.getElementById("new-page-btn"),
    newBoxBtn: document.getElementById("new-box-btn"),
    tabsList: document.getElementById("tabs-list"),
    pageOptionsBtn: document.getElementById("page-options-btn"),
    chipsList: document.getElementById("chips-list"),
    contentArea: document.getElementById("content-area"),
    boxesContainer: document.getElementById("boxes-container"),
    emptyState: document.getElementById("empty-state"),
    emptyNewBoxBtn: document.getElementById("empty-new-box-btn"),
    utilityPanel: document.getElementById("utility-panel"),
    utilityTitle: document.getElementById("utility-title"),
    utilitySub: document.getElementById("utility-sub"),
    utilityBody: document.getElementById("utility-body"),
    utilityCloseBtn: document.getElementById("utility-close-btn"),
    drawer: document.getElementById("drawer"),
    drawerTitle: document.getElementById("drawer-title"),
    drawerSub: document.getElementById("drawer-sub"),
    drawerCloseBtn: document.getElementById("drawer-close-btn"),
    drawerBody: document.getElementById("drawer-body"),
    modal: document.getElementById("modal"),
    modalOverlay: document.getElementById("modal-overlay"),
    modalTitle: document.getElementById("modal-title"),
    modalSub: document.getElementById("modal-sub"),
    modalCloseBtn: document.getElementById("modal-close-btn"),
    modalForm: document.getElementById("modal-form"),
    contextMenu: document.getElementById("context-menu"),
    quickView: document.getElementById("quick-view"),
    quickViewOverlay: document.getElementById("quick-view-overlay"),
    quickViewTitle: document.getElementById("quick-view-title"),
    quickViewBody: document.getElementById("quick-view-body"),
    quickViewFooter: document.getElementById("quick-view-footer"),
    quickViewCloseBtn: document.getElementById("quick-view-close-btn"),
    
    // Secret Notes elements
    secretToggleBtn: document.getElementById("secret-toggle-btn"),
    secretNotesContainer: document.getElementById("secret-notes-container"),
    secretNotesCount: document.getElementById("secret-notes-count")
  };

  // ========== CONSTANTS ==========
  var STORAGE_KEY = "flowboard_v2";
  var THEME_KEY = "flowboard_theme";

  // ========== STATE ==========
  var state = {
  ui: {
    collapsed: false,
    activeTool: "bookmarks",
    activeUtility: null,
    view: "grid",
    filter: "All",
    drawerFilter: null,
    secretUnlocked: false,
    columns: "auto"  // Auto-adjusting by default
  },
  active: {
    spaceId: null,
    pageId: null
  },
  spaces: [],
  feed: [],
  secretNotes: [],
  secretPasswordHash: null
};

// ========== STATE NORMALIZATION ==========
function normalizeState(s) {
  if (!s) s = {};
  if (!s.ui) s.ui = {};
  if (!s.active) s.active = {};
  if (!s.data) s.data = {};
  
  // Initialize data arrays
  if (!s.data.bookmarks) s.data.bookmarks = [];
  if (!s.data.notes) s.data.notes = [];
  if (!s.data.tasks) s.data.tasks = [];
  if (!s.data.spaces) s.data.spaces = [];
  if (!s.data.pages) s.data.pages = [];
  if (!s.data.boxes) s.data.boxes = [];
  
  // UI defaults
  s.ui.collapsed = s.ui.collapsed !== undefined ? s.ui.collapsed : false;
  s.ui.activeTool = s.ui.activeTool || "bookmarks";
  s.ui.activeUtility = s.ui.activeUtility || null;
  s.ui.view = s.ui.view || "grid";
  s.ui.filter = s.ui.filter || "All";
  s.ui.drawerFilter = s.ui.drawerFilter || null;
  s.ui.secretUnlocked = false;
  s.ui.columns = s.ui.columns || "auto";
  s.ui.theme = s.ui.theme || "dark";
  
  // Active defaults
  s.active.spaceId = s.active.spaceId || null;
  s.active.pageId = s.active.pageId || null;
  
  // Initialize order for items that don't have it
  ["bookmarks", "notes", "tasks"].forEach(function(type) {
    if (s.data && s.data[type]) {
      s.data[type].forEach(function(item, index) {
        if (item && (item.order === undefined || item.order === null)) {
          item.order = index;
        }
      });
    }
  });
  
  return s;
}

// Temporary password storage (never saved to localStorage)
var currentSecretPassword = null;

// ========== SECRET NOTES HELPERS ==========

function hashPassword(password) {
  var hash = 0;
  for (var i = 0; i < password.length; i++) {
    var char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return "sec_" + Math.abs(hash).toString(36) + "_" + password.length + "_v1";
}

function encryptText(text, password) {
  if (!text || !password) return "";
  var result = "";
  for (var i = 0; i < text.length; i++) {
    var charCode = text.charCodeAt(i) ^ password.charCodeAt(i % password.length);
    result += String.fromCharCode(charCode);
  }
  try {
    return btoa(unescape(encodeURIComponent(result)));
  } catch (e) {
    return btoa(result);
  }
}

function decryptText(encryptedText, password) {
  if (!encryptedText || !password) return "";
  try {
    var decoded = decodeURIComponent(escape(atob(encryptedText)));
    var result = "";
    for (var i = 0; i < decoded.length; i++) {
      var charCode = decoded.charCodeAt(i) ^ password.charCodeAt(i % password.length);
      result += String.fromCharCode(charCode);
    }
    return result;
  } catch (e) {
    try {
      var decoded2 = atob(encryptedText);
      var result2 = "";
      for (var j = 0; j < decoded2.length; j++) {
        var charCode2 = decoded2.charCodeAt(j) ^ password.charCodeAt(j % password.length);
        result2 += String.fromCharCode(charCode2);
      }
      return result2;
    } catch (e2) {
      return "[Decryption failed]";
    }
  }
}

function getPasswordStrength(password) {
  if (!password) return { level: "none", score: 0, text: "" };
  
  var score = 0;
  var feedback = [];
  
  if (password.length >= 6) score++;
  else feedback.push("At least 6 characters");
  
  if (password.length >= 10) score++;
  
  if (/[A-Z]/.test(password)) score++;
  else feedback.push("Add uppercase letter");
  
  if (/[0-9]/.test(password)) score++;
  else feedback.push("Add a number");
  
  if (/[^A-Za-z0-9]/.test(password)) score++;
  else feedback.push("Add special character (!@#$)");
  
  var level = "weak";
  var text = "Weak";
  
  if (score >= 4) {
    level = "strong";
    text = "Strong 💪";
  } else if (score >= 2) {
    level = "medium";
    text = "Medium";
  }
  
  return { level: level, score: score, text: text, feedback: feedback };
}

  // ========== UTILITIES DATA ==========
  var utilitiesConfig = {
    "list-converter": {
      title: "List Converter",
      sub: "Convert between different list formats",
      render: renderListConverter
    },
    "formatter": {
      title: "Text Formatter",
      sub: "Format and transform text",
      render: renderFormatter
    },
    "comparator": {
      title: "Text Comparator",
      sub: "Compare two texts side by side",
      render: renderComparator
    },
    "sql-cheatsheet": {
      title: "SQL Cheatsheet",
      sub: "Quick reference for SQL commands",
      render: renderSqlCheatsheet
    }
  };

  // ========== HELPER UTILITIES ==========
  function generateId() {
    return Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
  }

  function escapeHtml(text) {
    var div = document.createElement("div");
    div.textContent = text || "";
    return div.innerHTML;
  }

  function truncate(str, len) {
    if (!str) return "";
    return str.length > len ? str.slice(0, len) + "…" : str;
  }

  function formatTime(ts) {
    var diff = Math.floor((Date.now() - ts) / 1000);
    if (diff < 60) return "just now";
    if (diff < 3600) return Math.floor(diff / 60) + "m ago";
    if (diff < 86400) return Math.floor(diff / 3600) + "h ago";
    return Math.floor(diff / 86400) + "d ago";
  }

  function formatUrl(url) {
    try {
      return new URL(url).hostname.replace("www.", "");
    } catch (e) {
      return truncate(url, 25);
    }
  }

  // ========== THEME ==========
  function loadTheme() {
    var theme = localStorage.getItem(THEME_KEY) || "light";
    document.documentElement.setAttribute("data-theme", theme);
    dom.themeBtn.textContent = theme === "dark" ? "☀️" : "🌙";
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute("data-theme");
    var next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    dom.themeBtn.textContent = next === "dark" ? "☀️" : "🌙";
  }

  // ========== STORAGE ==========
  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function loadState() {
    try {
      var data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        var parsed = JSON.parse(data);
        state = normalizeState(parsed);
      } else {
        state = normalizeState(state);
      }
    } catch (e) {
      console.error("Load error:", e);
      state = normalizeState(state);
    }
  }

  function normalizeState(s) {
    s.ui = s.ui || {};
    s.ui.collapsed = s.ui.collapsed || false;
    s.ui.activeTool = s.ui.activeTool || "bookmarks";
    s.ui.activeUtility = s.ui.activeUtility || null;
    s.ui.view = s.ui.view || "grid";
    s.ui.filter = s.ui.filter || "All";
    s.ui.drawerFilter = s.ui.drawerFilter || null;
s.ui.secretUnlocked = false; // Always start locked for security
s.ui.columns = s.ui.columns || "auto";
  
  // Normalize secret notes
  s.secretNotes = Array.isArray(s.secretNotes) ? s.secretNotes : [];
  s.secretPasswordHash = s.secretPasswordHash || null;

    s.active = s.active || {};
    s.spaces = Array.isArray(s.spaces) ? s.spaces : [];
    s.feed = Array.isArray(s.feed) ? s.feed : [];

    s.spaces.forEach(function(space) {
      space.id = space.id || generateId();
      space.name = space.name || "Untitled";
      space.createdAt = space.createdAt || Date.now();
      space.pages = Array.isArray(space.pages) ? space.pages : [];

      space.pages.forEach(function(page) {
        page.id = page.id || generateId();
        page.name = page.name || "Untitled";
        page.createdAt = page.createdAt || Date.now();
        page.boxes = Array.isArray(page.boxes) ? page.boxes : [];

        page.boxes.forEach(function(box) {
          box.id = box.id || generateId();
          box.name = box.name || "Untitled";
          box.category = box.category || "General";
          box.color = box.color || "#6366f1";
          box.createdAt = box.createdAt || Date.now();
          box.items = box.items || { bookmarks: [], notes: [], tasks: [] };

          ["bookmarks", "notes", "tasks"].forEach(function(type) {
            box.items[type] = Array.isArray(box.items[type]) ? box.items[type] : [];
            box.items[type].forEach(function(item) {
              item.id = item.id || generateId();
              item.type = type;
              item.title = item.title || "";
              item.createdAt = item.createdAt || Date.now();
              item.spaceId = space.id;
              item.pageId = page.id;
              item.boxId = box.id;
              if (type === "bookmarks") item.url = item.url || "";
              if (type === "notes") item.body = item.body || "";
              if (type === "tasks") {
                item.due = item.due || "";
                item.done = item.done || false;
              }
            });
          });
        });
      });

      if (space.pages.length === 0) {
        space.pages.push({
          id: generateId(),
          name: "Home",
          createdAt: Date.now(),
          boxes: []
        });
      }
    });

    if (s.spaces.length === 0) {
      var spaceId = generateId();
      var pageId = generateId();
      var boxId = generateId();

      s.spaces.push({
        id: spaceId,
        name: "My Dashboard",
        createdAt: Date.now(),
        pages: [{
          id: pageId,
          name: "Home",
          createdAt: Date.now(),
          boxes: [{
            id: boxId,
            name: "Getting Started",
            category: "General",
            color: "#6366f1",
            createdAt: Date.now(),
            items: {
              bookmarks: [{
                id: generateId(),
                type: "bookmarks",
                title: "Example Link",
                url: "https://github.com",
                createdAt: Date.now(),
                spaceId: spaceId,
                pageId: pageId,
                boxId: boxId
              }],
              notes: [{
                id: generateId(),
                type: "notes",
                title: "Welcome!",
                body: "This is your personal dashboard.\n\n• Click bookmarks to open them\n• Click notes/tasks to view details\n• Use + buttons to add items\n• Right-click items to delete",
                createdAt: Date.now(),
                spaceId: spaceId,
                pageId: pageId,
                boxId: boxId
              }],
              tasks: [{
                id: generateId(),
                type: "tasks",
                title: "Try adding a bookmark",
                due: "",
                done: false,
                createdAt: Date.now(),
                spaceId: spaceId,
                pageId: pageId,
                boxId: boxId
              }]
            }
          }]
        }]
      });

      s.active.spaceId = spaceId;
      s.active.pageId = pageId;
    }

    var activeSpace = null;
    for (var i = 0; i < s.spaces.length; i++) {
      if (s.spaces[i].id === s.active.spaceId) {
        activeSpace = s.spaces[i];
        break;
      }
    }

    if (!activeSpace) {
      s.active.spaceId = s.spaces[0].id;
      s.active.pageId = s.spaces[0].pages[0].id;
    } else {
      var activePage = null;
      for (var j = 0; j < activeSpace.pages.length; j++) {
        if (activeSpace.pages[j].id === s.active.pageId) {
          activePage = activeSpace.pages[j];
          break;
        }
      }
      if (!activePage) {
        s.active.pageId = activeSpace.pages[0].id;
      }
    }

    return s;
  }

  // ========== GETTERS ==========
  function getSpace(id) {
    var searchId = id || state.active.spaceId;
    for (var i = 0; i < state.spaces.length; i++) {
      if (state.spaces[i].id === searchId) {
        return state.spaces[i];
      }
    }
    return null;
  }

  function getPage(spaceId, pageId) {
    var space = getSpace(spaceId);
    var searchPageId = pageId || state.active.pageId;
    if (!space) return null;
    for (var i = 0; i < space.pages.length; i++) {
      if (space.pages[i].id === searchPageId) {
        return space.pages[i];
      }
    }
    return null;
  }

  function getBox(spaceId, pageId, boxId) {
    var page = getPage(spaceId, pageId);
    if (!page) return null;
    for (var i = 0; i < page.boxes.length; i++) {
      if (page.boxes[i].id === boxId) {
        return page.boxes[i];
      }
    }
    return null;
  }

  function getAllItems() {
    var items = { bookmarks: [], notes: [], tasks: [] };
    state.spaces.forEach(function(space) {
      space.pages.forEach(function(page) {
        page.boxes.forEach(function(box) {
          ["bookmarks", "notes", "tasks"].forEach(function(type) {
            items[type] = items[type].concat(box.items[type]);
          });
        });
      });
    });
    return items;
  }

  function getCategories() {
    var page = getPage();
    var cats = ["All"];
    if (page) {
      page.boxes.forEach(function(box) {
        if (cats.indexOf(box.category) === -1) {
          cats.push(box.category);
        }
      });
    }
    return cats;
  }

  function countSpaceItems(spaceId) {
    var space = getSpace(spaceId);
    var count = 0;
    if (space) {
      space.pages.forEach(function(page) {
        page.boxes.forEach(function(box) {
          count += box.items.bookmarks.length;
          count += box.items.notes.length;
          count += box.items.tasks.length;
        });
      });
    }
    return count;
  }

  function findItem(type, id) {
    for (var s = 0; s < state.spaces.length; s++) {
      var space = state.spaces[s];
      for (var p = 0; p < space.pages.length; p++) {
        var page = space.pages[p];
        for (var b = 0; b < page.boxes.length; b++) {
          var box = page.boxes[b];
          var items = box.items[type];
          if (items) {
            for (var i = 0; i < items.length; i++) {
              if (items[i].id === id) {
                return items[i];
              }
            }
          }
        }
      }
    }
    return null;
  }

  // ========== FEED ==========
  function addFeed(action, meta) {
    state.feed.unshift({
      id: generateId(),
      action: action,
      meta: meta || "",
      at: Date.now()
    });
    state.feed = state.feed.slice(0, 20);
  }

  function clearFeed() {
    if (!confirm("Clear all activity?")) return;
    state.feed = [];
    addFeed("Activity cleared");
    render();
  }

// ========== SECRET NOTES CRUD ==========

function addSecretNote(title, body) {
  if (!state.ui.secretUnlocked || !currentSecretPassword) {
    alert("Please unlock secret notes first!");
    return;
  }
  
  var encryptedTitle = encryptText(title, currentSecretPassword);
  var encryptedBody = encryptText(body, currentSecretPassword);
  
  state.secretNotes.unshift({
    id: generateId(),
    title: encryptedTitle,
    body: encryptedBody,
    createdAt: Date.now(),
    updatedAt: Date.now()
  });
  
  addFeed("Secret note added", "🔐 •••••");
  render();
}

function deleteSecretNote(id) {
  if (!state.ui.secretUnlocked) return;
  
  for (var i = 0; i < state.secretNotes.length; i++) {
    if (state.secretNotes[i].id === id) {
      state.secretNotes.splice(i, 1);
      addFeed("Secret note deleted", "🔐 •••••");
      render();
      return true;
    }
  }
  return false;
}

function getDecryptedSecretNote(id) {
  if (!currentSecretPassword) return null;
  
  for (var i = 0; i < state.secretNotes.length; i++) {
    if (state.secretNotes[i].id === id) {
      var note = state.secretNotes[i];
      return {
        id: note.id,
        title: decryptText(note.title, currentSecretPassword),
        body: decryptText(note.body, currentSecretPassword),
        createdAt: note.createdAt,
        updatedAt: note.updatedAt
      };
    }
  }
  return null;
}

function getAllDecryptedSecretNotes() {
  if (!currentSecretPassword) return [];
  
  var notes = [];
  for (var i = 0; i < state.secretNotes.length; i++) {
    var note = state.secretNotes[i];
    notes.push({
      id: note.id,
      title: decryptText(note.title, currentSecretPassword),
      body: decryptText(note.body, currentSecretPassword),
      createdAt: note.createdAt,
      updatedAt: note.updatedAt
    });
  }
  return notes;
}

function lockSecretNotes() {
  state.ui.secretUnlocked = false;
  currentSecretPassword = null;
  
  dom.secretNotesContainer.hidden = true;
  dom.secretToggleBtn.textContent = "🔒 Locked";
  dom.secretToggleBtn.classList.remove("unlocked");
  
  // If viewing secret notes, close drawer
  if (state.ui.activeTool === "secret-notes") {
    closeDrawer();
  }
  
  addFeed("Secret notes locked", "🔒");
  saveState();
}

function unlockSecretNotes(password) {
  var hash = hashPassword(password);
  
  // First time setup - no password set yet
  if (!state.secretPasswordHash) {
    if (password.length < 4) {
      alert("Password must be at least 4 characters!");
      return false;
    }
    
    state.secretPasswordHash = hash;
    currentSecretPassword = password;
    state.ui.secretUnlocked = true;
    console.log("Password created successfully!");
    console.log("secretNotesContainer:", dom.secretNotesContainer);
    
    dom.secretNotesContainer.hidden = false;
    dom.secretToggleBtn.textContent = "🔓 Unlocked";
    dom.secretToggleBtn.classList.add("unlocked");
    
    addFeed("Secret notes created", "🔐 Password set");
    saveState();
    return true;
  }
  
  // Verify password
  if (hash === state.secretPasswordHash) {
    currentSecretPassword = password;
    state.ui.secretUnlocked = true;
    
    dom.secretNotesContainer.hidden = false;
    dom.secretToggleBtn.textContent = "🔓 Unlocked";
    dom.secretToggleBtn.classList.add("unlocked");
    
    addFeed("Secret notes unlocked", "🔓");
    saveState();
    return true;
  } else {
    // Wrong password
    return false;
  }
}

function showPasswordModal(mode) {
  // mode: "unlock" or "setup"
  var isSetup = mode === "setup" || !state.secretPasswordHash;
  
  var title = isSetup ? "Create Secret Password" : "Unlock Secret Notes";
  var sub = isSetup ? "This password will protect your secret notes" : "Enter your password to view secret notes";
  var buttonText = isSetup ? "Create Password" : "Unlock";
  
  var html = '<div class="form-group">';
  html += '<label class="form-label">Password</label>';
  html += '<div class="password-input-wrapper">';
  html += '<input type="password" class="form-input" id="secret-password-input" placeholder="Enter password..." autocomplete="off" />';
  html += '<button type="button" class="password-toggle-btn" id="password-toggle-btn">👁️</button>';
  html += '</div>';
  
  if (isSetup) {
    html += '<div class="password-strength" id="password-strength">';
    html += '<div class="password-strength-bar" id="password-strength-bar"></div>';
    html += '</div>';
    html += '<div class="password-hint" id="password-hint"></div>';
  }
  
  html += '</div>';
  
  if (isSetup) {
    html += '<div class="form-group">';
    html += '<label class="form-label">Confirm Password</label>';
    html += '<div class="password-input-wrapper">';
    html += '<input type="password" class="form-input" id="secret-password-confirm" placeholder="Confirm password..." autocomplete="off" />';
    html += '</div>';
    html += '</div>';
    
    html += '<div class="auto-lock-warning">';
    html += '⚠️ Remember this password! It cannot be recovered if forgotten.';
    html += '</div>';
  }
  
  html += '<div class="form-actions">';
  html += '<button type="button" class="action-btn secondary" id="password-cancel-btn">Cancel</button>';
  html += '<button type="submit" class="action-btn primary" id="password-submit-btn">' + buttonText + '</button>';
  html += '</div>';
  
  dom.modalTitle.textContent = title;
  dom.modalSub.textContent = sub;
  dom.modalForm.innerHTML = html;
  dom.modal.hidden = false;
  
  var passwordInput = document.getElementById("secret-password-input");
  var toggleBtn = document.getElementById("password-toggle-btn");
  var cancelBtn = document.getElementById("password-cancel-btn");
  var strengthBar = document.getElementById("password-strength-bar");
  var hintEl = document.getElementById("password-hint");
  var confirmInput = document.getElementById("secret-password-confirm");
  
  // Focus password input
  setTimeout(function() {
    passwordInput.focus();
  }, 100);
  
  // Toggle password visibility
  toggleBtn.addEventListener("click", function() {
    if (passwordInput.type === "password") {
      passwordInput.type = "text";
      if (confirmInput) confirmInput.type = "text";
      toggleBtn.textContent = "🙈";
    } else {
      passwordInput.type = "password";
      if (confirmInput) confirmInput.type = "password";
      toggleBtn.textContent = "👁️";
    }
  });
  
  // Password strength indicator (only for setup)
  if (isSetup) {
    passwordInput.addEventListener("input", function() {
      var strength = getPasswordStrength(passwordInput.value);
      
      strengthBar.className = "password-strength-bar";
      if (strength.level !== "none") {
        strengthBar.classList.add(strength.level);
      }
      
      hintEl.className = "password-hint " + strength.level;
      hintEl.textContent = strength.text;
      
      if (strength.feedback && strength.feedback.length > 0 && strength.level !== "strong") {
        hintEl.textContent += " - " + strength.feedback[0];
      }
    });
  }
  
  // Cancel button
  cancelBtn.addEventListener("click", function() {
    closeModal();
  });
  
  // Form submit
  dom.modalForm.onsubmit = function(e) {
    e.preventDefault();
    
    var password = passwordInput.value;
    
    if (isSetup) {
      // Setup mode - check confirmation
      var confirm = confirmInput.value;
      
      if (password.length < 4) {
        passwordInput.classList.add("shake");
        setTimeout(function() { passwordInput.classList.remove("shake"); }, 400);
        hintEl.textContent = "Password must be at least 4 characters!";
        hintEl.className = "password-hint weak";
        return;
      }
      
      if (password !== confirm) {
        confirmInput.classList.add("shake");
        setTimeout(function() { confirmInput.classList.remove("shake"); }, 400);
        alert("Passwords do not match!");
        return;
      }
      
      // Create password
      if (unlockSecretNotes(password)) {
        closeModal();
        render();
      }
    } else {
      // Unlock mode - verify password
      if (unlockSecretNotes(password)) {
        closeModal();
        render();
      } else {
        // Wrong password - shake animation
        passwordInput.classList.add("shake");
        setTimeout(function() { passwordInput.classList.remove("shake"); }, 400);
        passwordInput.value = "";
        passwordInput.focus();
        
        // Show error
        var errorDiv = document.createElement("div");
        errorDiv.className = "password-hint weak";
        errorDiv.textContent = "❌ Wrong password! Try again.";
        errorDiv.style.marginTop = "8px";
        
        var existing = dom.modalForm.querySelector(".password-hint.weak");
        if (existing) existing.remove();
        
        passwordInput.parentElement.after(errorDiv);
      }
    }
  };
}

function showAddSecretNoteModal() {
  if (!state.ui.secretUnlocked) {
    alert("Please unlock secret notes first!");
    return;
  }
  
  var html = '<div class="form-group">';
  html += '<label class="form-label">Title</label>';
  html += '<input type="text" class="form-input" name="title" placeholder="Note title..." required />';
  html += '</div>';
  
  html += '<div class="form-group">';
  html += '<label class="form-label">Secret Content</label>';
  html += '<textarea class="form-input" name="body" rows="6" placeholder="Write your secret note here..."></textarea>';
  html += '</div>';
  
  html += '<div class="auto-lock-warning">';
  html += '🔐 This note will be encrypted with your password';
  html += '</div>';
  
  html += '<div class="form-actions">';
  html += '<button type="button" class="action-btn secondary" id="modal-cancel-btn">Cancel</button>';
  html += '<button type="submit" class="action-btn primary">🔐 Save Secret Note</button>';
  html += '</div>';
  
  dom.modalTitle.textContent = "New Secret Note";
  dom.modalSub.textContent = "This note will be encrypted";
  dom.modalForm.innerHTML = html;
  dom.modal.hidden = false;
  
  var firstInput = dom.modalForm.querySelector("input");
  if (firstInput) {
    setTimeout(function() { firstInput.focus(); }, 100);
  }
  
  document.getElementById("modal-cancel-btn").onclick = closeModal;
  
  dom.modalForm.onsubmit = function(e) {
    e.preventDefault();
    var formData = new FormData(dom.modalForm);
    var title = formData.get("title") || "(Untitled)";
    var body = formData.get("body") || "";
    
    addSecretNote(title, body);
    closeModal();
  };
}

function openSecretNotesDrawer() {
  if (!state.ui.secretUnlocked) {
    showPasswordModal("unlock");
    return;
  }
  
  state.ui.activeTool = "secret-notes";
  updateToolActive();
  updateSecretToolActive();
  
  var notes = getAllDecryptedSecretNotes();
  var search = (dom.searchInput.value || "").toLowerCase();
  
  // Filter by search
  if (search) {
    notes = notes.filter(function(note) {
      var text = (note.title + " " + note.body).toLowerCase();
      return text.indexOf(search) !== -1;
    });
  }
  
  // Sort by date
  notes.sort(function(a, b) { return b.createdAt - a.createdAt; });
  
  dom.drawerTitle.textContent = "🔐 Secret Notes";
  dom.drawerSub.textContent = notes.length + " encrypted notes";
  
  var html = '';
  
  // Add new button
  html += '<button type="button" class="action-btn primary" id="add-secret-note-btn" style="width:100%;margin-bottom:16px;">';
  html += '+ Add Secret Note';
  html += '</button>';
  
  // Lock button
  html += '<button type="button" class="action-btn secondary" id="lock-notes-btn" style="width:100%;margin-bottom:16px;">';
  html += '🔒 Lock Secret Notes';
  html += '</button>';
  
  if (notes.length === 0) {
    html += '<div class="drawer-item">';
    html += '<div class="drawer-item-info">';
    html += '<div class="drawer-item-title">No secret notes yet</div>';
    html += '<div class="drawer-item-detail">Click "+ Add Secret Note" to create one</div>';
    html += '</div>';
    html += '</div>';
  } else {
    html += '<div class="drawer-list">';
    
    notes.forEach(function(note) {
      html += '<div class="drawer-item secret-item" data-id="' + note.id + '">';
      html += '<div class="drawer-item-info">';
      html += '<div class="drawer-item-title">🔐 ' + escapeHtml(note.title) + '</div>';
      html += '<div class="drawer-item-detail">' + escapeHtml(truncate(note.body, 50)) + '</div>';
      html += '<div class="drawer-item-location">' + formatTime(note.createdAt) + '</div>';
      html += '</div>';
      html += '<div class="drawer-item-actions">';
      html += '<button type="button" class="action-btn secondary secret-view-btn" data-id="' + note.id + '" style="height:28px;padding:0 10px;font-size:12px;">View</button>';
      html += '<button type="button" class="kebab-btn secret-menu-btn" data-id="' + note.id + '">⋮</button>';
      html += '</div>';
      html += '</div>';
    });
    
    html += '</div>';
  }
  
  dom.drawerBody.innerHTML = html;
  dom.drawer.hidden = false;
  
  // Bind add button
  var addBtn = document.getElementById("add-secret-note-btn");
  if (addBtn) {
    addBtn.addEventListener("click", function() {
      showAddSecretNoteModal();
    });
  }
  
  // Bind lock button
  var lockBtn = document.getElementById("lock-notes-btn");
  if (lockBtn) {
    lockBtn.addEventListener("click", function() {
      lockSecretNotes();
    });
  }
  
  // Bind view buttons
  var viewBtns = dom.drawerBody.querySelectorAll(".secret-view-btn");
  for (var i = 0; i < viewBtns.length; i++) {
    (function(btn) {
      btn.addEventListener("click", function() {
        var id = btn.getAttribute("data-id");
        var note = getDecryptedSecretNote(id);
        if (note) {
          openSecretNoteQuickView(note);
        }
      });
    })(viewBtns[i]);
  }
  
  // Bind menu buttons
  var menuBtns = dom.drawerBody.querySelectorAll(".secret-menu-btn");
  for (var j = 0; j < menuBtns.length; j++) {
    (function(btn) {
      btn.addEventListener("click", function(e) {
        e.stopPropagation();
        var id = btn.getAttribute("data-id");
        var note = getDecryptedSecretNote(id);
        if (!note) return;
        
        showContextMenu(e.clientX, e.clientY, [
          {
            label: "View",
            icon: "👁️",
            action: function() {
              openSecretNoteQuickView(note);
            }
          },
          {
            label: "Delete",
            icon: "🗑️",
            danger: true,
            action: function() {
              if (confirm('Delete secret note "' + note.title + '"?')) {
                deleteSecretNote(id);
                openSecretNotesDrawer();
              }
            }
          }
        ]);
      });
    })(menuBtns[j]);
  }
}

function openSecretNoteQuickView(note) {
  dom.quickViewTitle.textContent = "🔐 " + note.title;
  
  var bodyHtml = '';
  bodyHtml += '<div class="quick-view-secret">';
  bodyHtml += '<div class="quick-view-secret-label">';
  bodyHtml += '<span>🔐</span>';
  bodyHtml += '<span>Encrypted Note</span>';
  bodyHtml += '</div>';
  bodyHtml += '</div>';
  bodyHtml += '<div class="quick-view-note">' + escapeHtml(note.body || "No content") + '</div>';
  
  var footerHtml = '';
  footerHtml += '<span class="quick-view-time">Created ' + formatTime(note.createdAt) + '</span>';
  footerHtml += '<div class="quick-view-actions">';
  footerHtml += '<button type="button" class="action-btn danger" id="qv-delete-secret-btn">🗑️ Delete</button>';
  footerHtml += '</div>';
  
  dom.quickViewBody.innerHTML = bodyHtml;
  dom.quickViewFooter.innerHTML = footerHtml;
  dom.quickView.hidden = false;
  
  // Bind delete button
  var deleteBtn = document.getElementById("qv-delete-secret-btn");
  if (deleteBtn) {
    deleteBtn.addEventListener("click", function() {
      if (confirm('Delete secret note "' + note.title + '"?')) {
        deleteSecretNote(note.id);
        closeQuickView();
        openSecretNotesDrawer();
      }
    });
  }
}

function updateSecretToolActive() {
  var secretBtn = document.querySelector('.secret-tool-btn');
  if (secretBtn) {
    secretBtn.classList.toggle("active", state.ui.activeTool === "secret-notes");
  }
}



  // ========== CRUD: ITEMS ==========
  function addItem(type, spaceId, pageId, boxId, data) {
  var box = getBox(spaceId, pageId, boxId);  // ✅ ADD THIS LINE
  if (!box) return;  // ✅ ADD THIS LINE - safety check
  
  var item = {
    id: generateId(),
    title: data.title || "(Untitled)",
    url: data.url || "",
    body: data.body || "",
    due: data.due || "",
    done: data.done || false,
    spaceId: spaceId,
    pageId: pageId,
    boxId: boxId,
    order: data.order || 0,
    createdAt: Date.now()
  };

  if (type === "bookmarks") item.url = data.url || "";
  if (type === "notes") item.body = data.body || "";
  if (type === "tasks") {
    item.due = data.due || "";
    item.done = false;
  }

  box.items[type].unshift(item);
  addFeed("Item added", item.title);
  render();
}

// ========== DUPLICATE ITEM ==========
function duplicateItem(type, id) {
  var item = findItem(type, id);
  if (!item) return;
  
  var box = getBox(item.spaceId, item.pageId, item.boxId);
  if (!box) return;
  
  // Create a copy with new ID
  var newItem = {
    id: generateId(),
    title: item.title + " (Copy)",
    spaceId: item.spaceId,
    pageId: item.pageId,
    boxId: item.boxId,
    createdAt: Date.now()
  };
  
  // Copy type-specific properties
  if (type === "bookmarks") {
    newItem.url = item.url;
  } else if (type === "notes") {
    newItem.body = item.body;
  } else if (type === "tasks") {
    newItem.due = item.due;
    newItem.done = false; // New copy starts as not done
  }
  
  // Add to the same box
  box.items[type].unshift(newItem);
  
  addFeed("Item duplicated", newItem.title);
  render();
}

// ========== UPDATE ITEM ==========
function updateItem(type, id, newData) {
  for (var s = 0; s < state.spaces.length; s++) {
    var space = state.spaces[s];
    for (var p = 0; p < space.pages.length; p++) {
      var page = space.pages[p];
      for (var b = 0; b < page.boxes.length; b++) {
        var box = page.boxes[b];
        var items = box.items[type];
        if (items) {
          for (var i = 0; i < items.length; i++) {
            if (items[i].id === id) {
              // Update the item with new data
              if (newData.title !== undefined) items[i].title = newData.title;
              if (newData.url !== undefined) items[i].url = newData.url;
              if (newData.body !== undefined) items[i].body = newData.body;
              if (newData.due !== undefined) items[i].due = newData.due;
              items[i].updatedAt = Date.now();
              addFeed("Item updated", items[i].title);
              render();
              return true;
            }
          }
        }
      }
    }
  }
  return false;
}

// ========== DUPLICATE ITEM ==========
function duplicateItem(type, id) {
  var item = findItem(type, id);
  if (!item) return;
  
  var box = getBox(item.spaceId, item.pageId, item.boxId);
  if (!box) return;
  
  var newItem = {
    id: generateId(),
    title: item.title + " (Copy)",
    spaceId: item.spaceId,
    pageId: item.pageId,
    boxId: item.boxId,
    createdAt: Date.now()
  };
  
  if (type === "bookmarks") {
    newItem.url = item.url;
  } else if (type === "notes") {
    newItem.body = item.body;
  } else if (type === "tasks") {
    newItem.due = item.due;
    newItem.done = false;
  }
  
  box.items[type].unshift(newItem);
  addFeed("Item duplicated", newItem.title);
  render();
}

// ========== MOVE ITEM TO ANOTHER BOX ==========
function moveItemToBox(type, itemId, targetBoxId) {
  var item = findItem(type, itemId);
  if (!item) return;
  
  var sourceBox = getBox(item.spaceId, item.pageId, item.boxId);
  var targetBox = getBox(state.active.spaceId, state.active.pageId, targetBoxId);
  
  if (!sourceBox || !targetBox) return;
  if (item.boxId === targetBoxId) {
    showToast("⚠️ Item is already in this box!");
    return;
  }
  
  var sourceItems = sourceBox.items[type];
  for (var i = 0; i < sourceItems.length; i++) {
    if (sourceItems[i].id === itemId) {
      sourceItems.splice(i, 1);
      break;
    }
  }
  
  item.boxId = targetBoxId;
  targetBox.items[type].unshift(item);
  
  addFeed("Item moved", item.title + " → " + targetBox.name);
  showToast("✅ Moved to " + targetBox.name);
  render();
}

// ========== SHOW MOVE TO MENU ==========
function showMoveToMenu(x, y, type, itemId, currentBoxId) {
  var page = getPage();
  if (!page) return;
  
  var menuItems = [];
  
  for (var i = 0; i < page.boxes.length; i++) {
    var box = page.boxes[i];
    
    if (box.id === currentBoxId) {
      menuItems.push({
        label: "📍 " + box.name + " (current)",
        icon: "",
        action: function() {}
      });
    } else {
      (function(targetBox) {
        menuItems.push({
          label: targetBox.name,
          icon: "📁",
          action: function() {
            moveItemToBox(type, itemId, targetBox.id);
          }
        });
      })(box);
    }
  }
  
  if (page.boxes.length <= 1) {
    menuItems.push({
      label: "No other boxes available",
      icon: "⚠️",
      action: function() {}
    });
  }
  
  showContextMenu(x, y, menuItems);
}

  function deleteItem(type, id) {
    for (var s = 0; s < state.spaces.length; s++) {
      var space = state.spaces[s];
      for (var p = 0; p < space.pages.length; p++) {
        var page = space.pages[p];
        for (var b = 0; b < page.boxes.length; b++) {
          var box = page.boxes[b];
          var items = box.items[type];
          if (items) {
            for (var i = 0; i < items.length; i++) {
              if (items[i].id === id) {
                var deleted = items[i];
                items.splice(i, 1);
                addFeed("Item deleted", deleted.title);
                render();
                return true;
              }
            }
          }
        }
      }
    }
    return false;
  }

  function toggleTask(id) {
    var item = findItem("tasks", id);
    if (item) {
      item.done = !item.done;
      addFeed("Task updated", (item.done ? "✅ " : "⬜ ") + item.title);
      render();
    }
  }

  // ========== CRUD: SPACES ==========
  function createSpace(name) {
    var spaceId = generateId();
    var pageId = generateId();

    state.spaces.push({
      id: spaceId,
      name: name || "New Space",
      createdAt: Date.now(),
      pages: [{
        id: pageId,
        name: "Home",
        createdAt: Date.now(),
        boxes: []
      }]
    });

    state.active.spaceId = spaceId;
    state.active.pageId = pageId;
    addFeed("Space created", name);
    render();
  }

  function deleteSpace(id) {
    var space = getSpace(id);
    if (!space) return;
    if (!confirm('Delete "' + space.name + '"?')) return;

    for (var i = 0; i < state.spaces.length; i++) {
      if (state.spaces[i].id === id) {
        state.spaces.splice(i, 1);
        break;
      }
    }

    addFeed("Space deleted", space.name);

    if (state.spaces.length === 0) {
      state = normalizeState(state);
    } else if (state.active.spaceId === id) {
      state.active.spaceId = state.spaces[0].id;
      state.active.pageId = state.spaces[0].pages[0].id;
    }
    render();
  }

  function duplicateSpace(id) {
    var space = getSpace(id);
    if (!space) return;

    var copy = JSON.parse(JSON.stringify(space));
    copy.id = generateId();
    copy.name = space.name + " (Copy)";
    copy.createdAt = Date.now();

    copy.pages.forEach(function(page) {
      page.id = generateId();
      page.boxes.forEach(function(box) {
        box.id = generateId();
        ["bookmarks", "notes", "tasks"].forEach(function(type) {
          box.items[type].forEach(function(item) {
            item.id = generateId();
            item.spaceId = copy.id;
            item.pageId = page.id;
            item.boxId = box.id;
          });
        });
      });
    });

    state.spaces.push(copy);
    addFeed("Space duplicated", copy.name);
    render();
  }

  // ========== CRUD: PAGES ==========
  function createPage(name) {
    var space = getSpace();
    if (!space) return;

    var pageId = generateId();
    space.pages.push({
      id: pageId,
      name: name || "New Page",
      createdAt: Date.now(),
      boxes: []
    });

    state.active.pageId = pageId;
    addFeed("Page created", name);
    render();
  }

  function deletePage(id) {
    var space = getSpace();
    var page = getPage(state.active.spaceId, id);
    if (!space || !page) return;

    if (space.pages.length <= 1) {
      alert("Cannot delete the last page");
      return;
    }

    if (!confirm('Delete "' + page.name + '"?')) return;

    for (var i = 0; i < space.pages.length; i++) {
      if (space.pages[i].id === id) {
        space.pages.splice(i, 1);
        break;
      }
    }

    addFeed("Page deleted", page.name);

    if (state.active.pageId === id) {
      state.active.pageId = space.pages[0].id;
    }
    render();
  }

  // ========== CRUD: BOXES ==========
  function createBox(name, category, color) {
    var page = getPage();
    if (!page) return;

    page.boxes.unshift({
      id: generateId(),
      name: name || "New Box",
      category: category || "General",
      color: color || "#6366f1",
      createdAt: Date.now(),
      items: { bookmarks: [], notes: [], tasks: [] }
    });

    addFeed("Box created", name);
    render();
  }

  function deleteBox(id) {
    var page = getPage();
    var box = getBox(state.active.spaceId, state.active.pageId, id);
    if (!page || !box) return;

    if (!confirm('Delete "' + box.name + '"?')) return;

    for (var i = 0; i < page.boxes.length; i++) {
      if (page.boxes[i].id === id) {
        page.boxes.splice(i, 1);
        break;
      }
    }

    addFeed("Box deleted", box.name);
    render();
  }

  function duplicateBox(id) {
    var page = getPage();
    var box = getBox(state.active.spaceId, state.active.pageId, id);
    if (!page || !box) return;

    var copy = JSON.parse(JSON.stringify(box));
    copy.id = generateId();
    copy.name = box.name + " (Copy)";
    copy.createdAt = Date.now();

    ["bookmarks", "notes", "tasks"].forEach(function(type) {
      copy.items[type].forEach(function(item) {
        item.id = generateId();
        item.boxId = copy.id;
      });
    });

    var idx = -1;
    for (var i = 0; i < page.boxes.length; i++) {
      if (page.boxes[i].id === id) {
        idx = i;
        break;
      }
    }

    page.boxes.splice(idx + 1, 0, copy);
    addFeed("Box duplicated", copy.name);
    render();
  }

  function updateBoxCategory(id, category) {
    var box = getBox(state.active.spaceId, state.active.pageId, id);
    if (!box) return;
    box.category = category || "General";
    addFeed("Category changed", box.name);
    render();
  }

  function updateBoxColor(id, color) {
    var box = getBox(state.active.spaceId, state.active.pageId, id);
    if (!box) return;
    box.color = color || "#6366f1";
    addFeed("Color changed", box.name);
    render();
  }

  // ========== UTILITIES RENDERERS ==========
function renderListConverter() {
  var html = '<div class="utility-content">';
  html += '<div class="utility-section">';
  html += '<label class="form-label">Input List (one item per line)</label>';
  html += '<textarea class="form-input" id="list-input" rows="8" placeholder="Item 1&#10;Item 2&#10;Item 3"></textarea>';
  html += '</div>';
  
  html += '<div class="utility-section">';
  html += '<label class="form-label">Convert To</label>';
  html += '<div class="utility-options">';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="comma-space">Comma + Space (a, b, c)</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="comma">Comma Only (a,b,c)</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="semicolon">Semicolon (a; b; c)</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="pipe">Pipe (a | b | c)</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="newline">New Lines</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="bullet">• Bullet List</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="dash">- Dash List</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="numbered">1. Numbered List</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="checkbox">☐ Checkbox List</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="json">JSON Array</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="sql">SQL IN Clause</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="sql-numeric">SQL IN (Numeric)</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="html-ul">HTML &lt;ul&gt; List</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="html-ol">HTML &lt;ol&gt; List</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="markdown">Markdown List</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="csv-row">CSV Row</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="quoted">Quoted ("a", "b")</button>';
  html += '<button type="button" class="action-btn secondary convert-btn" data-format="single-quoted">Single Quoted (\'a\', \'b\')</button>';
  html += '</div>';
  html += '</div>';
  
  html += '<div class="utility-section">';
  html += '<label class="form-label">Options</label>';
  html += '<div class="utility-checkboxes">';
  html += '<label class="checkbox-label"><input type="checkbox" id="list-trim"> Trim whitespace</label>';
  html += '<label class="checkbox-label"><input type="checkbox" id="list-unique"> Remove duplicates</label>';
  html += '<label class="checkbox-label"><input type="checkbox" id="list-sort"> Sort alphabetically</label>';
  html += '<label class="checkbox-label"><input type="checkbox" id="list-reverse"> Reverse order</label>';
  html += '<label class="checkbox-label"><input type="checkbox" id="list-empty"> Remove empty lines</label>';
  html += '</div>';
  html += '</div>';
  
  html += '<div class="utility-section">';
  html += '<div class="output-header">';
  html += '<label class="form-label">Output</label>';
  html += '<span class="output-stats" id="list-stats"></span>';
  html += '</div>';
  html += '<textarea class="form-input" id="list-output" rows="8" readonly placeholder="Converted output will appear here..."></textarea>';
  html += '<div class="output-actions">';
  html += '<button type="button" class="action-btn primary" id="copy-output-btn">📋 Copy Output</button>';
  html += '<button type="button" class="action-btn secondary" id="clear-list-btn">🗑️ Clear</button>';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  
  return html;
}

function bindListConverter() {
  var input = document.getElementById("list-input");
  var output = document.getElementById("list-output");
  var copyBtn = document.getElementById("copy-output-btn");
  var clearBtn = document.getElementById("clear-list-btn");
  var stats = document.getElementById("list-stats");
  var convertBtns = document.querySelectorAll(".convert-btn");
  
  var trimCheck = document.getElementById("list-trim");
  var uniqueCheck = document.getElementById("list-unique");
  var sortCheck = document.getElementById("list-sort");
  var reverseCheck = document.getElementById("list-reverse");
  var emptyCheck = document.getElementById("list-empty");
  
  function getLines() {
    var lines = input.value.split("\n");
    
    if (trimCheck.checked) {
      lines = lines.map(function(l) { return l.trim(); });
    }
    
    if (emptyCheck.checked) {
      lines = lines.filter(function(l) { return l !== ""; });
    }
    
    if (uniqueCheck.checked) {
      var seen = {};
      lines = lines.filter(function(l) {
        if (seen[l]) return false;
        seen[l] = true;
        return true;
      });
    }
    
    if (sortCheck.checked) {
      lines.sort(function(a, b) { return a.localeCompare(b); });
    }
    
    if (reverseCheck.checked) {
      lines.reverse();
    }
    
    return lines;
  }
  
  function updateStats(lines) {
    stats.textContent = lines.length + " items";
  }
  
  for (var i = 0; i < convertBtns.length; i++) {
    (function(btn) {
      btn.addEventListener("click", function() {
        var lines = getLines();
        var format = btn.getAttribute("data-format");
        var result = "";
        
        switch(format) {
          case "comma-space":
            result = lines.join(", ");
            break;
          case "comma":
            result = lines.join(",");
            break;
          case "semicolon":
            result = lines.join("; ");
            break;
          case "pipe":
            result = lines.join(" | ");
            break;
          case "newline":
            result = lines.join("\n");
            break;
          case "bullet":
            result = lines.map(function(l) { return "• " + l; }).join("\n");
            break;
          case "dash":
            result = lines.map(function(l) { return "- " + l; }).join("\n");
            break;
          case "numbered":
            result = lines.map(function(l, idx) { return (idx + 1) + ". " + l; }).join("\n");
            break;
          case "checkbox":
            result = lines.map(function(l) { return "☐ " + l; }).join("\n");
            break;
          case "json":
            result = JSON.stringify(lines, null, 2);
            break;
          case "sql":
            result = "('" + lines.join("', '") + "')";
            break;
          case "sql-numeric":
            result = "(" + lines.join(", ") + ")";
            break;
          case "html-ul":
            result = "<ul>\n" + lines.map(function(l) { return "  <li>" + l + "</li>"; }).join("\n") + "\n</ul>";
            break;
          case "html-ol":
            result = "<ol>\n" + lines.map(function(l) { return "  <li>" + l + "</li>"; }).join("\n") + "\n</ol>";
            break;
          case "markdown":
            result = lines.map(function(l) { return "- " + l; }).join("\n");
            break;
          case "csv-row":
            result = lines.map(function(l) { 
              return l.indexOf(",") !== -1 ? '"' + l + '"' : l; 
            }).join(",");
            break;
          case "quoted":
            result = lines.map(function(l) { return '"' + l + '"'; }).join(", ");
            break;
          case "single-quoted":
            result = lines.map(function(l) { return "'" + l + "'"; }).join(", ");
            break;
        }
        
        output.value = result;
        updateStats(lines);
        
        // Highlight active button
        for (var j = 0; j < convertBtns.length; j++) {
          convertBtns[j].classList.remove("active");
        }
        btn.classList.add("active");
      });
    })(convertBtns[i]);
  }
  
  copyBtn.addEventListener("click", function() {
    if (output.value) {
      navigator.clipboard.writeText(output.value).then(function() {
        copyBtn.textContent = "✅ Copied!";
        setTimeout(function() { copyBtn.textContent = "📋 Copy Output"; }, 2000);
      });
    }
  });
  
  clearBtn.addEventListener("click", function() {
    input.value = "";
    output.value = "";
    stats.textContent = "";
    for (var j = 0; j < convertBtns.length; j++) {
      convertBtns[j].classList.remove("active");
    }
  });
}

function renderFormatter() {
  var html = '<div class="utility-content">';
  
  // Format Type Selector
  html += '<div class="utility-section">';
  html += '<label class="form-label">Format Type</label>';
  html += '<div class="format-type-selector">';
  html += '<button type="button" class="format-type-btn active" data-type="text">📝 Text</button>';
  html += '<button type="button" class="format-type-btn" data-type="json">{ } JSON</button>';
  html += '<button type="button" class="format-type-btn" data-type="xml">&lt;/&gt; XML/HTML</button>';
  html += '<button type="button" class="format-type-btn" data-type="css">🎨 CSS</button>';
  html += '<button type="button" class="format-type-btn" data-type="sql">🗃️ SQL</button>';
  html += '</div>';
  html += '</div>';
  
  html += '<div class="utility-section">';
  html += '<label class="form-label">Input</label>';
  html += '<textarea class="form-input" id="format-input" rows="8" placeholder="Enter or paste content here..."></textarea>';
  html += '</div>';
  
  // Text transformations (shown for text type)
  html += '<div class="utility-section" id="text-transforms">';
  html += '<label class="form-label">Text Transformations</label>';
  html += '<div class="utility-options">';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="uppercase">UPPERCASE</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="lowercase">lowercase</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="titlecase">Title Case</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="sentencecase">Sentence case</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="capitalize">Capitalize Words</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="reverse">esreveR</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="reversewords">Reverse Words</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="slug">slug-case</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="camel">camelCase</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="pascal">PascalCase</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="snake">snake_case</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="kebab">kebab-case</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="constant">CONSTANT_CASE</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="trim">Trim Spaces</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="removeextra">Remove Extra Spaces</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="removedupes">Remove Duplicate Lines</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="sortlines">Sort Lines</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="removenumbers">Remove Numbers</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="extractnumbers">Extract Numbers</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="extractemails">Extract Emails</button>';
  html += '<button type="button" class="action-btn secondary format-btn" data-action="extracturls">Extract URLs</button>';
  html += '</div>';
  html += '</div>';
  
  // Code actions (shown for json, xml, css, sql)
  html += '<div class="utility-section" id="code-transforms" style="display:none;">';
  html += '<label class="form-label">Actions</label>';
  html += '<div class="utility-options">';
  html += '<button type="button" class="action-btn primary code-btn" data-action="format">✨ Format / Beautify</button>';
  html += '<button type="button" class="action-btn secondary code-btn" data-action="minify">📦 Minify</button>';
  html += '<button type="button" class="action-btn secondary code-btn" data-action="validate">✅ Validate</button>';
  html += '</div>';
  html += '<div class="validation-result" id="validation-result"></div>';
  html += '</div>';
  
  html += '<div class="utility-section">';
  html += '<div class="output-header">';
  html += '<label class="form-label">Output</label>';
  html += '<span class="output-stats" id="format-stats"></span>';
  html += '</div>';
  html += '<textarea class="form-input" id="format-output" rows="8" readonly placeholder="Formatted output..."></textarea>';
  html += '<div class="output-actions">';
  html += '<button type="button" class="action-btn primary" id="copy-format-btn">📋 Copy</button>';
  html += '<button type="button" class="action-btn secondary" id="swap-format-btn">🔄 Swap Input ↔ Output</button>';
  html += '<button type="button" class="action-btn secondary" id="clear-format-btn">🗑️ Clear</button>';
  html += '</div>';
  html += '</div>';
  html += '</div>';
  
  return html;
}

function bindFormatter() {
  var input = document.getElementById("format-input");
  var output = document.getElementById("format-output");
  var copyBtn = document.getElementById("copy-format-btn");
  var swapBtn = document.getElementById("swap-format-btn");
  var clearBtn = document.getElementById("clear-format-btn");
  var stats = document.getElementById("format-stats");
  var validationResult = document.getElementById("validation-result");
  var textTransforms = document.getElementById("text-transforms");
  var codeTransforms = document.getElementById("code-transforms");
  var formatBtns = document.querySelectorAll(".format-btn");
  var codeBtns = document.querySelectorAll(".code-btn");
  var typeBtns = document.querySelectorAll(".format-type-btn");
  
  var currentType = "text";
  
  function updateStats() {
    var text = input.value;
    var chars = text.length;
    var words = text.trim() ? text.trim().split(/\s+/).length : 0;
    var lines = text ? text.split("\n").length : 0;
    stats.textContent = chars + " chars | " + words + " words | " + lines + " lines";
  }
  
  function showTypeUI(type) {
    currentType = type;
    if (type === "text") {
      textTransforms.style.display = "";
      codeTransforms.style.display = "none";
    } else {
      textTransforms.style.display = "none";
      codeTransforms.style.display = "";
    }
    validationResult.innerHTML = "";
  }
  
  // Type selector
  for (var t = 0; t < typeBtns.length; t++) {
    (function(btn) {
      btn.addEventListener("click", function() {
        for (var x = 0; x < typeBtns.length; x++) {
          typeBtns[x].classList.remove("active");
        }
        btn.classList.add("active");
        showTypeUI(btn.getAttribute("data-type"));
      });
    })(typeBtns[t]);
  }
  
  input.addEventListener("input", updateStats);
  
  // Text transformations
  for (var i = 0; i < formatBtns.length; i++) {
    (function(btn) {
      btn.addEventListener("click", function() {
        var text = input.value;
        var action = btn.getAttribute("data-action");
        var result = "";
        
        switch(action) {
          case "uppercase":
            result = text.toUpperCase();
            break;
          case "lowercase":
            result = text.toLowerCase();
            break;
          case "titlecase":
            result = text.toLowerCase().replace(/\b\w/g, function(c) { return c.toUpperCase(); });
            break;
          case "sentencecase":
            result = text.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, function(c) { return c.toUpperCase(); });
            break;
          case "capitalize":
            result = text.replace(/\b\w/g, function(c) { return c.toUpperCase(); });
            break;
          case "reverse":
            result = text.split("").reverse().join("");
            break;
          case "reversewords":
            result = text.split(" ").reverse().join(" ");
            break;
          case "slug":
            result = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            break;
          case "camel":
            result = text.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, function(m, c) { return c.toUpperCase(); });
            break;
          case "pascal":
            result = text.toLowerCase().replace(/(^|[^a-zA-Z0-9]+)(.)/g, function(m, s, c) { return c.toUpperCase(); });
            break;
          case "snake":
            result = text.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
            break;
          case "kebab":
            result = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            break;
          case "constant":
            result = text.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "");
            break;
          case "trim":
            result = text.split("\n").map(function(l) { return l.trim(); }).join("\n");
            break;
          case "removeextra":
            result = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");
            break;
          case "removedupes":
            var seen = {};
            result = text.split("\n").filter(function(l) {
              var trimmed = l.trim();
              if (seen[trimmed]) return false;
              seen[trimmed] = true;
              return true;
            }).join("\n");
            break;
          case "sortlines":
            result = text.split("\n").sort(function(a, b) { return a.localeCompare(b); }).join("\n");
            break;
          case "removenumbers":
            result = text.replace(/[0-9]/g, "");
            break;
          case "extractnumbers":
            var nums = text.match(/\d+(\.\d+)?/g) || [];
            result = nums.join("\n");
            break;
          case "extractemails":
            var emails = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
            result = emails.join("\n");
            break;
          case "extracturls":
            var urls = text.match(/https?:\/\/[^\s<>"{}|\\^`\[\]]+/g) || [];
            result = urls.join("\n");
            break;
        }
        
        output.value = result;
      });
    })(formatBtns[i]);
  }
  
  // Code operations (format, minify, validate)
  for (var j = 0; j < codeBtns.length; j++) {
    (function(btn) {
      btn.addEventListener("click", function() {
        var text = input.value;
        var action = btn.getAttribute("data-action");
        var result = "";
        var isValid = true;
        var errorMsg = "";
        
        validationResult.innerHTML = "";
        
        try {
          switch(currentType) {
            case "json":
              if (action === "validate") {
                JSON.parse(text);
                validationResult.innerHTML = '<div class="validation-success">✅ Valid JSON</div>';
                return;
              } else if (action === "format") {
                result = JSON.stringify(JSON.parse(text), null, 2);
              } else if (action === "minify") {
                result = JSON.stringify(JSON.parse(text));
              }
              break;
              
            case "xml":
              if (action === "validate") {
                var parser = new DOMParser();
                var doc = parser.parseFromString(text, "application/xml");
                var parseError = doc.querySelector("parsererror");
                if (parseError) {
                  throw new Error(parseError.textContent);
                }
                validationResult.innerHTML = '<div class="validation-success">✅ Valid XML/HTML</div>';
                return;
              } else if (action === "format") {
                result = formatXml(text);
              } else if (action === "minify") {
                result = text.replace(/>\s+</g, "><").replace(/\s+/g, " ").trim();
              }
              break;
              
            case "css":
              if (action === "validate") {
                // Basic CSS validation
                var braces = 0;
                for (var c = 0; c < text.length; c++) {
                  if (text[c] === "{") braces++;
                  if (text[c] === "}") braces--;
                  if (braces < 0) throw new Error("Unexpected } at position " + c);
                }
                if (braces !== 0) throw new Error("Unmatched braces");
                validationResult.innerHTML = '<div class="validation-success">✅ Valid CSS (basic check)</div>';
                return;
              } else if (action === "format") {
                result = formatCss(text);
              } else if (action === "minify") {
                result = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{}:;,])\s*/g, "$1").replace(/;}/g, "}").trim();
              }
              break;
              
            case "sql":
              if (action === "validate") {
                // Basic SQL validation
                var keywords = ["SELECT", "INSERT", "UPDATE", "DELETE", "CREATE", "DROP", "ALTER", "FROM", "WHERE"];
                var hasKeyword = keywords.some(function(kw) {
                  return text.toUpperCase().indexOf(kw) !== -1;
                });
                if (!hasKeyword) throw new Error("No SQL keywords found");
                validationResult.innerHTML = '<div class="validation-success">✅ Looks like valid SQL (basic check)</div>';
                return;
              } else if (action === "format") {
                result = formatSql(text);
              } else if (action === "minify") {
                result = text.replace(/\s+/g, " ").replace(/\s*([,()])\s*/g, "$1").trim();
              }
              break;
          }
        } catch (e) {
          isValid = false;
          errorMsg = e.message;
          validationResult.innerHTML = '<div class="validation-error">❌ Invalid: ' + escapeHtml(errorMsg) + '</div>';
          if (action === "validate") return;
        }
        
        output.value = result;
      });
    })(codeBtns[j]);
  }
  
  // XML Formatter
  function formatXml(xml) {
    var formatted = "";
    var indent = "";
    var tab = "  ";
    xml.split(/>\s*</).forEach(function(node) {
      if (node.match(/^\/\w/)) {
        indent = indent.substring(tab.length);
      }
      formatted += indent + "<" + node + ">\n";
      if (node.match(/^<?\w[^>]*[^\/]$/)) {
        indent += tab;
      }
    });
    return formatted.substring(1, formatted.length - 2);
  }
  
  // CSS Formatter
  function formatCss(css) {
    var result = css
      .replace(/\s+/g, " ")
      .replace(/\s*{\s*/g, " {\n  ")
      .replace(/\s*}\s*/g, "\n}\n\n")
      .replace(/\s*;\s*/g, ";\n  ")
      .replace(/\n  }/g, "\n}")
      .replace(/\n\n+/g, "\n\n")
      .trim();
    return result;
  }
  
  // SQL Formatter
  function formatSql(sql) {
    var keywords = ["SELECT", "FROM", "WHERE", "AND", "OR", "ORDER BY", "GROUP BY", "HAVING", "LIMIT", "OFFSET", "JOIN", "LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "OUTER JOIN", "ON", "INSERT INTO", "VALUES", "UPDATE", "SET", "DELETE FROM", "CREATE TABLE", "ALTER TABLE", "DROP TABLE", "CREATE INDEX", "UNION", "UNION ALL", "AS", "DISTINCT", "BETWEEN", "IN", "NOT IN", "IS NULL", "IS NOT NULL", "LIKE", "NOT LIKE", "EXISTS", "NOT EXISTS", "CASE", "WHEN", "THEN", "ELSE", "END"];
    
    var result = sql.replace(/\s+/g, " ").trim();
    
    keywords.forEach(function(kw) {
      var regex = new RegExp("\\b" + kw + "\\b", "gi");
      result = result.replace(regex, "\n" + kw.toUpperCase());
    });
    
    result = result.replace(/^\n/, "").replace(/,\s*/g, ",\n  ");
    
    return result;
  }
  
  copyBtn.addEventListener("click", function() {
    if (output.value) {
      navigator.clipboard.writeText(output.value).then(function() {
        copyBtn.textContent = "✅ Copied!";
        setTimeout(function() { copyBtn.textContent = "📋 Copy"; }, 2000);
      });
    }
  });
  
  swapBtn.addEventListener("click", function() {
    var temp = input.value;
    input.value = output.value;
    output.value = temp;
    updateStats();
  });
  
  clearBtn.addEventListener("click", function() {
    input.value = "";
    output.value = "";
    stats.textContent = "";
    validationResult.innerHTML = "";
  });
}

function renderComparator() {
  var html = '<div class="utility-content">';
  
  // Comparison Mode
  html += '<div class="utility-section">';
  html += '<label class="form-label">Comparison Mode</label>';
  html += '<div class="format-type-selector">';
  html += '<button type="button" class="compare-mode-btn active" data-mode="line">📄 Line by Line</button>';
  html += '<button type="button" class="compare-mode-btn" data-mode="word">📝 Word by Word</button>';
  html += '<button type="button" class="compare-mode-btn" data-mode="char">🔤 Character by Character</button>';
  html += '<button type="button" class="compare-mode-btn" data-mode="json">{ } JSON Compare</button>';
  html += '<button type="button" class="compare-mode-btn" data-mode="diff">🔀 Diff View</button>';
  html += '</div>';
  html += '</div>';
  
  // Options
  html += '<div class="utility-section">';
  html += '<div class="utility-checkboxes">';
  html += '<label class="checkbox-label"><input type="checkbox" id="compare-case"> Case sensitive</label>';
  html += '<label class="checkbox-label"><input type="checkbox" id="compare-trim"> Trim whitespace</label>';
  html += '<label class="checkbox-label"><input type="checkbox" id="compare-empty"> Ignore empty lines</label>';
  html += '</div>';
  html += '</div>';
  
  html += '<div class="comparator-grid">';
  
  html += '<div class="utility-section">';
  html += '<div class="compare-header">';
  html += '<label class="form-label">Text A (Original)</label>';
  html += '<button type="button" class="small-btn" id="paste-a-btn">📋 Paste</button>';
  html += '</div>';
  html += '<textarea class="form-input" id="compare-a" rows="12" placeholder="Enter or paste first text..."></textarea>';
  html += '</div>';
  
  html += '<div class="utility-section">';
  html += '<div class="compare-header">';
  html += '<label class="form-label">Text B (Modified)</label>';
  html += '<button type="button" class="small-btn" id="paste-b-btn">📋 Paste</button>';
  html += '</div>';
  html += '<textarea class="form-input" id="compare-b" rows="12" placeholder="Enter or paste second text..."></textarea>';
  html += '</div>';
  
  html += '</div>';
  
  html += '<div class="utility-section compare-actions">';
  html += '<button type="button" class="action-btn primary" id="compare-btn">🔍 Compare</button>';
  html += '<button type="button" class="action-btn secondary" id="swap-compare-btn">🔄 Swap A ↔ B</button>';
  html += '<button type="button" class="action-btn secondary" id="clear-compare-btn">🗑️ Clear All</button>';
  html += '</div>';
  
  html += '<div class="utility-section">';
  html += '<label class="form-label">Comparison Result</label>';
  html += '<div id="compare-result" class="compare-result"></div>';
  html += '</div>';
  html += '</div>';
  
  return html;
}

function bindComparator() {
  var textA = document.getElementById("compare-a");
  var textB = document.getElementById("compare-b");
  var compareBtn = document.getElementById("compare-btn");
  var swapBtn = document.getElementById("swap-compare-btn");
  var clearBtn = document.getElementById("clear-compare-btn");
  var pasteABtn = document.getElementById("paste-a-btn");
  var pasteBBtn = document.getElementById("paste-b-btn");
  var result = document.getElementById("compare-result");
  var modeBtns = document.querySelectorAll(".compare-mode-btn");
  
  var caseCheck = document.getElementById("compare-case");
  var trimCheck = document.getElementById("compare-trim");
  var emptyCheck = document.getElementById("compare-empty");
  
  var currentMode = "line";
  
  // Mode selector
  for (var m = 0; m < modeBtns.length; m++) {
    (function(btn) {
      btn.addEventListener("click", function() {
        for (var x = 0; x < modeBtns.length; x++) {
          modeBtns[x].classList.remove("active");
        }
        btn.classList.add("active");
        currentMode = btn.getAttribute("data-mode");
      });
    })(modeBtns[m]);
  }
  
  // Paste buttons
  pasteABtn.addEventListener("click", function() {
    navigator.clipboard.readText().then(function(text) {
      textA.value = text;
    });
  });
  
  pasteBBtn.addEventListener("click", function() {
    navigator.clipboard.readText().then(function(text) {
      textB.value = text;
    });
  });
  
  function normalize(text) {
    var result = text;
    if (trimCheck.checked) {
      result = result.split("\n").map(function(l) { return l.trim(); }).join("\n");
    }
    if (!caseCheck.checked) {
      result = result.toLowerCase();
    }
    return result;
  }
  
  function getLines(text) {
    var lines = text.split("\n");
    if (emptyCheck.checked) {
      lines = lines.filter(function(l) { return l.trim() !== ""; });
    }
    return lines;
  }
  
  compareBtn.addEventListener("click", function() {
    var a = normalize(textA.value);
    var b = normalize(textB.value);
    
    var html = "";
    
    switch(currentMode) {
      case "line":
        html = compareLines(a, b);
        break;
      case "word":
        html = compareWords(a, b);
        break;
      case "char":
        html = compareChars(a, b);
        break;
      case "json":
        html = compareJson(textA.value, textB.value);
        break;
      case "diff":
        html = compareDiff(a, b);
        break;
    }
    
    result.innerHTML = html;
  });
  
  function compareLines(a, b) {
    var linesA = getLines(a);
    var linesB = getLines(b);
    var maxLines = Math.max(linesA.length, linesB.length);
    
    var html = '<table class="compare-table">';
    html += '<tr><th>#</th><th>Text A</th><th>Text B</th><th>Status</th></tr>';
    
    var matchCount = 0;
    var diffCount = 0;
    var addedCount = 0;
    var removedCount = 0;
    
    for (var i = 0; i < maxLines; i++) {
      var lineA = linesA[i] !== undefined ? linesA[i] : "";
      var lineB = linesB[i] !== undefined ? linesB[i] : "";
      var match = lineA === lineB;
      var status = "";
      var rowClass = "";
      
      if (match) {
        matchCount++;
        status = "✅ Match";
        rowClass = "match";
      } else if (lineA === "" && lineB !== "") {
        addedCount++;
        status = "➕ Added";
        rowClass = "added";
      } else if (lineA !== "" && lineB === "") {
        removedCount++;
        status = "➖ Removed";
        rowClass = "removed";
      } else {
        diffCount++;
        status = "❌ Different";
        rowClass = "diff";
      }
      
      html += '<tr class="' + rowClass + '">';
      html += '<td>' + (i + 1) + '</td>';
      html += '<td>' + escapeHtml(lineA) + '</td>';
      html += '<td>' + escapeHtml(lineB) + '</td>';
      html += '<td>' + status + '</td>';
      html += '</tr>';
    }
    
    html += '</table>';
    
    html += '<div class="compare-summary">';
    html += '<strong>Summary:</strong> ';
    html += '<span class="stat match">' + matchCount + ' matching</span> | ';
    html += '<span class="stat diff">' + diffCount + ' different</span> | ';
    html += '<span class="stat added">' + addedCount + ' added</span> | ';
    html += '<span class="stat removed">' + removedCount + ' removed</span>';
    html += ' (' + Math.round(matchCount/maxLines*100) + '% match)';
    html += '</div>';
    
    return html;
  }
  
  function compareWords(a, b) {
    var wordsA = a.split(/\s+/).filter(function(w) { return w !== ""; });
    var wordsB = b.split(/\s+/).filter(function(w) { return w !== ""; });
    
    var inA = [];
    var inB = [];
    var inBoth = [];
    
    wordsA.forEach(function(w) {
      if (wordsB.indexOf(w) !== -1) {
        if (inBoth.indexOf(w) === -1) inBoth.push(w);
      } else {
        if (inA.indexOf(w) === -1) inA.push(w);
      }
    });
    
    wordsB.forEach(function(w) {
      if (wordsA.indexOf(w) === -1) {
        if (inB.indexOf(w) === -1) inB.push(w);
      }
    });
    
    var html = '<div class="word-compare">';
    
    html += '<div class="word-section">';
    html += '<h4>🔴 Only in Text A (' + inA.length + ')</h4>';
    html += '<div class="word-list removed">' + (inA.length ? inA.map(function(w) { return '<span class="word-tag">' + escapeHtml(w) + '</span>'; }).join("") : '<em>None</em>') + '</div>';
    html += '</div>';
    
    html += '<div class="word-section">';
    html += '<h4>🟢 Only in Text B (' + inB.length + ')</h4>';
    html += '<div class="word-list added">' + (inB.length ? inB.map(function(w) { return '<span class="word-tag">' + escapeHtml(w) + '</span>'; }).join("") : '<em>None</em>') + '</div>';
    html += '</div>';
    
    html += '<div class="word-section">';
    html += '<h4>🔵 In Both (' + inBoth.length + ')</h4>';
    html += '<div class="word-list both">' + (inBoth.length ? inBoth.map(function(w) { return '<span class="word-tag">' + escapeHtml(w) + '</span>'; }).join("") : '<em>None</em>') + '</div>';
    html += '</div>';
    
    html += '</div>';
    
    html += '<div class="compare-summary">';
    html += '<strong>Total unique words:</strong> A: ' + (new Set(wordsA)).size + ' | B: ' + (new Set(wordsB)).size + ' | Common: ' + inBoth.length;
    html += '</div>';
    
    return html;
  }
  
  function compareChars(a, b) {
    var maxLen = Math.max(a.length, b.length);
    
    var html = '<div class="char-compare">';
    html += '<div class="char-grid">';
    
    var matchCount = 0;
    var diffCount = 0;
    
    for (var i = 0; i < maxLen; i++) {
      var charA = a[i] || "";
      var charB = b[i] || "";
      var match = charA === charB;
      
      if (match) matchCount++;
      else diffCount++;
      
      var displayA = charA === " " ? "␣" : (charA === "\n" ? "↵" : charA);
      var displayB = charB === " " ? "␣" : (charB === "\n" ? "↵" : charB);
      
      html += '<div class="char-pair ' + (match ? "match" : "diff") + '">';
      html += '<span class="char-a">' + escapeHtml(displayA) + '</span>';
      html += '<span class="char-b">' + escapeHtml(displayB) + '</span>';
      html += '</div>';
    }
    
    html += '</div>';
    html += '</div>';
    
    html += '<div class="compare-summary">';
    html += '<strong>Characters:</strong> ' + matchCount + ' matching | ' + diffCount + ' different (' + Math.round(matchCount/maxLen*100) + '% match)';
    html += '</div>';
    
    return html;
  }
  
  function compareJson(a, b) {
    try {
      var objA = JSON.parse(a);
      var objB = JSON.parse(b);
      
      var diffs = findJsonDiffs(objA, objB, "");
      
      var html = '<div class="json-compare">';
      
      if (diffs.length === 0) {
        html += '<div class="validation-success">✅ JSON objects are identical!</div>';
      } else {
        html += '<table class="compare-table">';
        html += '<tr><th>Path</th><th>Value in A</th><th>Value in B</th><th>Type</th></tr>';
        
        diffs.forEach(function(diff) {
          html += '<tr class="' + diff.type + '">';
          html += '<td><code>' + escapeHtml(diff.path) + '</code></td>';
          html += '<td>' + escapeHtml(String(diff.valueA)) + '</td>';
          html += '<td>' + escapeHtml(String(diff.valueB)) + '</td>';
          html += '<td>' + diff.typeLabel + '</td>';
          html += '</tr>';
        });
        
        html += '</table>';
      }
      
      html += '</div>';
      
      html += '<div class="compare-summary">';
      html += '<strong>Found ' + diffs.length + ' difference(s)</strong>';
      html += '</div>';
      
      return html;
      
    } catch (e) {
      return '<div class="validation-error">❌ Invalid JSON: ' + escapeHtml(e.message) + '</div>';
    }
  }
  
  function findJsonDiffs(a, b, path) {
    var diffs = [];
    
    if (typeof a !== typeof b) {
      diffs.push({ path: path || "(root)", valueA: typeof a, valueB: typeof b, type: "diff", typeLabel: "Type mismatch" });
      return diffs;
    }
    
    if (a === null || b === null) {
      if (a !== b) {
        diffs.push({ path: path || "(root)", valueA: a, valueB: b, type: "diff", typeLabel: "Value changed" });
      }
      return diffs;
    }
    
    if (typeof a !== "object") {
      if (a !== b) {
        diffs.push({ path: path || "(root)", valueA: a, valueB: b, type: "diff", typeLabel: "Value changed" });
      }
      return diffs;
    }
    
    if (Array.isArray(a) && Array.isArray(b)) {
      var maxLen = Math.max(a.length, b.length);
      for (var i = 0; i < maxLen; i++) {
        var subPath = path + "[" + i + "]";
        if (i >= a.length) {
          diffs.push({ path: subPath, valueA: "(missing)", valueB: JSON.stringify(b[i]), type: "added", typeLabel: "Added" });
        } else if (i >= b.length) {
          diffs.push({ path: subPath, valueA: JSON.stringify(a[i]), valueB: "(missing)", type: "removed", typeLabel: "Removed" });
        } else {
          diffs = diffs.concat(findJsonDiffs(a[i], b[i], subPath));
        }
      }
      return diffs;
    }
    
    var allKeys = Object.keys(a).concat(Object.keys(b)).filter(function(k, i, arr) {
      return arr.indexOf(k) === i;
    });
    
    allKeys.forEach(function(key) {
      var subPath = path ? path + "." + key : key;
      if (!(key in a)) {
        diffs.push({ path: subPath, valueA: "(missing)", valueB: JSON.stringify(b[key]), type: "added", typeLabel: "Added" });
      } else if (!(key in b)) {
        diffs.push({ path: subPath, valueA: JSON.stringify(a[key]), valueB: "(missing)", type: "removed", typeLabel: "Removed" });
      } else {
        diffs = diffs.concat(findJsonDiffs(a[key], b[key], subPath));
      }
    });
    
    return diffs;
  }
  
  function compareDiff(a, b) {
    var linesA = getLines(a);
    var linesB = getLines(b);
    
    var html = '<div class="diff- view">';
    html += '<pre class="diff-content">';
    
    // Simple diff algorithm
    var i = 0, j = 0;
    
    while (i < linesA.length || j < linesB.length) {
      if (i >= linesA.length) {
        // Remaining lines in B are additions
        html += '<span class="diff-line added">+ ' + escapeHtml(linesB[j]) + '</span>\n';
        j++;
      } else if (j >= linesB.length) {
        // Remaining lines in A are removals
        html += '<span class="diff-line removed">- ' + escapeHtml(linesA[i]) + '</span>\n';
        i++;
      } else if (linesA[i] === linesB[j]) {
        // Lines match
        html += '<span class="diff-line unchanged">  ' + escapeHtml(linesA[i]) + '</span>\n';
        i++;
        j++;
      } else {
        // Lines differ - check if line was modified, added, or removed
        var foundInB = linesB.indexOf(linesA[i], j);
        var foundInA = linesA.indexOf(linesB[j], i);
        
        if (foundInB !== -1 && (foundInA === -1 || foundInB - j <= foundInA - i)) {
          // Lines were added in B
          while (j < foundInB) {
            html += '<span class="diff-line added">+ ' + escapeHtml(linesB[j]) + '</span>\n';
            j++;
          }
        } else if (foundInA !== -1) {
          // Lines were removed from A
          while (i < foundInA) {
            html += '<span class="diff-line removed">- ' + escapeHtml(linesA[i]) + '</span>\n';
            i++;
          }
        } else {
          // Line was modified
          html += '<span class="diff-line removed">- ' + escapeHtml(linesA[i]) + '</span>\n';
          html += '<span class="diff-line added">+ ' + escapeHtml(linesB[j]) + '</span>\n';
          i++;
          j++;
        }
      }
    }
    
    html += '</pre>';
    html += '</div>';
    
    return html;
  }
  
  swapBtn.addEventListener("click", function() {
    var temp = textA.value;
    textA.value = textB.value;
    textB.value = temp;
  });
  
  clearBtn.addEventListener("click", function() {
    textA.value = "";
    textB.value = "";
    result.innerHTML = "";
  });
}

function renderSqlCheatsheet() {
  var sections = [
    {
      title: "Basic Queries",
      items: [
        { cmd: "SELECT * FROM table_name", desc: "Select all columns" },
        { cmd: "SELECT col1, col2 FROM table_name", desc: "Select specific columns" },
        { cmd: "SELECT DISTINCT col FROM table_name", desc: "Select unique values" },
        { cmd: "SELECT * FROM table_name WHERE condition", desc: "Filter rows" },
        { cmd: "SELECT * FROM table_name ORDER BY col ASC|DESC", desc: "Sort results" },
        { cmd: "SELECT * FROM table_name LIMIT n OFFSET m", desc: "Paginate results" },
        { cmd: "SELECT col AS alias FROM table_name", desc: "Column alias" }
      ]
    },
    {
      title: "Filtering (WHERE)",
      items: [
        { cmd: "WHERE col = 'value'", desc: "Equals" },
        { cmd: "WHERE col <> 'value'", desc: "Not equals" },
        { cmd: "WHERE col > 10", desc: "Greater than" },
        { cmd: "WHERE col >= 10", desc: "Greater than or equal" },
        { cmd: "WHERE col BETWEEN 1 AND 10", desc: "Range (inclusive)" },
        { cmd: "WHERE col IN ('a', 'b', 'c')", desc: "In list" },
        { cmd: "WHERE col NOT IN ('a', 'b')", desc: "Not in list" },
        { cmd: "WHERE col LIKE 'pattern%'", desc: "Starts with" },
        { cmd: "WHERE col LIKE '%pattern'", desc: "Ends with" },
        { cmd: "WHERE col LIKE '%pattern%'", desc: "Contains" },
        { cmd: "WHERE col IS NULL", desc: "Is null" },
        { cmd: "WHERE col IS NOT NULL", desc: "Is not null" },
        { cmd: "WHERE cond1 AND cond2", desc: "Both conditions" },
        { cmd: "WHERE cond1 OR cond2", desc: "Either condition" }
      ]
    },
    {
      title: "Joins",
      items: [
        { cmd: "SELECT * FROM t1 INNER JOIN t2 ON t1.id = t2.id", desc: "Matching rows only" },
        { cmd: "SELECT * FROM t1 LEFT JOIN t2 ON t1.id = t2.id", desc: "All from left + matches" },
        { cmd: "SELECT * FROM t1 RIGHT JOIN t2 ON t1.id = t2.id", desc: "All from right + matches" },
        { cmd: "SELECT * FROM t1 FULL OUTER JOIN t2 ON t1.id = t2.id", desc: "All rows from both" },
        { cmd: "SELECT * FROM t1 CROSS JOIN t2", desc: "Cartesian product" },
        { cmd: "SELECT * FROM t1 t INNER JOIN t1 t2 ON t.id = t2.parent_id", desc: "Self join" }
      ]
    },
    {
      title: "Aggregations",
      items: [
        { cmd: "SELECT COUNT(*) FROM table_name", desc: "Count all rows" },
        { cmd: "SELECT COUNT(DISTINCT col) FROM table_name", desc: "Count unique values" },
        { cmd: "SELECT SUM(col) FROM table_name", desc: "Sum values" },
        { cmd: "SELECT AVG(col) FROM table_name", desc: "Average" },
        { cmd: "SELECT MIN(col), MAX(col) FROM table_name", desc: "Min and Max" },
        { cmd: "SELECT col, COUNT(*) FROM t GROUP BY col", desc: "Group and count" },
        { cmd: "SELECT col, COUNT(*) FROM t GROUP BY col HAVING COUNT(*) > 1", desc: "Filter groups" }
      ]
    },
    {
      title: "Subqueries",
      items: [
        { cmd: "SELECT * FROM t WHERE col IN (SELECT col FROM t2)", desc: "Subquery in WHERE" },
        { cmd: "SELECT *, (SELECT COUNT(*) FROM t2) as cnt FROM t", desc: "Subquery in SELECT" },
        { cmd: "SELECT * FROM (SELECT * FROM t) AS sub", desc: "Subquery in FROM" },
        { cmd: "SELECT * FROM t WHERE EXISTS (SELECT 1 FROM t2 WHERE t2.id = t.id)", desc: "EXISTS check" }
      ]
    },
    {
      title: "Modifying Data",
      items: [
        { cmd: "INSERT INTO table_name (col1, col2) VALUES ('val1', 'val2')", desc: "Insert single row" },
        { cmd: "INSERT INTO t1 (col1) SELECT col1 FROM t2", desc: "Insert from select" },
        { cmd: "UPDATE table_name SET col = 'value' WHERE condition", desc: "Update rows" },
        { cmd: "DELETE FROM table_name WHERE condition", desc: "Delete rows" },
        { cmd: "TRUNCATE TABLE table_name", desc: "Delete all rows (fast)" }
      ]
    },
    {
      title: "Table Operations",
      items: [
        { cmd: "CREATE TABLE t (id INT PRIMARY KEY, name VARCHAR(100))", desc: "Create table" },
        { cmd: "ALTER TABLE t ADD col_name VARCHAR(50)", desc: "Add column" },
        { cmd: "ALTER TABLE t DROP COLUMN col_name", desc: "Remove column" },
        { cmd: "ALTER TABLE t RENAME COLUMN old TO new", desc: "Rename column" },
        { cmd: "DROP TABLE table_name", desc: "Delete table" },
        { cmd: "CREATE INDEX idx ON t(col)", desc: "Create index" },
        { cmd: "DROP INDEX idx", desc: "Remove index" }
      ]
    },
    {
      title: "String Functions",
      items: [
        { cmd: "CONCAT(str1, str2)", desc: "Concatenate strings" },
        { cmd: "UPPER(str) / LOWER(str)", desc: "Change case" },
        { cmd: "LENGTH(str) / LEN(str)", desc: "String length" },
        { cmd: "SUBSTRING(str, start, len)", desc: "Extract substring" },
        { cmd: "TRIM(str) / LTRIM / RTRIM", desc: "Remove whitespace" },
        { cmd: "REPLACE(str, 'old', 'new')", desc: "Replace text" },
        { cmd: "COALESCE(col, 'default')", desc: "First non-null value" }
      ]
    },
    {
      title: "Date Functions",
      items: [
        { cmd: "NOW() / CURRENT_TIMESTAMP", desc: "Current datetime" },
        { cmd: "CURDATE() / CURRENT_DATE", desc: "Current date" },
        { cmd: "DATE_ADD(date, INTERVAL 1 DAY)", desc: "Add to date" },
        { cmd: "DATEDIFF(date1, date2)", desc: "Difference in days" },
        { cmd: "YEAR(date) / MONTH(date) / DAY(date)", desc: "Extract parts" },
        { cmd: "DATE_FORMAT(date, '%Y-%m-%d')", desc: "Format date" }
      ]
    }
  ];
  
  var html = '<div class="utility-content cheatsheet">';
  html += '<div class="cheatsheet-search">';
  html += '<input type="text" class="form-input" id="cheatsheet-search" placeholder="🔍 Search SQL commands...">';
  html += '</div>';
  
  html += '<div class="cheatsheet-grid" id="cheatsheet-grid">';
  
  sections.forEach(function(section) {
    html += '<div class="cheatsheet-section">';
    html += '<h3 class="cheatsheet-title">' + section.title + '</h3>';
    html += '<div class="cheatsheet-items">';
    
    section.items.forEach(function(item) {
      html += '<div class="cheatsheet-item" data-search="' + escapeHtml(item.cmd.toLowerCase() + " " + item.desc.toLowerCase()) + '">';
      html += '<code class="cheatsheet-cmd">' + escapeHtml(item.cmd) + '</code>';
      html += '<span class="cheatsheet-desc">' + escapeHtml(item.desc) + '</span>';
      html += '<button type="button" class="cheatsheet-copy" title="Copy">📋</button>';
      html += '</div>';
    });
    
    html += '</div>';
    html += '</div>';
  });
  
  html += '</div>';
  html += '</div>';
  
  return html;
}

function bindSqlCheatsheet() {
  var searchInput = document.getElementById("cheatsheet-search");
  var items = document.querySelectorAll(".cheatsheet-item");
  var sections = document.querySelectorAll(".cheatsheet-section");
  var copyBtns = document.querySelectorAll(".cheatsheet-copy");
  
  searchInput.addEventListener("input", function() {
    var query = searchInput.value.toLowerCase();
    
    for (var i = 0; i < items.length; i++) {
      var searchText = items[i].getAttribute("data-search");
      if (searchText.indexOf(query) !== -1) {
        items[i].style.display = "";
      } else {
        items[i].style.display = "none";
      }
    }
    
    // Hide empty sections
    for (var s = 0; s < sections.length; s++) {
      var visibleItems = sections[s].querySelectorAll(".cheatsheet-item:not([style*='display: none'])");
      sections[s].style.display = visibleItems.length > 0 ? "" : "none";
    }
  });
  
  for (var i = 0; i < copyBtns.length; i++) {
    (function(btn) {
      btn.addEventListener("click", function(e) {
        e.stopPropagation();
        var cmd = btn.parentElement.querySelector(".cheatsheet-cmd").textContent;
        navigator.clipboard.writeText(cmd).then(function() {
          btn.textContent = "✅";
          setTimeout(function() { btn.textContent = "📋"; }, 1500);
        });
      });
    })(copyBtns[i]);
  }
  
  // Make entire item clickable to copy
  for (var j = 0; j < items.length; j++) {
    (function(item) {
      item.addEventListener("click", function() {
        var cmd = item.querySelector(".cheatsheet-cmd").textContent;
        var copyBtn = item.querySelector(".cheatsheet-copy");
        navigator.clipboard.writeText(cmd).then(function() {
          copyBtn.textContent = "✅";
          setTimeout(function() { copyBtn.textContent = "📋"; }, 1500);
        });
      });
    })(items[j]);
  }
}

  // ========== UTILITY PANEL ==========
  function openUtility(utilityId) {
    var config = utilitiesConfig[utilityId];
    if (!config) return;
    
    state.ui.activeUtility = utilityId;
    
    // Update active state on utility buttons
    var utilBtns = dom.utilitiesList.querySelectorAll(".utility-btn");
    for (var i = 0; i < utilBtns.length; i++) {
      utilBtns[i].classList.toggle("active", utilBtns[i].getAttribute("data-utility") === utilityId);
    }
    
    dom.utilityTitle.textContent = config.title;
    dom.utilitySub.textContent = config.sub;
    dom.utilityBody.innerHTML = config.render();
    
    // Hide main content, show utility panel
    dom.contentArea.hidden = true;
    dom.utilityPanel.hidden = false;
    
    // Bind events for the utility
    switch(utilityId) {
      case "list-converter":
        bindListConverter();
        break;
      case "formatter":
        bindFormatter();
        break;
      case "comparator":
        bindComparator();
        break;
      case "sql-cheatsheet":
        bindSqlCheatsheet();
        break;
    }
    
    addFeed("Opened utility", config.title);
    saveState();
  }

  function closeUtility() {
    state.ui.activeUtility = null;
    
    // Remove active state from utility buttons
    var utilBtns = dom.utilitiesList.querySelectorAll(".utility-btn");
    for (var i = 0; i < utilBtns.length; i++) {
      utilBtns[i].classList.remove("active");
    }
    
    dom.utilityPanel.hidden = true;
    dom.contentArea.hidden = false;
    saveState();
  }

// ========== DRAG & DROP HELPERS ==========
// ========== DRAG & DROP HELPERS ==========
var draggedItem = null;
var draggedBox = null;
var isDraggingItem = false;  // ✅ NEW: Flag to prevent box drag when dragging items

// ========== ITEM DRAG HANDLERS ==========
function handleDragStart(e) {
  var item = e.target.closest(".preview-item[draggable='true']");
  if (!item) return;
  
  // ✅ IMPORTANT: Stop propagation to prevent box drag from triggering
  e.stopPropagation();
  
  isDraggingItem = true;  // ✅ Set flag
  
  draggedItem = {
    type: item.getAttribute("data-type"),
    id: item.getAttribute("data-id"),
    element: item,
    sourceBox: item.closest(".box-preview")
  };
  
  item.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", "item:" + draggedItem.id);
  
  console.log("🎯 Started dragging item:", draggedItem.id);
}

function handleDragEnd(e) {
  e.stopPropagation();  // ✅ Stop propagation
  
  if (draggedItem && draggedItem.element) {
    draggedItem.element.classList.remove("dragging");
  }
  
  // Clean up all visual states
  var previewBoxes = document.querySelectorAll(".box-preview");
  for (var i = 0; i < previewBoxes.length; i++) {
    previewBoxes[i].classList.remove("drag-over");
  }
  
  var allItems = document.querySelectorAll(".preview-item");
  for (var j = 0; j < allItems.length; j++) {
    allItems[j].classList.remove("drag-over-item");
  }
  
  draggedItem = null;
  isDraggingItem = false;  // ✅ Reset flag
}

function handleDragOver(e) {
  if (!draggedItem) return;  // ✅ Only handle if dragging an item
  
  e.preventDefault();
  e.stopPropagation();
  e.dataTransfer.dropEffect = "move";
  
  var previewBox = e.target.closest(".box-preview");
  if (previewBox) {
    previewBox.classList.add("drag-over");
  }
  
  // Highlight specific item for reordering
  var targetItem = e.target.closest(".preview-item[draggable='true']");
  if (targetItem && targetItem !== draggedItem.element) {
    targetItem.classList.add("drag-over-item");
  }
  
  return false;
}

function handleDragLeave(e) {
  if (!draggedItem) return;
  
  e.stopPropagation();
  
  var previewBox = e.target.closest(".box-preview");
  if (previewBox && !previewBox.contains(e.relatedTarget)) {
    previewBox.classList.remove("drag-over");
  }
  
  var targetItem = e.target.closest(".preview-item");
  if (targetItem) {
    targetItem.classList.remove("drag-over-item");
  }
}

function handleDrop(e) {
  if (!draggedItem) return;
  
  e.preventDefault();
  e.stopPropagation();
  
  var previewBox = e.target.closest(".box-preview");
  if (!previewBox) {
    draggedItem = null;
    isDraggingItem = false;
    return;
  }
  
  previewBox.classList.remove("drag-over");
  
  var targetBoxCard = previewBox.closest(".box-card");
  if (!targetBoxCard) {
    draggedItem = null;
    isDraggingItem = false;
    return;
  }
  
  var targetBoxId = targetBoxCard.getAttribute("data-id");
  var sourceItem = findItem(draggedItem.type, draggedItem.id);
  
  if (!sourceItem) {
    draggedItem = null;
    isDraggingItem = false;
    return;
  }
  
  var targetBox = getBox(state.active.spaceId, state.active.pageId, targetBoxId);
  var sourceBox = getBox(state.active.spaceId, state.active.pageId, sourceItem.boxId);
  
  if (!targetBox || !sourceBox) {
    draggedItem = null;
    isDraggingItem = false;
    return;
  }
  
  // ========== SAME BOX REORDER ==========
  if (sourceItem.boxId === targetBoxId) {
    console.log("🔄 Reordering within same box");
    
    var dropTarget = e.target.closest(".preview-item[draggable='true']");
    
    if (!dropTarget || dropTarget === draggedItem.element) {
      draggedItem = null;
      isDraggingItem = false;
      return;
    }
    
    var dropTargetId = dropTarget.getAttribute("data-id");
    var dropTargetItem = findItem(draggedItem.type, dropTargetId);
    
    if (!dropTargetItem) {
      draggedItem = null;
      isDraggingItem = false;
      return;
    }
    
    var items = sourceBox.items[draggedItem.type];
    var sourceIndex = -1;
    var targetIndex = -1;
    
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === sourceItem.id) sourceIndex = i;
      if (items[i].id === dropTargetItem.id) targetIndex = i;
    }
    
    if (sourceIndex !== -1 && targetIndex !== -1 && sourceIndex !== targetIndex) {
      // Remove from old position and insert at new position
      var movedItem = items.splice(sourceIndex, 1)[0];
      items.splice(targetIndex, 0, movedItem);
      
      console.log("✅ Reordered:", sourceItem.title);
      addFeed("Item reordered", sourceItem.title);
    }
  }
  // ========== DIFFERENT BOX MOVE ==========
  else {
    console.log("🚀 Moving to different box");
    
    var sourceItems = sourceBox.items[draggedItem.type];
    var sourceIdx = -1;
    for (var j = 0; j < sourceItems.length; j++) {
      if (sourceItems[j].id === sourceItem.id) {
        sourceIdx = j;
        break;
      }
    }
    if (sourceIdx !== -1) {
      sourceItems.splice(sourceIdx, 1);
    }
    
    sourceItem.boxId = targetBoxId;
    targetBox.items[draggedItem.type].push(sourceItem);
    
    console.log("✅ Moved:", sourceItem.title, "to", targetBox.name);
    addFeed("Item moved", sourceItem.title + " → " + targetBox.name);
  }
  
  // Show success toast
  showToast(sourceItem.boxId === targetBoxId ? "✅ Position changed!" : "✅ Moved successfully!");
  
  saveState();
  renderBoxes();
  
  draggedItem = null;
  isDraggingItem = false;
}

// ========== BOX DRAG HANDLERS ==========
function handleBoxDragStart(e) {
  // ✅ CRITICAL: Don't start box drag if we're dragging an item
  if (isDraggingItem) {
    e.preventDefault();
    return;
  }
  
  // ✅ Only allow drag from box header or drag handle
  var boxCard = e.target.closest(".box-card[draggable='true']");
  var dragHandle = e.target.closest(".box-drag");
  var boxHeader = e.target.closest(".box-header");
  
  // If not clicking on header area, don't start drag
  if (!boxCard) return;
  if (!dragHandle && !boxHeader) {
    e.preventDefault();
    return;
  }
  
  // Don't drag if clicking on buttons inside header
  if (e.target.closest(".box-menu-btn") || e.target.closest(".box-view-all")) {
    e.preventDefault();
    return;
  }
  
  e.stopPropagation();
  
  draggedBox = {
    id: boxCard.getAttribute("data-id"),
    element: boxCard
  };
  
  boxCard.classList.add("dragging-box");
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", "box:" + draggedBox.id);
  
  console.log("📦 Started dragging box:", draggedBox.id);
}

function handleBoxDragEnd(e) {
  e.stopPropagation();
  
  if (draggedBox && draggedBox.element) {
    draggedBox.element.classList.remove("dragging-box");
  }
  
  var allBoxes = document.querySelectorAll(".box-card");
  for (var i = 0; i < allBoxes.length; i++) {
    allBoxes[i].classList.remove("drag-over-box");
  }
  
  draggedBox = null;
  console.log("📦 Box drag ended");
}

function handleBoxDragOver(e) {
  // ✅ Only handle if dragging a box, not an item
  if (!draggedBox || isDraggingItem) return;
  
  e.preventDefault();
  e.stopPropagation();
  e.dataTransfer.dropEffect = "move";
  
  var boxCard = e.target.closest(".box-card[draggable='true']");
  if (boxCard && boxCard !== draggedBox.element) {
    // Remove from all boxes first
    var allBoxes = document.querySelectorAll(".box-card");
    for (var i = 0; i < allBoxes.length; i++) {
      if (allBoxes[i] !== boxCard) {
        allBoxes[i].classList.remove("drag-over-box");
      }
    }
    boxCard.classList.add("drag-over-box");
  }
  
  return false;
}

function handleBoxDragLeave(e) {
  if (!draggedBox) return;
  
  e.stopPropagation();
  
  var boxCard = e.target.closest(".box-card");
  if (boxCard && !boxCard.contains(e.relatedTarget)) {
    boxCard.classList.remove("drag-over-box");
  }
}

function handleBoxDrop(e) {
  // ✅ Only handle if dragging a box
  if (!draggedBox || isDraggingItem) return;
  
  e.preventDefault();
  e.stopPropagation();
  
  var targetBoxCard = e.target.closest(".box-card[draggable='true']");
  if (!targetBoxCard || targetBoxCard === draggedBox.element) {
    draggedBox = null;
    return;
  }
  
  targetBoxCard.classList.remove("drag-over-box");
  
  var sourceBoxId = draggedBox.id;
  var targetBoxId = targetBoxCard.getAttribute("data-id");
  
  console.log("📦 Dropping box", sourceBoxId, "onto", targetBoxId);
  
  var page = getPage(state.active.spaceId, state.active.pageId);
  if (!page || !page.boxes) {
    console.log("❌ Page or boxes array not found");
    draggedBox = null;
    return;
  }
  
  var sourceIndex = -1;
  var targetIndex = -1;
  
  for (var i = 0; i < page.boxes.length; i++) {
    if (page.boxes[i].id === sourceBoxId) sourceIndex = i;
    if (page.boxes[i].id === targetBoxId) targetIndex = i;
  }
  
  console.log("Source index:", sourceIndex, "Target index:", targetIndex);
  
  if (sourceIndex !== -1 && targetIndex !== -1 && sourceIndex !== targetIndex) {
    // Remove from old position and insert at new position
    var movedBox = page.boxes.splice(sourceIndex, 1)[0];
    page.boxes.splice(targetIndex, 0, movedBox);
    
    console.log("✅ Reordered boxes");
    addFeed("Boxes reordered", movedBox.name);
    
    showToast("✅ Boxes reordered!");
    
    saveState();
    renderBoxes();
  }
  
  draggedBox = null;
}

// ========== HELPER: Show Toast ==========
function showToast(message) {
  var toast = document.createElement("div");
  toast.style.cssText = "position:fixed;top:20px;right:20px;background:#4CAF50;color:white;padding:12px 16px;border-radius:8px;font-size:13px;z-index:9999;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,0.3);";
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(function() { 
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s";
    setTimeout(function() { toast.remove(); }, 300);
  }, 2000);
}

  // ========== RENDER ==========
  function render() {
  saveState();
  renderCounts();
  renderSpaces();
  renderTabs();
  renderChips();
  renderBoxes();
  renderFeed();
  updateToolActive();
  updateViewActive();
updateColumnsActive();
  
  // Update secret notes UI state
  if (dom.secretNotesContainer) {
    dom.secretNotesContainer.hidden = !state.ui.secretUnlocked;
  }
  if (dom.secretToggleBtn) {
    if (state.ui.secretUnlocked) {
      dom.secretToggleBtn.textContent = "🔓 Unlocked";
      dom.secretToggleBtn.classList.add("unlocked");
    } else {
      dom.secretToggleBtn.textContent = "🔒 Locked";
      dom.secretToggleBtn.classList.remove("unlocked");
    }
  }

  var space = getSpace();
  dom.pageTitle.textContent = space ? space.name : "Dashboard";
  dom.app.classList.toggle("collapsed", state.ui.collapsed);
}

  function renderCounts() {
  var items = getAllItems();
  dom.bookmarksCount.textContent = items.bookmarks.length;
  dom.notesCount.textContent = items.notes.length;
  dom.tasksCount.textContent = items.tasks.length;
  
  // Update secret notes count
  if (dom.secretNotesCount) {
    dom.secretNotesCount.textContent = state.secretNotes.length;
  }
}

  function renderSpaces() {
    var html = "";
    state.spaces.forEach(function(space) {
      var isActive = space.id === state.active.spaceId;
      var count = countSpaceItems(space.id);
      html += '<div class="space-item ' + (isActive ? "active" : "") + '" data-id="' + space.id + '">';
      html += '<div class="space-info">';
      html += '<div class="space-name">' + escapeHtml(space.name) + '</div>';
      html += '<div class="space-meta">' + space.pages.length + ' pages</div>';
      html += '</div>';
      html += '<div class="space-actions">';
      html += '<span class="space-badge">' + count + '</span>';
      html += '<button type="button" class="kebab-btn space-menu-btn" data-id="' + space. id + '">⋮</button>';
      html += '</div>';
      html += '</div>';
    });

    dom.spacesList.innerHTML = html;

    // Bind space item clicks
    var spaceItems = dom.spacesList.querySelectorAll(".space-item");
    for (var i = 0; i < spaceItems.length; i++) {
      (function(el) {
        el.addEventListener("click", function(e) {
          if (e.target.closest(".space-menu-btn")) return;
          selectSpace(el.getAttribute("data-id"));
        });
      })(spaceItems[i]);
    }

    // Bind space menu buttons
    var menuBtns = dom.spacesList.querySelectorAll(".space-menu-btn");
    for (var j = 0; j < menuBtns.length; j++) {
      (function(btn) {
        btn.addEventListener("click", function(e) {
          e.stopPropagation();
          var spaceId = btn.getAttribute("data-id");
          showContextMenu(e.clientX, e.clientY, [
            { label: "Rename", icon: "✏️", action: function() { promptRename("space", spaceId); } },
            { label: "Duplicate", icon: "📋", action: function() { duplicateSpace(spaceId); } },
            { label: "Delete", icon: "🗑️", danger: true, action: function() { deleteSpace(spaceId); } }
          ]);
        });
      })(menuBtns[j]);
    }
  }

  function renderTabs() {
    var space = getSpace();
    if (!space) return;

    var html = "";
    space.pages.forEach(function(page) {
      var isActive = page.id === state.active.pageId;
      html += '<button type="button" class="tab-btn ' + (isActive ? "active" : "") + '" data-id="' + page.id + '">' + escapeHtml(page.name) + '</button>';
    });

    dom.tabsList.innerHTML = html;

    var tabs = dom.tabsList.querySelectorAll(".tab-btn");
    for (var i = 0; i < tabs.length; i++) {
      (function(btn) {
        btn.addEventListener("click", function() {
          selectPage(btn.getAttribute("data-id"));
        });
      })(tabs[i]);
    }
  }

  function renderChips() {
    var cats = getCategories();
    var html = "";
    cats.forEach(function(cat) {
      var isActive = cat === state.ui.filter;
      html += '<button type="button" class="chip-btn ' + (isActive ? "active" : "") + '" data-cat="' + escapeHtml(cat) + '">' + escapeHtml(cat) + '</button>';
    });

    dom.chipsList.innerHTML = html;

    var chips = dom.chipsList.querySelectorAll(".chip-btn");
    for (var i = 0; i < chips.length; i++) {
      (function(btn) {
        btn.addEventListener("click", function() {
          state.ui.filter = btn.getAttribute("data-cat");
          renderBoxes();
          renderChips();
          saveState();
        });
      })(chips[i]);
    }
  }

  function renderBoxes() {
    var page = getPage();
    if (!page) {
      dom.boxesContainer.innerHTML = "";
      dom.emptyState.hidden = false;
      return;
    }

    var boxes = page.boxes.slice();
    var filter = state.ui.filter;
    var search = (dom.searchInput.value || "").toLowerCase();

    if (filter !== "All") {
      boxes = boxes.filter(function(b) { return b.category === filter; });
    }

    if (search) {
      boxes = boxes.filter(function(b) {
        var text = b.name + " " + b.category;
        b.items.bookmarks.forEach(function(i) { text += " " + i.title + " " + i.url; });
        b.items.notes.forEach(function(i) { text += " " + i.title + " " + i.body; });
        b.items.tasks.forEach(function(i) { text += " " + i.title; });
        return text.toLowerCase().indexOf(search) !== -1;
      });
    }

    if (boxes.length === 0) {
      dom.boxesContainer.innerHTML = "";
      dom.emptyState.hidden = false;
      return;
    }

    dom.emptyState.hidden = true;
    dom.boxesContainer.classList.toggle("view-list", state.ui.view === "list");

// Remove all column classes
dom.boxesContainer.classList.remove("columns-1", "columns-2", "columns-3", "columns-4", "columns-5");

    var html = "";
    boxes.forEach(function(box) {
      html += renderBoxCard(box);
    });
    dom.boxesContainer.innerHTML = html;

    bindBoxEvents();
  }

  function renderBoxCard(box) {
    var spaceId = state.active.spaceId;
    var pageId = state.active.pageId;
    var preview = renderPreview(box.id);

    var html = '<div class="box-card" data-id="' + box.id + '" draggable="true">';  // ✅ ADD draggable="true"
    html += '<div class="box-header">';
    html += '<div class="box-header-left">';
    html += '<div class="box-title-row">';
    html += '<span class="box-drag">⋮⋮</span>';
    html += '<span class="box-title">' + escapeHtml(box.name) + '</span>';
    html += '</div>';
    html += '<div class="box-meta">';
    html += '<span class="box-category"><span class="category-dot" style="background:' + box.color + '"></span>' + escapeHtml(box.category) + '</span>';
    html += '<button type="button" class="box-view-all" data-id="' + box.id + '">View all →</button>';
    html += '</div>';
    html += '</div>';
    html += '<button type="button" class="kebab-btn box-menu-btn" data-id="' + box.id + '">⋮</button>';
    html += '</div>';
    html += '<div class="box-body">';
    html += '<div class="box-quick-actions">';
    html += '<button type="button" class="quick-btn" data-type="bookmarks" data-space="' + spaceId + '" data-page="' + pageId + '" data-box="' + box.id + '">+ Bookmark</button>';
    html += '<button type="button" class="quick-btn" data-type="notes" data-space="' + spaceId + '" data-page="' + pageId + '" data-box="' + box.id + '">+ Note</button>';
    html += '<button type="button" class="quick-btn" data-type="tasks" data-space="' + spaceId + '" data-page="' + pageId + '" data-box="' + box.id + '">+ Task</button>';
    html += '</div>';
    html += '<div class="box-stats">';
    html += '<span>🔖 ' + box.items.bookmarks.length + '</span>';
    html += '<span>📝 ' + box.items.notes.length + '</span>';
    html += '<span>✅ ' + box.items.tasks.length + '</span>';
    html += '</div>';
    html += '<div class="box-preview columns-' + state.ui.columns + '">' + preview + '</div>';
    html += '</div>';
    html += '</div>';

    return html;
  }

function renderPreview(boxId) {
  var box = getBox(state.active.spaceId, state.active.pageId, boxId);
  if (!box) return "";

  var types = ["bookmarks", "notes", "tasks"];
  var preview = "";

  // Show ALL items, no limit!
  for (var t = 0; t < types.length; t++) {
    var type = types[t];
    var items = box.items[type] || [];

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (!item) continue;
      
      var icon = type === "bookmarks" ? "🔗" : (type === "notes" ? "📝" : "✓");
      
      if (type === "bookmarks") {
        preview += '<a href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener" class="preview-item link-item" data-type="bookmarks" data-id="' + item.id + '" draggable="true">';
        preview += '<div class="preview-item-info">';
        preview += '<div class="preview-item-title"><span>' + icon + '</span><span>' + escapeHtml(item.title) + '</span></div>';
        preview += '<div class="preview-item-sub">' + escapeHtml(formatUrl(item.url)) + '</div>';
        preview += '</div>';
        preview += '</a>';
      } else if (type === "notes") {
        preview += '<div class="preview-item clickable note-item" data-type="notes" data-id="' + item.id + '" draggable="true">';
        preview += '<div class="preview-item-info">';
        preview += '<div class="preview-item-title"><span>' + icon + '</span><span>' + escapeHtml(item.title) + '</span></div>';
        preview += '<div class="preview-item-sub">' + escapeHtml(truncate(item.body, 60)) + '</div>';
        preview += '</div>';
        preview += '<span class="preview-tag">' + type + '</span>';
        preview += '</div>';
      } else if (type === "tasks") {
        var doneClass = item.done ? "task-done" : "";
        preview += '<div class="preview-item clickable task-item ' + doneClass + '" data-type="tasks" data-id="' + item.id + '" draggable="true">';
        preview += '<div class="preview-item-info">';
        preview += '<div class="preview-item-title"><span>' + (item.done ? "✅" : "⭕") + '</span><span>' + escapeHtml(item.title) + '</span></div>';
        if (item.due) {
          preview += '<div class="preview-item-sub">Due: ' + escapeHtml(item.due) + '</div>';
        }
        preview += '</div>';
        preview += '<span class="preview-tag">' + type + '</span>';
        preview += '</div>';
      }
    }
  }

  return preview || '<div class="preview-empty">No items yet</div>';
}

// ========== BOX DRAGGING VARIABLES & FUNCTIONS ==========
var draggedBox = null;  // ✅ Global variable to track dragged box

function handleBoxDragStart(e) {
  var boxCard = e.target.closest(".box-card[draggable='true']");
  if (!boxCard) return;
  
  draggedBox = {
    id: boxCard.getAttribute("data-id"),
    element: boxCard
  };
  
  boxCard.classList.add("dragging-box");
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/html", boxCard.innerHTML);
  
  console.log("📦 Started dragging box:", draggedBox.id);
}

function handleBoxDragEnd(e) {
  if (draggedBox && draggedBox.element) {
    draggedBox.element.classList.remove("dragging-box");
  }
  
  var allBoxes = document.querySelectorAll(".box-card");
  for (var i = 0; i < allBoxes.length; i++) {
    allBoxes[i].classList.remove("drag-over-box");
  }
  
  draggedBox = null;
  console.log("📦 Box drag ended");
}

function handleBoxDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  
  var boxCard = e.target.closest(".box-card[draggable='true']");
  if (boxCard && draggedBox && boxCard !== draggedBox.element) {
    boxCard.classList.add("drag-over-box");
  }
  
  return false;
}

function handleBoxDragLeave(e) {
  var boxCard = e.target.closest(".box-card");
  if (boxCard && boxCard !== draggedBox.element) {
    boxCard.classList.remove("drag-over-box");
  }
}

function handleBoxDrop(e) {
  e.preventDefault();
  e.stopPropagation();
  
  if (!draggedBox) return;
  
  var targetBox = e.target.closest(".box-card[draggable='true']");
  if (!targetBox || targetBox === draggedBox.element) {
    draggedBox = null;
    return;
  }
  
  var sourceBoxId = draggedBox.id;
  var targetBoxId = targetBox.getAttribute("data-id");
  
  console.log("📦 Dropping box", sourceBoxId, "onto", targetBoxId);
  
  var sourceBox = getBox(state.active.spaceId, state.active.pageId, sourceBoxId);
  var targetBoxObj = getBox(state.active.spaceId, state.active.pageId, targetBoxId);
  
  if (!sourceBox || !targetBoxObj) {
    console.log("❌ Source or target box not found");
    draggedBox = null;
    return;
  }
  
  // Get current page
  var page = getPage(state.active.spaceId, state.active.pageId);
  if (!page || !page.boxes) {
    console.log("❌ Page or boxes array not found");
    draggedBox = null;
    return;
  }
  
  // Find positions of boxes
  var sourceIndex = -1;
  var targetIndex = -1;
  
  for (var i = 0; i < page.boxes.length; i++) {
    if (page.boxes[i].id === sourceBoxId) sourceIndex = i;
    if (page.boxes[i].id === targetBoxId) targetIndex = i;
  }
  
  console.log("Source index:", sourceIndex, "Target index:", targetIndex);
  
  if (sourceIndex !== -1 && targetIndex !== -1) {
    // Swap boxes in the array
    var temp = page.boxes[sourceIndex];
    page.boxes[sourceIndex] = page.boxes[targetIndex];
    page.boxes[targetIndex] = temp;
    
    console.log("✅ Swapped boxes:", sourceBox.name, "↔", targetBoxObj.name);
    addFeed("Boxes reordered", sourceBox.name + " ↔ " + targetBoxObj.name);
  }
  
  // Show success toast
  var toast = document.createElement("div");
  toast.style.cssText = "position:fixed;top:20px;right:20px;background:#4CAF50;color:white;padding:12px 16px;border-radius:8px;font-size:13px;z-index:9999;font-weight:bold;";
  toast.textContent = "✅ Boxes reordered!";
  document.body.appendChild(toast);
  setTimeout(function() { toast.remove(); }, 2000);
  
  // Save and re-render
  saveState();
  renderBoxes();
  
  draggedBox = null;
}

function bindBoxEvents() {
  console.log("✅ bindBoxEvents called");
  
  // ========== ITEM DRAG EVENTS ==========
  var allDraggableItems = dom.boxesContainer.querySelectorAll(".preview-item[draggable='true']");
  console.log("Found " + allDraggableItems.length + " draggable items");
  
  for (var p = 0; p < allDraggableItems.length; p++) {
    (function(item) {
      var newItem = item.cloneNode(true);
      item.parentNode.replaceChild(newItem, item);
      
      newItem.addEventListener("dragstart", handleDragStart, false);
      newItem.addEventListener("dragend", handleDragEnd, false);
    })(allDraggableItems[p]);
  }

  // ========== ITEM DROP ZONES ==========
  var previewBoxes = dom.boxesContainer.querySelectorAll(".box-preview");
  console.log("Found " + previewBoxes.length + " preview boxes");
  
  for (var b = 0; b < previewBoxes.length; b++) {
    (function(box) {
      box.addEventListener("dragover", handleDragOver, false);
      box.addEventListener("dragleave", handleDragLeave, false);
      box.addEventListener("drop", handleDrop, false);
    })(previewBoxes[b]);
  }

  // ========== BOX DRAG EVENTS ==========
  var allBoxCards = dom.boxesContainer.querySelectorAll(".box-card[draggable='true']");
  console.log("Found " + allBoxCards.length + " draggable boxes");
  
  for (var bc = 0; bc < allBoxCards.length; bc++) {
    (function(boxCard) {
      boxCard.addEventListener("dragstart", handleBoxDragStart, false);
      boxCard.addEventListener("dragend", handleBoxDragEnd, false);
      boxCard.addEventListener("dragover", handleBoxDragOver, false);
      boxCard.addEventListener("dragleave", handleBoxDragLeave, false);
      boxCard.addEventListener("drop", handleBoxDrop, false);
    })(allBoxCards[bc]);
  }

  // ========== BOX MENU BUTTONS ==========
  var boxMenuBtns = dom.boxesContainer.querySelectorAll(".box-menu-btn");
  for (var i = 0; i < boxMenuBtns.length; i++) {
    (function(btn) {
      btn.addEventListener("click", function(e) {
        e.stopPropagation();
        var boxId = btn.getAttribute("data-id");
        showContextMenu(e.clientX, e.clientY, [
          { label: "Rename", icon: "✏️", action: function() { promptRename("box", boxId); } },
          { label: "Category", icon: "🏷️", action: function() { promptCategory(boxId); } },
          { label: "Color", icon: "🎨", action: function() { promptColor(boxId); } },
          { label: "Duplicate", icon: "📋", action: function() { duplicateBox(boxId); } },
          { label: "Delete", icon: "🗑️", danger: true, action: function() { deleteBox(boxId); } }
        ]);
      });
    })(boxMenuBtns[i]);
  }

  // ========== VIEW ALL BUTTONS ==========
  var viewAllBtns = dom.boxesContainer.querySelectorAll(".box-view-all");
  for (var j = 0; j < viewAllBtns.length; j++) {
    (function(btn) {
      btn.addEventListener("click", function(e) {
        e.preventDefault();
        state.ui.drawerFilter = {
          spaceId: state.active.spaceId,
          pageId: state.active.pageId,
          boxId: btn.getAttribute("data-id")
        };
        openDrawer(state.ui.activeTool);
      });
    })(viewAllBtns[j]);
  }

  // ========== QUICK ADD BUTTONS ==========
  var quickBtns = dom.boxesContainer.querySelectorAll(".quick-btn");
  for (var k = 0; k < quickBtns.length; k++) {
    (function(btn) {
      btn.addEventListener("click", function() {
        openAddItemModal(
          btn.getAttribute("data-type"),
          btn.getAttribute("data-space"),
          btn.getAttribute("data-page"),
          btn.getAttribute("data-box")
        );
      });
    })(quickBtns[k]);
  }

  // ========== CLICKABLE ITEMS (NOTES/TASKS) ==========
  var clickableItems = dom.boxesContainer.querySelectorAll(".preview-item.clickable");
  for (var m = 0; m < clickableItems.length; m++) {
    (function(el) {
      el.addEventListener("click", function(e) {
        e.preventDefault();
        var type = el.getAttribute("data-type");
        var id = el.getAttribute("data-id");
        var item = findItem(type, id);
        if (item) {
          openQuickView(item);
        }
      });
    })(clickableItems[m]);
  }

  // ========== CONTEXT MENU (RIGHT-CLICK) ==========
  var allPreviewItems = dom.boxesContainer.querySelectorAll(".preview-item[data-id]");
  for (var n = 0; n < allPreviewItems.length; n++) {
    (function(el) {
      el.addEventListener("contextmenu", function(e) {
        e.preventDefault();
        var type = el.getAttribute("data-type");
        var id = el.getAttribute("data-id");
        var item = findItem(type, id);
        if (!item) return;

        var menuItems = [];

        // ===== EDIT OPTION (for all types) =====
        menuItems.push({
          label: "Edit",
          icon: "✏️",
          action: function() { openEditItemModal(type, id); }
        });

// ===== DUPLICATE OPTION (for all types) =====
menuItems.push({
  label: "Duplicate",
  icon: "📋",
  action: function() { duplicateItem(type, id); }
});

// ===== MOVE TO OPTION (for all types) =====
menuItems.push({
  label: "Move to...",
  icon: "📦",
  action: function() { 
    hideContextMenu();
    setTimeout(function() {
      showMoveToMenu(e.clientX, e.clientY, type, id, item.boxId);
    }, 50);
  }
});

        // ===== BOOKMARK SPECIFIC OPTIONS =====
        if (type === "bookmarks" && item.url) {
          menuItems.push({
            label: "Open Link",
            icon: "🔗",
            action: function() { window.open(item.url, "_blank"); }
          });
          
          menuItems.push({
            label: "Open in New Window",
            icon: "🪟",
            action: function() { 
              window.open(item.url, "_blank", "width=1200,height=800,menubar=yes,toolbar=yes,location=yes,status=yes"); 
            }
          });
          
          menuItems.push({
            label: "Copy URL",
            icon: "📋",
            action: function() { 
              navigator.clipboard.writeText(item.url).then(function() {
                showToast("✅ URL copied to clipboard!");
              }).catch(function() {
                var temp = document.createElement("textarea");
                temp.value = item.url;
                document.body.appendChild(temp);
                temp.select();
                document.execCommand("copy");
                document.body.removeChild(temp);
                showToast("✅ URL copied to clipboard!");
              });
            }
          });
        }

        // ===== COPY TITLE (for all types) =====
        menuItems.push({
          label: "Copy Title",
          icon: "📝",
          action: function() { 
            navigator.clipboard.writeText(item.title).then(function() {
              showToast("✅ Title copied!");
            }).catch(function() {
              var temp = document.createElement("textarea");
              temp.value = item.title;
              document.body.appendChild(temp);
              temp.select();
              document.execCommand("copy");
              document.body.removeChild(temp);
              showToast("✅ Title copied!");
            });
          }
        });

        // ===== NOTES SPECIFIC: Copy Content =====
        if (type === "notes" && item.body) {
          menuItems.push({
            label: "Copy Content",
            icon: "📄",
            action: function() { 
              navigator.clipboard.writeText(item.body).then(function() {
                showToast("✅ Note content copied!");
              }).catch(function() {
                var temp = document.createElement("textarea");
                temp.value = item.body;
                document.body.appendChild(temp);
                temp.select();
                document.execCommand("copy");
                document.body.removeChild(temp);
                showToast("✅ Note content copied!");
              });
            }
          });
        }

        // ===== TASK SPECIFIC: Toggle Done =====
        if (type === "tasks") {
          menuItems.push({
            label: item.done ? "Mark Active" : "Mark Done",
            icon: item.done ? "⬜" : "✅",
            action: function() { toggleTask(id); }
          });
        }

        // ===== DELETE (for all types) =====
        menuItems.push({
          label: "Delete",
          icon: "🗑️",
          danger: true,
          action: function() {
            if (confirm('Delete "' + item.title + '"?')) {
              deleteItem(type, id);
            }
          }
        });

        showContextMenu(e.clientX, e.clientY, menuItems);
      });
    })(allPreviewItems[n]);
  }
}



  function renderFeed() {
    if (state.feed.length === 0) {
      dom.activityList.innerHTML = '<div class="activity-item"><div class="activity-action">No activity</div><div class="activity-meta">Actions appear here</div></div>';
      return;
    }

    var html = "";
    var items = state.feed.slice(0, 10);
    items.forEach(function(f) {
      html += '<div class="activity-item">';
      html += '<div class="activity-header">';
      html += '<span class="activity-action">' + escapeHtml(f.action) + '</span>';
      html += '<span class="activity-time">' + formatTime(f.at) + '</span>';
      html += '</div>';
      if (f.meta) { html += '<div class="activity-meta">' + escapeHtml(f.meta) + '</div>';
      }
      html += '</div>';
    });

    dom.activityList.innerHTML = html;
  }

  function updateToolActive() {
  var btns = dom.toolsList.querySelectorAll(".tool-btn");
  for (var i = 0; i < btns.length; i++) {
    btns[i].classList.toggle("active", btns[i].getAttribute("data-tool") === state.ui.activeTool);
  }
  
  // Also update secret notes button
  var secretBtn = document.querySelector(".secret-tool-btn");
  if (secretBtn) {
    secretBtn.classList.toggle("active", state.ui.activeTool === "secret-notes");
  }
}

  function updateViewActive() {
    var btns = document.querySelectorAll(".view-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("active", btns[i].getAttribute("data-view") === state.ui.view);
    }
  }
function updateColumnsActive() {
  var btns = document.querySelectorAll(".columns-btn");
  for (var i = 0; i < btns.length; i++) {
    btns[i].classList.toggle("active", btns[i].getAttribute("data-columns") === state.ui.columns);
  }
}

  // ========== NAVIGATION ==========
  function selectSpace(id) {
    var space = getSpace(id);
    if (!space) return;
    state.active.spaceId = id;
    state.active.pageId = space.pages[0].id;
    state.ui.filter = "All";
    closeUtility();
    render();
  }

  function selectPage(id) {
    state.active.pageId = id;
    state.ui.filter = "All";
    closeUtility();
    render();
  }

  // ========== MODAL ==========
  function openModal(title, sub, fields, submitText, onSubmit) {
    dom.modalTitle.textContent = title;
    dom.modalSub.textContent = sub || "";

    var html = "";
    fields.forEach(function(f) {
      html += '<div class="form-group">';
      html += '<label class="form-label">' + escapeHtml(f.label) + '</label>';

      if (f.type === "textarea") {
        html += '<textarea class="form-input" name="' + f.name + '" placeholder="' + (f.placeholder || "") + '"' + (f.required ? " required" : "") + '>' + escapeHtml(f.value || "") + '</textarea>';
      } else {
        html += '<input class="form-input" type="' + (f.type || "text") + '" name="' + f.name + '" value="' + escapeHtml(f.value || "") + '" placeholder="' + (f.placeholder || "") + '"' + (f.required ? " required" : "") + ' />';
      }

      html += '</div>';
    });

    html += '<div class="form-actions">';
    html += '<button type="button" class="action-btn secondary" id="modal-cancel-btn">Cancel</button>';
    html += '<button type="submit" class="action-btn primary">' + escapeHtml(submitText) + '</button>';
    html += '</div>';

    dom.modalForm.innerHTML = html;
    dom.modal.hidden = false;

    var firstInput = dom.modalForm.querySelector("input, textarea");
    if (firstInput) {
      firstInput.focus();
      if (firstInput.select) firstInput.select();
    }

    dom.modalForm.onsubmit = function(e) {
      e.preventDefault();
      var formData = new FormData(dom.modalForm);
      var data = {};
      formData.forEach(function(value, key) {
        data[key] = value;
      });
      onSubmit(data);
      closeModal();
    };

    document.getElementById("modal-cancel-btn").onclick = closeModal;
  }

  function closeModal() {
    dom.modal.hidden = true;
    dom.modalForm.innerHTML = "";
    dom.modalForm.onsubmit = null;
  }

  // ========== MODAL OPENERS ==========
  function openNewSpaceModal() {
    openModal("New Space", "Create a new dashboard", [
      { name: "name", label: "Name", placeholder: "e.g., Work, Personal", required: true }
    ], "Create", function(data) { createSpace(data.name); });
  }

  function openNewPageModal() {
    openModal("New Page", "Add a page to this space", [
      { name: "name", label: "Name", placeholder: "e.g., Resources", required: true }
    ], "Create", function(data) { createPage(data.name); });
  }

  function openNewBoxModal() {
    openModal("New Box", "Create a collection box", [
      { name: "name", label: "Name", placeholder: "e.g., Design Links", required: true },
      { name: "category", label: "Category", placeholder: "e.g., Work" },
      { name: "color", label: "Color", type: "color", value: "#6366f1" }
    ], "Create", function(data) { createBox(data.name, data.category, data.color); });
  }

  function openAddItemModal(type, spaceId, pageId, boxId) {
    var labels = { bookmarks: "Bookmark", notes: "Note", tasks: "Task" };
    var fields = [
      { name: "title", label: "Title", placeholder: "Enter title", required: true }
    ];

    if (type === "bookmarks") {
      fields.push({ name: "url", label: "URL", type: "url", placeholder: "https://..." });
    } else if (type === "notes") {
      fields.push({ name: "body", label: "Content", type: "textarea", placeholder: "Write here..." });
    } else if (type === "tasks") {
      fields.push({ name: "due", label: "Due Date", type: "date" });
    }

    openModal("Add " + labels[type], "", fields, "Add", function(data) {
      addItem(type, spaceId, pageId, boxId, data);
    });
  }

// ========== EDIT ITEM MODAL ==========
function openEditItemModal(type, id) {
  var item = findItem(type, id);
  if (!item) return;

  var labels = { bookmarks: "Bookmark", notes: "Note", tasks: "Task" };
  var fields = [
    { name: "title", label: "Title", placeholder: "Enter title", required: true, value: item.title }
  ];

  if (type === "bookmarks") {
    fields.push({ name: "url", label: "URL", type: "url", placeholder: "https://...", value: item.url });
  } else if (type === "notes") {
    fields.push({ name: "body", label: "Content", type: "textarea", placeholder: "Write here...", value: item.body });
  } else if (type === "tasks") {
    fields.push({ name: "due", label: "Due Date", type: "date", value: item.due });
  }

  openModal("Edit " + labels[type], "Update your " + labels[type].toLowerCase(), fields, "Save Changes", function(data) {
    updateItem(type, id, data);
  });
}

  function promptRename(type, id) {
    var current = "";
    if (type === "space") {
      var space = getSpace(id);
      current = space ? space.name : "";
    } else if (type === "page") {
      var page = getPage(state.active.spaceId, id);
      current = page ? page.name : "";
    } else if (type === "box") {
      var box = getBox(state.active.spaceId, state.active.pageId, id);
      current = box ? box.name : "";
    }

    openModal("Rename", "", [
      { name: "name", label: "Name", value: current, required: true }
    ], "Save", function(data) {
      if (type === "space") {
        var s = getSpace(id);
        if (s) { s.name = data.name; addFeed("Renamed", data.name); render(); }
      } else if (type === "page") {
        var p = getPage(state.active.spaceId, id);
        if (p) { p.name = data.name; addFeed("Renamed", data.name); render(); }
      } else if (type === "box") {
        var b = getBox(state.active.spaceId, state.active.pageId, id);
        if (b) { b.name = data.name; addFeed("Renamed", data.name); render(); }
      }
    });
  }

  function promptCategory(boxId) {
    var box = getBox(state.active.spaceId, state.active.pageId, boxId);
    if (!box) return;

    openModal("Change Category", box.name, [
      { name: "category", label: "Category", value: box.category }
    ], "Save", function(data) { updateBoxCategory(boxId, data.category); });
  }

  function promptColor(boxId) {
    var box = getBox(state.active.spaceId, state.active.pageId, boxId);
    if (!box) return;

    openModal("Change Color", box.name, [
      { name: "color", label: "Color", type: "color", value: box.color }
    ], "Save", function(data) { updateBoxColor(boxId, data.color); });
  }

// ========== QUICK ADD URL MODAL ==========
function openQuickUrlModal() {
  var page = getPage();
  if (!page || page.boxes.length === 0) {
    alert("Please create a box first!");
    return;
  }
  
  // Build box options
  var boxOptions = "";
  for (var i = 0; i < page.boxes.length; i++) {
    var box = page.boxes[i];
    boxOptions += '<option value="' + box.id + '">' + escapeHtml(box.name) + '</option>';
  }
  
  var html = '<div class="form-group">';
  html += '<label class="form-label">URL</label>';
  html += '<input type="url" class="form-input" id="quick-url-input" placeholder="Paste URL here..." required />';
  html += '</div>';
  
  html += '<div class="form-group">';
  html += '<label class="form-label">Title <span id="title-status"></span></label>';
  html += '<input type="text" class="form-input" id="quick-title-input" placeholder="Auto-fetched or enter manually..." />';
  html += '</div>';
  
  html += '<div class="form-group">';
  html += '<label class="form-label">Save to Box</label>';
  html += '<select class="form-input" id="quick-box-select">' + boxOptions + '</select>';
  html += '</div>';
  
  html += '<div class="form-actions">';
  html += '<button type="button" class="action-btn secondary" id="modal-cancel-btn">Cancel</button>';
  html += '<button type="submit" class="action-btn primary">🔗 Save Bookmark</button>';
  html += '</div>';
  
  dom.modalTitle.textContent = "Quick Add URL";
  dom.modalSub.textContent = "Paste a URL to auto-fetch the title";
  dom.modalForm.innerHTML = html;
  dom.modal.hidden = false;
  
  var urlInput = document.getElementById("quick-url-input");
  var titleInput = document.getElementById("quick-title-input");
  var titleStatus = document.getElementById("title-status");
  var boxSelect = document.getElementById("quick-box-select");
  
  // Focus URL input
  setTimeout(function() {
    urlInput.focus();
  }, 100);
  
  // Auto-fetch title when URL is pasted or entered
  var fetchTimeout;
  urlInput.addEventListener("input", function() {
    clearTimeout(fetchTimeout);
    var url = urlInput.value.trim();
    
    if (!url || !isValidUrl(url)) {
      titleStatus.textContent = "";
      return;
    }
    
    titleStatus.textContent = "⏳ Fetching...";
    titleStatus.style.color = "var(--text-muted)";
    
    fetchTimeout = setTimeout(function() {
      fetchPageTitle(url, function(title) {
        if (title) {
          titleInput.value = title;
          titleStatus.textContent = "✅ Auto-fetched!";
          titleStatus.style.color = "var(--success)";
        } else {
          titleStatus.textContent = "⚠️ Could not fetch (enter manually)";
          titleStatus.style.color = "var(--warning)";
        }
      });
    }, 500);
  });
  
  // Cancel button
  document.getElementById("modal-cancel-btn").onclick = closeModal;
  
  // Form submit
  dom.modalForm.onsubmit = function(e) {
    e.preventDefault();
    
    var url = urlInput.value.trim();
    var title = titleInput.value.trim() || url;
    var boxId = boxSelect.value;
    
    if (!url) {
      alert("Please enter a URL!");
      return;
    }
    
    // Add the bookmark
    addItem("bookmarks", state.active.spaceId, state.active.pageId, boxId, {
      title: title,
      url: url
    });
    
    closeModal();
    showToast("✅ Bookmark saved!");
  };
}

// ========== HELPER: Validate URL ==========
function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

// ========== HELPER: Fetch Page Title ==========
function fetchPageTitle(url, callback) {
  // Using a free CORS proxy to fetch the page
  // Note: This may not work for all sites
  var corsProxy = "https://api.allorigins.win/raw?url=";
  
  fetch(corsProxy + encodeURIComponent(url))
    .then(function(response) {
      return response.text();
    })
    .then(function(html) {
      // Extract title from HTML
      var match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (match && match[1]) {
        callback(match[1].trim());
      } else {
        callback(null);
      }
    })
    .catch(function(error) {
      console.log("Could not fetch title:", error);
      callback(null);
    });
}

  // ========== CONTEXT MENU ==========
  function showContextMenu(x, y, items) {
    var html = "";
    items.forEach(function(item, index) {
      html += '<button type="button" class="context-item ' + (item.danger ? "danger" : "") + '" data-index="' + index + '">';
      html += '<span class="context-icon">' + (item.icon || "") + '</span>';
      html += '<span>' + escapeHtml(item.label) + '</span>';
      html += '</button>';
    });

    dom.contextMenu.innerHTML = html;
    dom.contextMenu.hidden = false;

    // Position menu
    setTimeout(function() {
      var rect = dom.contextMenu.getBoundingClientRect();
      var posX = Math.min(x, window.innerWidth - rect.width - 10);
      var posY = Math.min(y, window.innerHeight - rect.height - 10);
      dom.contextMenu.style.left = Math.max(10, posX) + "px";
      dom.contextMenu.style.top = Math.max(10, posY) + "px";
    }, 0);

    // Bind clicks
    var btns = dom.contextMenu.querySelectorAll(".context-item");
    for (var i = 0; i < btns.length; i++) {
      (function(btn, index) {
        btn.addEventListener("click", function() {
          hideContextMenu();
          if (items[index] && items[index].action) {
            items[index].action();
          }
        });
      })(btns[i], i);
    }
  }

  function hideContextMenu() {
    dom.contextMenu.hidden = true;
    dom.contextMenu.innerHTML = "";
  }

  // ========== DRAWER ==========
  function openDrawer(tool) {
    state.ui.activeTool = tool;
    updateToolActive();

    var allItems = getAllItems()[tool] || [];
    var filter = state.ui.drawerFilter;
    var search = (dom.searchInput.value || "").toLowerCase();

    var items = allItems.slice();

    if (filter && filter.boxId) {
      items = items.filter(function(i) {
        return i.spaceId === filter.spaceId && i.pageId === filter.pageId && i.boxId === filter.boxId;
      });
    }

    if (search) {
      items = items.filter(function(i) {
        var text = (i.title || "") + " " + (i.url || "") + " " + (i.body || "");
        return text.toLowerCase().indexOf(search) !== -1;
      });
    }

    items.sort(function(a, b) { return b.createdAt - a.createdAt; });

    var titles = { bookmarks: "Bookmarks", notes: "Notes", tasks: "Tasks" };
    dom.drawerTitle.textContent = titles[tool];
    dom.drawerSub.textContent = (filter && filter.boxId) ? "Filtered by box" : items.length + " items";

    var html = "";

    if (filter && filter.boxId) {
      html += '<button type="button" class="action-btn secondary" id="clear-filter-btn" style="width:100%;margin-bottom:12px;">Clear filter</button>';
    }

    if (items.length === 0) {
      html += '<div class="drawer-item"><div class="drawer-item-info"><div class="drawer-item-title">No items</div></div></div>';
    } else {
      html += '<div class="drawer-list">';
      items.forEach(function(item) {
        var detail = "";
        var actions = "";

        if (tool === "bookmarks") {
          detail = item.url || "No URL";
          if (item.url) {
            actions = '<a href="' + escapeHtml(item.url) + '" target="_blank" class="action-btn primary" style="height:28px;padding:0 10px;font-size:12px;">Open</a>';
          }
        } else if (tool === "notes") {
          detail = truncate(item.body, 50) || "No content";
          actions = '<button type="button" class="action-btn secondary drawer-view-btn" data-type="notes" data-id="' + item.id + '" style="height:28px;padding:0 10px;font-size:12px;">View</button>';
        } else {
          detail = item.done ? "✅ Done" : (item.due ? "Due: " + item.due : "No due date");
          actions = '<button type="button" class="action-btn secondary drawer-view-btn" data-type="tasks" data-id="' + item.id + '" style="height:28px;padding:0 10px;font-size:12px;">View</button>';
        }

        var space = getSpace(item.spaceId);
        var page = space ? getPage(item.spaceId, item.pageId) : null;
        var box = page ? getBox(item.spaceId, item.pageId, item.boxId) : null;
        var loc = [];
        if (space) loc.push(space.name);
        if (page) loc.push(page.name);
        if (box) loc.push(box.name);

        html += '<div class="drawer-item" data-type="' + tool + '" data-id="' + item.id + '">';
        html += '<div class="drawer-item-info">';
        html += '<div class="drawer-item-title">' + escapeHtml(item.title) + '</div>';
        html += '<div class="drawer-item-detail">' + escapeHtml(detail) + '</div>';
        html += '<div class="drawer-item-location">' + escapeHtml(loc.join(" → ")) + '</div>';
        html += '</div>';
        html += '<div class="drawer-item-actions">';
        html += actions;
        html += '<button type="button" class="kebab-btn drawer-item-menu" data-type="' + tool + '" data-id="' + item.id + '">⋮</button>';
        html += '</div>';
        html += '</div>';
      });
      html += '</div>';
    }

    dom.drawerBody.innerHTML = html;
    dom.drawer.hidden = false;

    // Bind clear filter
    var clearBtn = document.getElementById("clear-filter-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", function() {
        state.ui.drawerFilter = null;
        openDrawer(tool);
      });
    }

    // Bind view buttons
    var viewBtns = dom.drawerBody.querySelectorAll(".drawer-view-btn");
    for (var i = 0; i < viewBtns.length; i++) {
      (function(btn) {
        btn.addEventListener("click", function() {
          var type = btn.getAttribute("data-type");
          var id = btn.getAttribute("data-id");
          var item = findItem(type, id);
          if (item) openQuickView(item);
        });
      })(viewBtns[i]);
    }

    // Bind item menus
    var menuBtns = dom.drawerBody.querySelectorAll(".drawer-item-menu");
    for (var j = 0; j < menuBtns.length; j++) {
      (function(btn) {
        btn.addEventListener("click", function(e) {
          e.stopPropagation();
          var type = btn.getAttribute("data-type");
          var id = btn.getAttribute("data-id");
          var item = findItem(type, id);
          if (!item) return;

          var menuItems = [
            {
              label: "Go to box",
              icon: "📍",
              action: function() {
                state.active.spaceId = item.spaceId;
                state.active.pageId = item.pageId;
                state.ui.filter = "All";
                closeDrawer();
                render ();
              }
            }
          ];

          if (type === "tasks") {
            menuItems.push({
              label: item.done ? "Mark Active" : "Mark Done",
              icon: item.done ? "⬜" : "✅",
              action: function() { toggleTask(id); openDrawer(type); }
            });
          }

          menuItems.push({
            label: "Delete",
            icon: "🗑️",
            danger: true,
            action: function() {
              if (confirm('Delete "' + item.title + '"?')) {
                deleteItem(type, id);
                openDrawer(type);
              }
            }
          });

          showContextMenu(e.clientX, e.clientY, menuItems);
        });
      })(menuBtns[j]);
    }
  }

  function closeDrawer() {
    dom.drawer.hidden = true;
    state.ui.drawerFilter = null;
  }

  // ========== QUICK VIEW ==========
  function openQuickView(item) {
    dom.quickViewTitle.textContent = item.title;

    var bodyHtml = "";
    var footerHtml = "";

    if (item.type === "notes") {
      bodyHtml = '<div class="quick-view-note">' + escapeHtml(item.body || "No content") + '</div>';
    } else if (item.type === "tasks") {
      bodyHtml = '<div class="quick-view-task-status ' + (item.done ? "done" : "") + '">' + (item.done ? "✅ Completed" : "⬜ Active") + '</div>';
      if (item.due) {
        bodyHtml += '<div class="quick-view-due">📅 Due: ' + escapeHtml(item.due) + '</div>';
      }
      bodyHtml += '<button type="button" class="action-btn primary" id="qv-toggle-btn" style="width:100%;">' + (item.done ? "Mark as Active" : "Mark as Done") + '</button>';
    }

    footerHtml = '<span class="quick-view-time">Created ' + formatTime(item.createdAt) + '</span>';
    footerHtml += '<div class="quick-view-actions">';
    footerHtml += '<button type="button" class="action-btn danger" id="qv-delete-btn">🗑️ Delete</button>';
    footerHtml += '</div>';

    dom.quickViewBody.innerHTML = bodyHtml;
    dom.quickViewFooter.innerHTML = footerHtml;
    dom.quickView.hidden = false;

    // Bind toggle button
    var toggleBtn = document.getElementById("qv-toggle-btn");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function() {
        toggleTask(item.id);
        closeQuickView();
      });
    }

    // Bind delete button
    var deleteBtn = document.getElementById("qv-delete-btn");
    if (deleteBtn) {
      deleteBtn.addEventListener("click", function() {
        if (confirm('Delete "' + item.title + '"?')) {
          deleteItem(item.type, item.id);
          closeQuickView();
        }
      });
    }
  }

  function closeQuickView() {
    dom.quickView.hidden = true;
  }

  // ========== IMPORT/EXPORT ==========
  function exportData() {
    var json = JSON.stringify(state, null, 2);
    var blob = new Blob([json], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "TusharBoard-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    addFeed("Exported", "TusharBoard-backup.json");
    render();
  }

  function importData(file) {
    var reader = new FileReader();
    reader.onload = function() {
      try {
        var data = JSON.parse(reader.result);
        state = normalizeState(data);
        addFeed("Imported", file.name);
        render();
      } catch (e) {
        alert("Invalid file format");
      }
    };
    reader.readAsText(file);
  }

  // ========== EVENT BINDINGS ==========
  function bindEvents() {
    // Theme toggle
    dom.themeBtn.addEventListener("click", toggleTheme);

    // Collapse sidebar
    dom.collapseBtn.addEventListener("click", function() {
      state.ui.collapsed = !state.ui.collapsed;
      dom.app.classList.toggle("collapsed", state.ui.collapsed);
      saveState();
    });

    // Mobile menu
    dom.mobileMenuBtn.addEventListener("click", function() {
      dom.app.classList.toggle("sidebar-open");
    });

    // Close mobile menu on outside click
    dom.app.addEventListener("click", function(e) {
      if (dom.app.classList.contains("sidebar-open")) {
        if (!dom.sidebar.contains(e.target) && e.target !== dom.mobileMenuBtn) {
          dom.app.classList.remove("sidebar-open");
        }
      }
    });

    // Logo click - reset
    dom.logo.addEventListener("click", function() {
      closeDrawer();
      closeQuickView();
      closeUtility();
      hideContextMenu();
      render();
    });

    // Search
    var searchTimer;
    dom.searchInput.addEventListener("input", function() {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function() {
        renderBoxes();
        if (!dom.drawer.hidden) {
          openDrawer(state.ui.activeTool);
        }
      }, 200);
    });

    // Tool buttons
    var toolBtns = dom.toolsList.querySelectorAll(".tool-btn");
    for (var i = 0; i < toolBtns.length; i++) {
      (function(btn) {
        btn.addEventListener("click", function() {
          state.ui.drawerFilter = null;
          closeUtility();
          openDrawer(btn.getAttribute("data-tool"));
        });
      })(toolBtns[i]);
    }
// Secret Notes toggle button (lock/unlock)
if (dom.secretToggleBtn) {
  dom.secretToggleBtn.addEventListener("click", function() {
    if (state.ui.secretUnlocked) {
      // Already unlocked - ask to lock
      if (confirm("Lock secret notes?")) {
        lockSecretNotes();
      }
    } else {
      // Locked - show password modal
      showPasswordModal("unlock");
    }
  });
}

// Secret Notes tool button - FIXED VERSION
var secretToolBtn = document.querySelector(".secret-tool-btn");
console.log("Looking for secret tool button:", secretToolBtn); // Debug

if (secretToolBtn) {
  secretToolBtn.addEventListener("click", function(e) {
    e.preventDefault();
    e.stopPropagation();
    console.log("Secret Notes clicked!"); // Debug
    
    state.ui.drawerFilter = null;
    closeUtility();
    
    // Check if unlocked
    if (!state.ui.secretUnlocked) {
      showPasswordModal("unlock");
      return;
    }
    
    // Open the drawer
    state.ui.activeTool = "secret-notes";
    updateToolActive();
    
    var notes = getAllDecryptedSecretNotes();
    
    dom.drawerTitle.textContent = "🔐 Secret Notes";
    dom.drawerSub.textContent = notes.length + " encrypted notes";
    
    var html = '';
    html += '<button type="button" class="action-btn primary" id="add-secret-note-btn" style="width:100%;margin-bottom:16px;">+ Add Secret Note</button>';
    html += '<button type="button" class="action-btn secondary" id="lock-notes-btn" style="width:100%;margin-bottom:16px;">🔒 Lock Secret Notes</button>';
    
    if (notes.length === 0) {
      html += '<div class="drawer-item"><div class="drawer-item-info">';
      html += '<div class="drawer-item-title">No secret notes yet</div>';
      html += '<div class="drawer-item-detail">Click "+ Add Secret Note" to create one</div>';
      html += '</div></div>';
    } else {
      html += '<div class="drawer-list">';
      notes.forEach(function(note) {
        html += '<div class="drawer-item secret-item" data-id="' + note.id + '">';
        html += '<div class="drawer-item-info">';
        html += '<div class="drawer-item-title">🔐 ' + escapeHtml(note.title) + '</div>';
        html += '<div class="drawer-item-detail">' + escapeHtml(truncate(note.body, 50)) + '</div>';
        html += '<div class="drawer-item-location">' + formatTime(note.createdAt) + '</div>';
        html += '</div>';
        html += '<div class="drawer-item-actions">';
        html += '<button type="button" class="action-btn secondary secret-view-btn" data-id="' + note.id + '" style="height:28px;padding:0 10px;font-size:12px;">View</button>';
        html += '<button type="button" class="kebab-btn secret-menu-btn" data-id="' + note.id + '">⋮</button>';
        html += '</div></div>';
      });
      html += '</div>';
    }
    
    dom.drawerBody.innerHTML = html;
    dom.drawer.hidden = false;
    
    // Bind add button
    var addBtn = document.getElementById("add-secret-note-btn");
    if (addBtn) {
      addBtn.onclick = function() {
        showAddSecretNoteModal();
      };
    }
    
    // Bind lock button  
    var lockBtn = document.getElementById("lock-notes-btn");
    if (lockBtn) {
      lockBtn.onclick = function() {
        lockSecretNotes();
        dom.drawer.hidden = true;
      };
    }
    
    // Bind view buttons
    var viewBtns = dom.drawerBody.querySelectorAll(".secret-view-btn");
    for (var i = 0; i < viewBtns.length; i++) {
      (function(btn) {
        btn.onclick = function() {
          var id = btn.getAttribute("data-id");
          var note = getDecryptedSecretNote(id);
          if (note) {
            openSecretNoteQuickView(note);
          }
        };
      })(viewBtns[i]);
    }
    
    // Bind menu buttons
    var menuBtns = dom.drawerBody.querySelectorAll(".secret-menu-btn");
    for (var j = 0; j < menuBtns.length; j++) {
      (function(btn) {
        btn.onclick = function(ev) {
          ev.stopPropagation();
          var id = btn.getAttribute("data-id");
          var note = getDecryptedSecretNote(id);
          if (!note) return;
          
          showContextMenu(ev.clientX, ev.clientY, [
            {
              label: "View",
              icon: "👁️",
              action: function() {
                openSecretNoteQuickView(note);
              }
            },
            {
              label: "Delete", 
              icon: "🗑️",
              danger: true,
              action: function() {
                if (confirm('Delete secret note "' + note.title + '"?')) {
                  deleteSecretNote(id);
                  // Re-trigger click to refresh
                  secretToolBtn.click();
                }
              }
            }
          ]);
        };
      })(menuBtns[j]);
    }
  });
} else {
  console.log("ERROR: Secret tool button not found in DOM!");
}
    // Utility buttons
    var utilBtns = dom.utilitiesList.querySelectorAll(".utility-btn");
    for (var u = 0; u < utilBtns.length; u++) {
      (function(btn) {
        btn.addEventListener("click", function() {
          closeDrawer();
          openUtility(btn.getAttribute("data-utility"));
        });
      })(utilBtns[u]);
    }

    // New space - FIXED: removed extra space before "click"
    dom.newSpaceBtn.addEventListener("click", openNewSpaceModal);

    // Clear activity
    dom.clearActivityBtn.addEventListener("click", clearFeed);

    // Space options
    dom.spaceOptionsBtn.addEventListener("click", function(e) {
      var space = getSpace();
      if (!space) return;
      showContextMenu(e.clientX, e.clientY, [
        { label: "Rename", icon: "✏️", action: function() { promptRename("space", space.id); } },
        { label: "Duplicate", icon: "📋", action: function() { duplicateSpace(space.id); } },
        { label: "Delete", icon: "🗑️", danger: true, action: function() { deleteSpace(space.id); } }
      ]);
    });

// Quick URL button
dom.quickUrlBtn = document.getElementById("quick-url-btn");
if (dom.quickUrlBtn) {
  dom.quickUrlBtn.addEventListener("click", openQuickUrlModal);
}    

// New page
    dom.newPageBtn.addEventListener("click", openNewPageModal);

    // Page options
    dom.pageOptionsBtn.addEventListener("click", function(e) {
      var page = getPage();
      if (!page) return;
      showContextMenu(e.clientX, e.clientY, [
        { label: "Rename", icon: "✏️", action: function() { promptRename("page", page.id); } },
        { label: "Delete", icon: "🗑️", danger: true, action: function() { deletePage(page.id); } }
      ]);
    });

    // New box buttons
    dom.newBoxBtn.addEventListener("click", openNewBoxModal);
    dom.emptyNewBoxBtn.addEventListener("click", openNewBoxModal);

    // View toggle
    var viewBtns = document.querySelectorAll(".view-btn");
    for (var j = 0; j < viewBtns.length; j++) {
      (function(btn) {
        btn.addEventListener("click", function() {
          state.ui.view = btn.getAttribute("data-view");
          updateViewActive();
          renderBoxes();
          saveState();
        });
      })(viewBtns[j]);
    }

// Columns toggle
var columnsBtns = document.querySelectorAll(".columns-btn");
for (var c = 0; c < columnsBtns.length; c++) {
  (function(btn) {
    btn.addEventListener("click", function() {
      state.ui.columns = btn.getAttribute("data-columns");
      updateColumnsActive();
      renderBoxes();
      saveState();
    });
  })(columnsBtns[c]);
}

    // Drawer close
    dom.drawerCloseBtn.addEventListener("click", closeDrawer);

    // Utility panel close
    dom.utilityCloseBtn.addEventListener("click", closeUtility);

    // Modal close
    dom.modalOverlay.addEventListener("click", closeModal);
    dom.modalCloseBtn.addEventListener("click", closeModal);

    // Quick view close
    dom.quickViewOverlay.addEventListener("click", closeQuickView);
    dom.quickViewCloseBtn.addEventListener("click", closeQuickView);

    // Close context menu on outside click
    document.addEventListener("click", function(e) {
      if (!dom.contextMenu.hidden) {
        if (!dom.contextMenu.contains(e.target) && !e.target.closest(".kebab-btn") && !e.target.closest(".space-menu-btn") && !e.target.closest(".box-menu-btn") && !e.target.closest(".drawer-item-menu")) {
          hideContextMenu();
        }
      }
    });

    // Export
    dom.exportBtn.addEventListener("click", exportData);

    // Import
    dom.importBtn.addEventListener("click", function() {
      dom.importInput.click();
    });

    dom.importInput.addEventListener("change", function(e) {
      var file = e.target.files[0];
      if (file) {
        importData(file);
      }
      e.target.value = "";
    });

    // Keyboard shortcuts
    // Keyboard shortcuts
document.addEventListener("keydown", function(e) {
  if (e.key === "Escape") {
    hideContextMenu();
    closeModal();
    closeDrawer();
    closeQuickView();
    closeUtility();
    dom.app.classList.remove("sidebar-open");
  }
  
  // Ctrl+Shift+L = Quick lock secret notes
  if (e.ctrlKey && e.shiftKey && e.key === "L") {
    e.preventDefault();
    if (state.ui.secretUnlocked) {
      lockSecretNotes();
    }
  }
});

    // Window resize
    window.addEventListener("resize", function() {
      if (window.innerWidth > 768) {
        dom.app.classList.remove("sidebar-open");
      }
    });

// Auto-lock secret notes when leaving page
  window.addEventListener("beforeunload", function() {
    if (state.ui.secretUnlocked) {
      state.ui.secretUnlocked = false;
      currentSecretPassword = null;
      saveState();
    }
  });
  
  // Auto-lock after 5 minutes of inactivity (optional)
  var inactivityTimer;
  function resetInactivityTimer() {
    clearTimeout(inactivityTimer);
    inactivityTimer = setTimeout(function() {
      if (state.ui.secretUnlocked) {
        lockSecretNotes();
        alert("Secret notes locked due to inactivity.");
      }
    }, 5 * 60 * 1000); // 5 minutes
  }
  
  document.addEventListener("mousemove", resetInactivityTimer);
  document.addEventListener("keypress", resetInactivityTimer);
  resetInactivityTimer();
  }

  // ========== INIT ==========
  function init() {
    loadTheme();
    loadState();
    bindEvents();
    render();
    console.log("✅ TusharBoard ready!");
  }

  init();
})();
