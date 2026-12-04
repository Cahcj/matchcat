const API_ROOT = "https://api.ftcscout.org/rest/v1";
const TEAM_NUMBER = 7305;
const AUTO_FIELD_IMAGE_SRC = "auto-field.png";
const AUTO_STORAGE_KEY = "matchcat:auto-drawings:v1";
const CLOUD_CONFIG = window.MATCHCAT_CLOUD || {};
const CLOUD_SYNC_DEBOUNCE = 1100;
const CLOUD_SYNC_INTERVAL = 45000;
const DATA_CACHE_NAME = "matchcat-api-cache-v1";
const DATA_CACHE_META_KEY = "matchcat:data-cache-meta:v1";
const OFFLINE_REFRESH_DELAY = 900;
const AUTO_ROBOT_SIZE = 192;
const AUTO_ROBOT_HEIGHT = 192;
const AUTO_ROBOT_SPEED = 430;
const AUTO_FIELD_ROTATION = 0;
const AUTO_STARTER_LINE_LENGTH = 260;
const AUTO_SHOOT_PAUSE_MS = 1000;
const AUTO_ROBOTS = {
  one: {
    label: "7305",
    color: "#ff3fae",
    start: { x: 720, y: 1200 },
  },
};
const GAME_SEASONS = {
  2013: "2012-2013 Ring It Up!",
  2014: "2013-2014 Block Party!",
  2015: "2014-2015 Cascade Effect",
  2016: "2015-2016 FIRST RES-Q",
  2017: "2016-2017 Velocity Vortex",
  2018: "2017-2018 FIRST Relic Recovery",
  2019: "2018-2019 Rover Ruckus",
  2020: "2019-2020 SKYSTONE",
  2021: "2020-2021 Ultimate Goal",
  2022: "2021-2022 Freight Frenzy",
  2023: "2022-2023 POWERPLAY",
  2024: "2023-2024 CENTERSTAGE",
  2025: "2024-2025 INTO THE DEEP",
  2026: "2025-2026 DECODE",
  2027: "2026-2027 BIOBUZZ",
};

const state = {
  team: TEAM_NUMBER,
  year: 2027,
  teamInfo: null,
  participation: [],
  details: new Map(),
  events: new Map(),
  eventTeamReports: new Map(),
  eventTeamInsights: new Map(),
  teamEventStats: new Map(),
  teamEventRanks: new Map(),
  teamNames: new Map(),
  teamProfiles: new Map(),
  teamSeasonEventCache: new Map(),
  dataSource: navigator.onLine ? "live" : "offline",
  usedCachedData: false,
  lastSyncAt: "",
  reconnectTimer: null,
  loadController: null,
  loadId: 0,
  cloudSyncConfigured: false,
  cloudSyncAvailable: false,
  cloudSyncing: false,
  cloudSyncTimer: null,
  cloudSyncInterval: null,
  cloudPendingSaves: new Map(),
  eventFilter: "all",
  picksEventFilter: "all",
  rankingEventFilter: "",
  simEventFilter: "",
  simPartnerTeam: "",
  autoTool: "point",
  autoSelectedRobot: "one",
  autoDrawing: false,
  autoStrokes: [],
  autoCurrentStroke: null,
  autoSelectedPoint: null,
  autoDraggingPoint: false,
  autoDraggingStartRobot: null,
  autoRobotStarts: getDefaultAutoRobotStarts(),
  autoRobotPlaying: false,
  autoRobotDistances: {
    one: 0,
    two: 0,
  },
  autoRobotFrame: null,
  autoRobotLastTime: 0,
  autoShootPauseUntil: 0,
  autoPausedShootPoints: new Set(),
  autoTeamKey: "",
  autoTeamLabel: "",
  autoGameKey: "",
  autoName: "Default auto",
  autoGameLabel: "",
  autoAddedDate: "",
  autoMotorRpm: "312rpm",
  autoRobotPhoto: "",
  autoNotes: "",
  autoAutoNotes: "",
  autoBallType: "",
  teamSearchQuery: "",
  selectedTeam: null,
};

const autoFieldImage = new Image();
autoFieldImage.src = AUTO_FIELD_IMAGE_SRC;
autoFieldImage.addEventListener("load", () => {
  renderAutoCanvas();
});

const els = {
  form: document.querySelector("#tracker-form"),
  yearInput: document.querySelector("#year-input"),
  eventFilter: document.querySelector("#event-filter"),
  picksEventFilter: document.querySelector("#picks-event-filter"),
  status: document.querySelector("#status"),
  teamTitle: document.querySelector("#team-title"),
  teamName: document.querySelector("#team-name"),
  teamLocation: document.querySelector("#team-location"),
  clagueRating: document.querySelector("#clague-rating"),
  matchCount: document.querySelector("#match-count"),
  eventCount: document.querySelector("#event-count"),
  recordCount: document.querySelector("#record-count"),
  avgScore: document.querySelector("#avg-score"),
  latestMatch: document.querySelector("#latest-match"),
  latestEvent: document.querySelector("#latest-event"),
  dataStatus: document.querySelector("#data-status"),
  upcomingCard: document.querySelector("#upcoming-card"),
  matchBody: document.querySelector("#match-body"),
  picksList: document.querySelector("#picks-list"),
  picksStatus: document.querySelector("#picks-status"),
  picksMenu: document.querySelector("#picks-menu"),
  picksOpen: document.querySelector("#picks-open"),
  picksClose: document.querySelector("#picks-close"),
  picksBackdrop: document.querySelector("#picks-backdrop"),
  rankingEventFilter: document.querySelector("#ranking-event-filter"),
  rankingList: document.querySelector("#ranking-list"),
  rankingStatus: document.querySelector("#ranking-status"),
  rankingMenu: document.querySelector("#ranking-menu"),
  rankingOpen: document.querySelector("#ranking-open"),
  rankingClose: document.querySelector("#ranking-close"),
  rankingBackdrop: document.querySelector("#ranking-backdrop"),
  simEventFilter: document.querySelector("#sim-event-filter"),
  simPartnerFilter: document.querySelector("#sim-partner-filter"),
  simList: document.querySelector("#sim-list"),
  simStatus: document.querySelector("#sim-status"),
  simMenu: document.querySelector("#sim-menu"),
  simOpen: document.querySelector("#sim-open"),
  simClose: document.querySelector("#sim-close"),
  simBackdrop: document.querySelector("#sim-backdrop"),
  autoTeamMenu: document.querySelector("#auto-team-menu"),
  autoTeamForm: document.querySelector("#auto-team-form"),
  autoTeamInput: document.querySelector("#auto-team-input"),
  autoGameInput: document.querySelector("#auto-game-input"),
  autoDateInput: document.querySelector("#auto-date-input"),
  autoRpmInput: document.querySelector("#auto-rpm-input"),
  autoPhotoInput: document.querySelector("#auto-photo-input"),
  autoPhotoPreview: document.querySelector("#auto-photo-preview"),
  autoPhotoImg: document.querySelector("#auto-photo-img"),
  autoPhotoClear: document.querySelector("#auto-photo-clear"),
  autoNotesInput: document.querySelector("#auto-notes-input"),
  autoAutoNotesInput: document.querySelector("#auto-auto-notes-input"),
  autoBallInput: document.querySelector("#auto-ball-input"),
  autoTeamTest: document.querySelector("#auto-team-test"),
  autoTeamStatus: document.querySelector("#auto-team-status"),
  autoMenu: document.querySelector("#auto-menu"),
  autoOpen: document.querySelector("#auto-open"),
  autoClose: document.querySelector("#auto-close"),
  autoChangeTeam: document.querySelector("#auto-change-team"),
  autoBackdrop: document.querySelector("#auto-backdrop"),
  autoCurrentTeam: document.querySelector("#auto-current-team"),
  autoMenuPhoto: document.querySelector("#auto-menu-photo"),
  autoMenuPhotoImg: document.querySelector("#auto-menu-photo-img"),
  autoCanvas: document.querySelector("#auto-canvas"),
  autoErase: document.querySelector("#auto-erase"),
  autoShoot: document.querySelector("#auto-shoot"),
  autoConnect: document.querySelector("#auto-connect"),
  autoPlay: document.querySelector("#auto-play"),
  autoStop: document.querySelector("#auto-stop"),
  autoUndo: document.querySelector("#auto-undo"),
  autoClear: document.querySelector("#auto-clear"),
  autoColor: document.querySelector("#auto-color"),
  autoSize: document.querySelector("#auto-size"),
  autoSave: document.querySelector("#auto-save"),
  autoSaveStatus: document.querySelector("#auto-save-status"),
  autoCloudStatus: document.querySelector("#auto-cloud-status"),
  autoDownload: document.querySelector("#auto-download"),
  sidebarToggle: document.querySelector("#sidebar-toggle"),
  sidebarBackdrop: document.querySelector("#sidebar-backdrop"),
  teamDetailPanel: document.querySelector("#team-detail-panel"),
  teamDetailTitle: document.querySelector("#team-detail-title"),
  teamDetailBody: document.querySelector("#team-detail-body"),
  teamDetailClose: document.querySelector("#team-detail-close"),
  teamSearchInput: document.querySelector("#team-search-input"),
  teamSearchResults: document.querySelector("#team-search-results"),
};

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  refreshSelectedYear();
});

registerServiceWorker();
setupConnectivityListeners();
setupCloudSync();

els.yearInput.addEventListener("change", () => {
  refreshSelectedYear();
});

function refreshSelectedYear() {
  const nextYear = Number.parseInt(els.yearInput.value, 10);

  if (!Number.isFinite(nextYear)) {
    setStatus("Choose a valid game year.");
    return;
  }

  state.team = TEAM_NUMBER;
  state.year = nextYear;
  loadTracker();
}

els.eventFilter.addEventListener("change", () => {
  state.eventFilter = els.eventFilter.value;
  render();
});

els.picksEventFilter.addEventListener("change", () => {
  state.picksEventFilter = els.picksEventFilter.value;
  renderPicks();
});

els.rankingEventFilter.addEventListener("change", () => {
  state.rankingEventFilter = els.rankingEventFilter.value;
  renderRanking();
});

els.simEventFilter.addEventListener("change", () => {
  state.simEventFilter = els.simEventFilter.value;
  populateSimulatorPartnerFilter();
  renderAllianceSimulator();
});

els.simPartnerFilter.addEventListener("change", () => {
  state.simPartnerTeam = els.simPartnerFilter.value;
  renderAllianceSimulator();
});

els.teamDetailClose.addEventListener("click", () => {
  state.selectedTeam = null;
  renderTeamDetail();
});

els.teamSearchInput.addEventListener("input", () => {
  state.teamSearchQuery = els.teamSearchInput.value.trim();
  renderTeamSearch();
});

els.sidebarToggle.addEventListener("click", () => {
  const isOpen = document.body.classList.toggle("sidebar-open");
  els.sidebarToggle.setAttribute("aria-expanded", String(isOpen));
  els.sidebarBackdrop.hidden = !isOpen;
  syncModalState();
});

els.sidebarBackdrop.addEventListener("click", closeSidebar);
els.picksOpen.addEventListener("click", (event) => {
  event.preventDefault();
  openPicksMenu();
});
els.picksClose.addEventListener("click", closePicksMenu);
els.picksBackdrop.addEventListener("click", closePicksMenu);
els.rankingOpen.addEventListener("click", (event) => {
  event.preventDefault();
  openRankingMenu();
});
els.rankingClose.addEventListener("click", closeRankingMenu);
els.rankingBackdrop.addEventListener("click", closeRankingMenu);
els.simOpen.addEventListener("click", (event) => {
  event.preventDefault();
  openSimulatorMenu();
});
els.simClose.addEventListener("click", closeSimulatorMenu);
els.simBackdrop.addEventListener("click", closeSimulatorMenu);
els.autoOpen.addEventListener("click", (event) => {
  event.preventDefault();
  openAutoTeamMenu();
});
els.autoClose.addEventListener("click", closeAutoMenu);
document.querySelector("#auto-new").addEventListener("click", createNewAutoRoutine);
document.querySelector("#auto-routine").addEventListener("change", (event) => {
  const nextKey = event.target.value;
  saveAutoDrawing({ silent: true });
  openSavedAuto(state.autoTeamKey, nextKey);
});
els.autoChangeTeam.addEventListener("click", openAutoTeamMenu);
els.autoBackdrop.addEventListener("click", () => {
  if (!els.autoTeamMenu.hidden) {
    closeAutoTeamMenu();
    return;
  }

  closeAutoMenu();
});
els.autoTeamForm.addEventListener("submit", (event) => {
  event.preventDefault();
  startAutoForTypedTeam();
});
els.autoTeamInput.addEventListener("input", syncAutoPromptPhoto);
els.autoGameInput.addEventListener("change", syncAutoPromptPhoto);
els.autoNotesInput.addEventListener("input", handleAutoNotesInput);
els.autoAutoNotesInput.addEventListener("input", handleAutoNotesInput);
els.autoBallInput.addEventListener("change", () => {
  state.autoBallType = els.autoBallInput.value;
  handleAutoNotesInput();
});
els.autoTeamTest.addEventListener("click", () => {
  els.autoTeamInput.value = "Test Team";
  syncAutoPromptPhoto();
  startAutoForTypedTeam();
});
els.autoPhotoInput.addEventListener("change", handleAutoPhotoInput);
els.autoPhotoClear.addEventListener("click", clearAutoPhoto);
els.autoErase.addEventListener("click", addNextAutoControlPoint);
els.autoShoot.addEventListener("click", toggleSelectedAutoShoot);
els.autoConnect.addEventListener("click", createPathToLastPoint);
els.autoPlay.addEventListener("click", playAutoPath);
els.autoStop.addEventListener("click", removeSelectedAutoPoint);
els.autoUndo.addEventListener("click", undoAutoStroke);
els.autoClear.addEventListener("click", clearAutoCanvas);
els.autoSave.addEventListener("click", () => saveAutoDrawing());
els.autoDownload.addEventListener("click", downloadAutoCanvas);
els.autoCanvas.addEventListener("pointerdown", startAutoPointDrag);
document.querySelector("#auto-scroll").addEventListener("click", (event) => {
  endAutoPointDrag();
  const scrolling = els.autoCanvas.classList.toggle("is-scroll-mode");
  event.currentTarget.setAttribute("aria-pressed", String(scrolling));
  event.currentTarget.classList.toggle("is-active", scrolling);
  event.currentTarget.textContent = scrolling ? "Draw" : "Scroll";
});
els.autoCanvas.addEventListener("pointermove", continueAutoPointDrag);
els.autoCanvas.addEventListener("pointerup", endAutoPointDrag);
els.autoCanvas.addEventListener("pointercancel", endAutoPointDrag);
els.autoCanvas.addEventListener("pointerleave", endAutoPointDrag);

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js")
      .then((registration) => {
        registration.update?.();
      })
      .catch((error) => {
        console.warn("MatchCat offline worker could not register.", error);
      });
  });
}

function setupConnectivityListeners() {
  updateDataStatus(navigator.onLine ? "Checking live data..." : "Offline mode: using saved MatchCat data when available.");

  window.addEventListener("online", () => {
    state.dataSource = "live";
    updateDataStatus("Back online. Refreshing FTCScout and Orange Alliance data...");
    flushCloudAutoSaves();
    syncAutoStorageFromCloud({ silent: true });
    window.clearTimeout(state.reconnectTimer);
    state.reconnectTimer = window.setTimeout(() => {
      loadTracker();
    }, OFFLINE_REFRESH_DELAY);
  });

  window.addEventListener("offline", () => {
    state.dataSource = "offline";
    updateDataStatus("Offline mode: MatchCat will use saved FTCScout and Orange Alliance data.");
  });
}

function setupCloudSync() {
  state.cloudSyncConfigured = true;
  state.cloudSyncAvailable = isCloudSyncConfigured();
  updateAutoCloudStatus();

  if (!state.cloudSyncAvailable) return;

  syncAutoStorageFromCloud({ silent: true });
  window.clearInterval(state.cloudSyncInterval);
  state.cloudSyncInterval = window.setInterval(() => {
    if (navigator.onLine) {
      flushCloudAutoSaves();
      syncAutoStorageFromCloud({ silent: true });
    }
  }, CLOUD_SYNC_INTERVAL);
}

function isCloudSyncConfigured() {
  return CLOUD_CONFIG.provider === "supabase" &&
    Boolean(String(CLOUD_CONFIG.supabaseUrl || "").trim()) &&
    Boolean(String(CLOUD_CONFIG.supabaseAnonKey || "").trim()) &&
    Boolean(String(CLOUD_CONFIG.table || "").trim());
}

document.querySelectorAll(".sidebar-link[href]").forEach((link) => {
  link.addEventListener("click", () => {
    setActiveSidebar(link);
    closePicksMenu();
    closeRankingMenu();
    closeSimulatorMenu();
    closeAutoMenu();
    closeSidebar();
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;

  closePicksMenu();
  closeRankingMenu();
  closeSimulatorMenu();
  closeAutoMenu();
  closeSidebar();
});

function closeSidebar() {
  document.body.classList.remove("sidebar-open");
  els.sidebarToggle.setAttribute("aria-expanded", "false");
  els.sidebarBackdrop.hidden = true;
  syncModalState();
}

function setActiveSidebar(activeItem) {
  document.querySelectorAll(".sidebar-link").forEach((item) => {
    item.classList.toggle("is-active", item === activeItem);
  });
}

function syncModalState() {
  const hasOverlay =
    document.body.classList.contains("picks-open") ||
    document.body.classList.contains("ranking-open") ||
    document.body.classList.contains("sim-open") ||
    document.body.classList.contains("auto-open") ||
    document.body.classList.contains("sidebar-open");

  document.body.classList.toggle("modal-open", hasOverlay);
}

function openPicksMenu() {
  setActiveSidebar(els.picksOpen);
  closeSidebar();
  closeRankingMenu();
  closeSimulatorMenu();
  closeAutoMenu();
  document.body.classList.add("picks-open");
  els.picksMenu.hidden = false;
  els.picksMenu.removeAttribute("hidden");
  els.picksBackdrop.hidden = false;
  els.picksBackdrop.removeAttribute("hidden");
  syncModalState();
}

function closePicksMenu() {
  document.body.classList.remove("picks-open");
  els.picksMenu.hidden = true;
  els.picksBackdrop.hidden = true;
  syncModalState();
}

function openRankingMenu() {
  setActiveSidebar(els.rankingOpen);
  closeSidebar();
  closePicksMenu();
  closeSimulatorMenu();
  closeAutoMenu();

  if (!state.rankingEventFilter) {
    state.rankingEventFilter = getDefaultRankingEventKey();
    els.rankingEventFilter.value = state.rankingEventFilter;
  }

  document.body.classList.add("ranking-open");
  els.rankingMenu.hidden = false;
  els.rankingMenu.removeAttribute("hidden");
  els.rankingBackdrop.hidden = false;
  els.rankingBackdrop.removeAttribute("hidden");
  renderRanking();
  syncModalState();
}

function closeRankingMenu() {
  document.body.classList.remove("ranking-open");
  els.rankingMenu.hidden = true;
  els.rankingBackdrop.hidden = true;
  syncModalState();
}

function openSimulatorMenu() {
  setActiveSidebar(els.simOpen);
  closeSidebar();
  closePicksMenu();
  closeRankingMenu();
  closeAutoMenu();

  if (!state.simEventFilter) {
    state.simEventFilter = getDefaultSimulatorEventKey();
    els.simEventFilter.value = state.simEventFilter;
    populateSimulatorPartnerFilter();
  }

  document.body.classList.add("sim-open");
  els.simMenu.hidden = false;
  els.simMenu.removeAttribute("hidden");
  els.simBackdrop.hidden = false;
  els.simBackdrop.removeAttribute("hidden");
  renderAllianceSimulator();
  syncModalState();
}

function closeSimulatorMenu() {
  document.body.classList.remove("sim-open");
  els.simMenu.hidden = true;
  els.simBackdrop.hidden = true;
  syncModalState();
}

function openAutoMenu() {
  setActiveSidebar(els.autoOpen);
  closeSidebar();
  closePicksMenu();
  closeRankingMenu();
  closeSimulatorMenu();
  closeAutoTeamMenu();
  document.body.classList.add("auto-open");
  els.autoMenu.hidden = false;
  els.autoMenu.removeAttribute("hidden");
  els.autoTeamMenu.hidden = true;
  els.autoBackdrop.hidden = false;
  els.autoBackdrop.removeAttribute("hidden");
  renderAutoCanvas();
  updateAutoCloudStatus();
  syncModalState();
}

function openAutoTeamMenu() {
  setActiveSidebar(els.autoOpen);
  closeSidebar();
  closePicksMenu();
  closeRankingMenu();
  closeSimulatorMenu();
  stopAutoPath();
  document.body.classList.add("auto-open");
  els.autoMenu.hidden = true;
  els.autoTeamMenu.hidden = false;
  els.autoTeamMenu.removeAttribute("hidden");
  els.autoBackdrop.hidden = false;
  els.autoBackdrop.removeAttribute("hidden");
  els.autoTeamInput.value = state.autoTeamLabel;
  renderAutoGameOptions();
  els.autoGameInput.value = (state.autoGameKey || getDefaultAutoGameKey()).split("~")[0];
  els.autoDateInput.value = state.autoAddedDate || getTodayDateString();
  els.autoRpmInput.value = state.autoMotorRpm || "312rpm";
  els.autoPhotoInput.value = "";
  syncAutoPromptDetails();
  els.autoTeamStatus.textContent = getAutoTeamPromptStatus();
  updateAutoCloudStatus();
  syncAutoStorageFromCloud({ silent: true });
  setTimeout(() => els.autoTeamInput.focus(), 0);
  syncModalState();
}

function closeAutoTeamMenu() {
  els.autoTeamMenu.hidden = true;
  if (els.autoMenu.hidden) {
    document.body.classList.remove("auto-open");
    els.autoBackdrop.hidden = true;
  }
  syncModalState();
}

function closeAutoMenu() {
  endAutoPointDrag();
  saveAutoDrawing({ silent: true });
  document.body.classList.remove("auto-open");
  els.autoMenu.hidden = true;
  els.autoTeamMenu.hidden = true;
  els.autoBackdrop.hidden = true;
  syncModalState();
}

function startAutoForTypedTeam() {
  const label = els.autoTeamInput.value.trim();
  const key = getAutoTeamKey(label);
  const gameKey = els.autoGameInput.value || getDefaultAutoGameKey();
  const addedDate = els.autoDateInput.value || getTodayDateString();
  const motorRpm = els.autoRpmInput.value || "312rpm";
  const notes = "";

  if (!label) {
    els.autoTeamStatus.textContent = "Type a team number or team name first.";
    return;
  }

  if (!key) {
    els.autoTeamStatus.textContent = "Use at least one letter or number for the team.";
    return;
  }

  loadAutoDrawingForTeam(label, gameKey, addedDate, motorRpm, state.autoRobotPhoto, notes);
  openAutoMenu();
}

function handleAutoNotesInput() {
  state.autoNotes = els.autoNotesInput.value;
  state.autoAutoNotes = els.autoAutoNotesInput.value;
  if (state.autoTeamKey) {
    saveAutoDrawing({ silent: true });
    els.autoSaveStatus.textContent = `Notes saved for ${state.autoTeamLabel}.`;
  }
}

async function handleAutoPhotoInput(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  try {
    state.autoRobotPhoto = await readAutoPhoto(file);
    renderAutoPhotoPreview();
    const promptTeamKey = getAutoTeamKey(els.autoTeamInput.value);
    const promptGameKey = els.autoGameInput.value || getDefaultAutoGameKey();
    const canSaveNow = state.autoTeamKey && promptTeamKey === state.autoTeamKey && promptGameKey === state.autoGameKey;

    if (canSaveNow) {
      saveAutoDrawing({ silent: true });
      els.autoSaveStatus.textContent = `Robot picture saved for ${state.autoTeamLabel}.`;
    }

    els.autoTeamStatus.textContent = canSaveNow
      ? `Robot picture saved for ${state.autoTeamLabel}.`
      : "Robot picture ready to save with this auto.";
  } catch (error) {
    els.autoTeamStatus.textContent = "That picture could not be saved. Try a smaller photo.";
  }
}

function clearAutoPhoto() {
  state.autoRobotPhoto = "";
  els.autoPhotoInput.value = "";
  renderAutoPhotoPreview();
  const promptTeamKey = getAutoTeamKey(els.autoTeamInput.value);
  const promptGameKey = els.autoGameInput.value || getDefaultAutoGameKey();

  if (state.autoTeamKey && promptTeamKey === state.autoTeamKey && promptGameKey === state.autoGameKey) {
    saveAutoDrawing({ silent: true });
  }

  els.autoTeamStatus.textContent = "Robot picture removed.";
}

function syncAutoPromptPhoto() {
  syncAutoPromptDetails();
}

function syncAutoPromptDetails() {
  const promptTeamKey = getAutoTeamKey(els.autoTeamInput.value);
  const promptGameKey = els.autoGameInput.value || getDefaultAutoGameKey();
  const savedAuto = getAutoStorage()[promptTeamKey]?.autos?.[promptGameKey];
  state.autoRobotPhoto = safeAutoPhotoSrc(savedAuto?.robotPhoto);
  state.autoNotes = savedAuto?.notes || "";
  state.autoAutoNotes = savedAuto?.autoNotes || "";
  els.autoAutoNotesInput.value = state.autoAutoNotes;
  els.autoNotesInput.value = state.autoNotes;
  state.autoBallType = savedAuto?.ballType || "";
  els.autoBallInput.value = state.autoBallType;
  renderAutoPhotoPreview();
}

function readAutoPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.addEventListener("error", () => reject(new Error("Photo read failed.")));
    reader.addEventListener("load", () => {
      const image = new Image();

      image.addEventListener("error", () => reject(new Error("Photo decode failed.")));
      image.addEventListener("load", () => {
        const maxSize = 900;
        const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      });

      image.src = reader.result;
    });

    reader.readAsDataURL(file);
  });
}

function safeAutoPhotoSrc(src) {
  return typeof src === "string" && src.startsWith("data:image/") ? src : "";
}

function renderAutoPhotoPreview() {
  const src = safeAutoPhotoSrc(state.autoRobotPhoto);

  els.autoPhotoPreview.hidden = !src;
  els.autoPhotoImg.src = src;
  els.autoMenuPhoto.hidden = !src;
  els.autoMenuPhotoImg.src = src;
}

function updateAutoHeader() {
  els.autoAutoNotesInput.value = state.autoAutoNotes;
  const routines = getAutoStorage()[state.autoTeamKey]?.autos || {};
  const season = state.autoGameKey.split("~")[0];
  const entries = Object.entries(routines).filter(([key]) => key.split("~")[0] === season);
  if (!routines[state.autoGameKey]) entries.push([state.autoGameKey, { autoName: state.autoName }]);
  document.querySelector("#auto-routine").innerHTML = entries.map(([key, record]) =>
    `<option value="${escapeHtml(key)}"${key === state.autoGameKey ? " selected" : ""}>${escapeHtml(record.autoName || "Default auto")}</option>`
  ).join("");
  els.autoNotesInput.value = state.autoNotes;
  els.autoBallInput.value = state.autoBallType;
  els.autoCurrentTeam.textContent = `Team: ${state.autoTeamLabel} | ${state.autoGameLabel} | ${state.autoAddedDate} | ${state.autoMotorRpm}`;
  renderAutoPhotoPreview();
}

function setAutoTool(tool) {
  state.autoTool = tool;
  els.autoErase.classList.toggle("is-active", tool === "point");
}

function setAutoRobot(robotId) {
  const nextRobotId = AUTO_ROBOTS[robotId] ? robotId : "one";
  state.autoSelectedRobot = nextRobotId;
  state.autoSelectedPoint = null;
  els.autoColor.value = AUTO_ROBOTS[nextRobotId].color;
  renderAutoCanvas();
}

function startNewAutoPath() {
  stopAutoPath();
  const stroke = {
    tool: "draw",
    mode: "path",
    robot: state.autoSelectedRobot,
    color: els.autoColor.value,
    size: Number(els.autoSize.value),
    points: [],
  };
  state.autoStrokes.push(stroke);
  state.autoSelectedPoint = {
    strokeIndex: state.autoStrokes.length - 1,
    pointIndex: -1,
  };
  setAutoTool("path");
  els.autoSaveStatus.textContent = `New ${AUTO_ROBOTS[state.autoSelectedRobot].label} path started. Click the field to add points.`;
  saveAutoDrawing({ silent: true });
  renderAutoCanvas();
}

function createPathToLastPoint() {
  stopAutoPath();
  const sourcePoint = getSelectedAutoPoint() ?? getLastAutoPointForRobot(state.autoSelectedRobot);

  if (!sourcePoint) {
    startNewAutoPath();
    els.autoSaveStatus.textContent = "Click the field to place the first point.";
    return;
  }

  const stroke = {
    tool: "draw",
    mode: "path",
    robot: state.autoSelectedRobot,
    color: els.autoColor.value,
    size: Number(els.autoSize.value),
    points: [{ x: sourcePoint.x, y: sourcePoint.y }],
  };
  state.autoStrokes.push(stroke);
  state.autoSelectedPoint = {
    strokeIndex: state.autoStrokes.length - 1,
    pointIndex: 0,
  };
  setAutoTool("path");
  els.autoSaveStatus.textContent = "Path started from the selected point. Drag from it to create the next line.";
  saveAutoDrawing({ silent: true });
  renderAutoCanvas();
}

function getSelectedAutoPoint() {
  if (!state.autoSelectedPoint) return null;

  const point = state.autoStrokes[state.autoSelectedPoint.strokeIndex]?.points?.[state.autoSelectedPoint.pointIndex];
  return point ? { x: point.x, y: point.y } : null;
}

function getLastAutoPointForRobot(robotId) {
  const stroke = [...state.autoStrokes].reverse().find((entry) =>
    isEditableAutoPath(entry) &&
    (entry.robot || "one") === robotId &&
    entry.points.length,
  );
  const point = stroke?.points?.[stroke.points.length - 1];
  return point ? { x: point.x, y: point.y } : null;
}

function startAutoPointDrag(event) {
  if (els.autoCanvas.classList.contains("is-scroll-mode")) return;
  event.preventDefault();
  stopAutoPath();
  const point = getAutoCanvasPoint(event);
  const hitRobotStart = findAutoRobotStart(point);

  if (hitRobotStart) {
    state.autoSelectedRobot = hitRobotStart;
    state.autoDraggingStartRobot = hitRobotStart;
    state.autoSelectedPoint = null;
    state.autoDraggingPoint = false;
    els.autoColor.value = AUTO_ROBOTS[hitRobotStart].color;
    els.autoCanvas.setPointerCapture(event.pointerId);
    renderAutoCanvas();
    return;
  }

  const hitPoint = findAutoPoint(point);

  if (hitPoint) {
    state.autoSelectedPoint = hitPoint;
    state.autoDraggingPoint = true;
  } else {
    state.autoSelectedPoint = null;
    state.autoDraggingPoint = false;
  }

  els.autoCanvas.setPointerCapture(event.pointerId);
  renderAutoCanvas();
}

function continueAutoPointDrag(event) {
  if (state.autoDraggingStartRobot) {
    event.preventDefault();
    const point = clampAutoPoint(getAutoCanvasPoint(event));
    state.autoRobotStarts[state.autoDraggingStartRobot] = point;
    resetAutoRobotDistances();
    renderAutoCanvas();
    return;
  }

  if (!state.autoSelectedPoint) return;

  event.preventDefault();

  if (!state.autoDraggingPoint) return;

  const stroke = state.autoStrokes[state.autoSelectedPoint.strokeIndex];
  const point = stroke?.points?.[state.autoSelectedPoint.pointIndex];

  if (!point) return;

  const nextPoint = getAutoCanvasPoint(event);
  point.x = nextPoint.x;
  point.y = nextPoint.y;
  renderAutoCanvas();
}

function endAutoPointDrag() {
  if (state.autoDraggingStartRobot) {
    state.autoDraggingStartRobot = null;
    saveAutoDrawing({ silent: true });
    renderAutoCanvas();
    return;
  }

  if (!state.autoDraggingPoint) {
    renderAutoCanvas();
    return;
  }

  state.autoDraggingPoint = false;
  saveAutoDrawing({ silent: true });
  renderAutoCanvas();
}

function undoAutoStroke() {
  stopAutoPath();
  const activePath = getActiveAutoPath(false);

  if (activePath?.points?.length) {
    activePath.points.pop();
    if (!activePath.points.length) {
      removeEmptyAutoPaths();
      state.autoSelectedPoint = null;
    } else {
      state.autoSelectedPoint = {
        strokeIndex: state.autoStrokes.indexOf(activePath),
        pointIndex: activePath.points.length - 1,
      };
    }
  } else {
    state.autoStrokes.pop();
    state.autoSelectedPoint = null;
  }

  resetAutoRobotDistances();
  saveAutoDrawing({ silent: true });
  renderAutoCanvas();
}

function clearAutoCanvas() {
  stopAutoPath();
  state.autoCurrentStroke = null;
  state.autoSelectedPoint = null;
  state.autoDraggingPoint = false;
  state.autoDraggingStartRobot = null;
  state.autoDrawing = false;
  state.autoRobotStarts = getDefaultAutoRobotStarts();
  state.autoStrokes = createStarterAutoStrokes();
  state.autoSelectedPoint = { strokeIndex: 0, pointIndex: 0 };
  resetAutoRobotDistances();
  saveAutoDrawing({ silent: true });
  renderAutoCanvas();
}

function addNextAutoControlPoint() {
  stopAutoPath();
  const stroke = getActiveAutoPath(true);
  const basePoint = getSelectedAutoPoint() ||
    (stroke?.points?.length ? stroke.points[stroke.points.length - 1] : null) ||
    state.autoRobotStarts[state.autoSelectedRobot] ||
    AUTO_ROBOTS[state.autoSelectedRobot].start;
  const point = getNextAutoPointPosition(basePoint);

  addAutoControlPoint(point);
  state.autoDraggingPoint = false;
  els.autoSaveStatus.textContent = "Control point added. Drag the point to move the line.";
  resetAutoRobotDistances();
  saveAutoDrawing({ silent: true });
  renderAutoCanvas();
}

function toggleSelectedAutoShoot() {
  const point = getMutableSelectedAutoPoint();

  if (!point) {
    els.autoSaveStatus.textContent = "Select a control point before adding a shot.";
    return;
  }

  point.shoot = !point.shoot;
  els.autoShoot.classList.toggle("is-active", Boolean(point.shoot));
  els.autoSaveStatus.textContent = point.shoot
    ? "Shoot added. Playback will pause here for 1 second."
    : "Shoot removed from this control point.";
  saveAutoDrawing({ silent: true });
  renderAutoCanvas();
}

function getMutableSelectedAutoPoint() {
  if (!state.autoSelectedPoint) return null;
  return state.autoStrokes[state.autoSelectedPoint.strokeIndex]?.points?.[state.autoSelectedPoint.pointIndex] || null;
}

function getNextAutoPointPosition(basePoint) {
  const canvas = els.autoCanvas;
  const offset = AUTO_STARTER_LINE_LENGTH * 0.75;
  const margin = AUTO_ROBOT_HEIGHT / 2;
  const canMoveUp = basePoint.y - offset >= margin;
  const canMoveRight = basePoint.x + offset <= canvas.width - margin;
  const canMoveLeft = basePoint.x - offset >= margin;

  if (canMoveUp) {
    return { x: basePoint.x, y: basePoint.y - offset };
  }

  if (canMoveRight) {
    return { x: basePoint.x + offset, y: basePoint.y };
  }

  if (canMoveLeft) {
    return { x: basePoint.x - offset, y: basePoint.y };
  }

  return { x: basePoint.x, y: Math.min(canvas.height - margin, basePoint.y + offset) };
}

function addAutoControlPoint(point) {
  const stroke = getActiveAutoPath(true);
  const strokeIndex = state.autoStrokes.indexOf(stroke);
  const insertAfter = state.autoSelectedPoint?.strokeIndex === strokeIndex
    ? state.autoSelectedPoint.pointIndex
    : stroke.points.length - 1;
  const pointIndex = Math.max(0, insertAfter + 1);

  stroke.color = els.autoColor.value;
  stroke.size = Number(els.autoSize.value);
  stroke.points.splice(pointIndex, 0, point);
  state.autoSelectedPoint = { strokeIndex, pointIndex };
  setAutoTool("point");
  saveAutoDrawing({ silent: true });
}

function removeSelectedAutoPoint() {
  stopAutoPath();

  if (!state.autoSelectedPoint) {
    const activePath = getActiveAutoPath(false);
    if (activePath?.points?.length) {
      state.autoSelectedPoint = {
        strokeIndex: state.autoStrokes.indexOf(activePath),
        pointIndex: activePath.points.length - 1,
      };
    }
  }

  if (!state.autoSelectedPoint) {
    els.autoSaveStatus.textContent = "Select a control point to remove.";
    return;
  }

  const stroke = state.autoStrokes[state.autoSelectedPoint.strokeIndex];
  if (!stroke?.points?.[state.autoSelectedPoint.pointIndex]) return;

  stroke.points.splice(state.autoSelectedPoint.pointIndex, 1);
  if (!stroke.points.length) {
    state.autoStrokes.splice(state.autoSelectedPoint.strokeIndex, 1);
    state.autoSelectedPoint = null;
  } else {
    state.autoSelectedPoint.pointIndex = Math.min(state.autoSelectedPoint.pointIndex, stroke.points.length - 1);
  }

  resetAutoRobotDistances();
  saveAutoDrawing({ silent: true });
  renderAutoCanvas();
}

function getActiveAutoPath(createIfMissing = false) {
  const selectedStroke = state.autoSelectedPoint
    ? state.autoStrokes[state.autoSelectedPoint.strokeIndex]
    : null;

  if (isEditableAutoPath(selectedStroke) && (selectedStroke.robot || "one") === state.autoSelectedRobot) {
    return selectedStroke;
  }

  const existing = [...state.autoStrokes].reverse().find((stroke) =>
    isEditableAutoPath(stroke) && (stroke.robot || "one") === state.autoSelectedRobot,
  );

  if (existing || !createIfMissing) return existing;

  startNewAutoPath();
  return state.autoStrokes[state.autoStrokes.length - 1];
}

function isEditableAutoPath(stroke) {
  return stroke && stroke.tool !== "erase" && Array.isArray(stroke.points);
}

function removeEmptyAutoPaths() {
  state.autoStrokes = state.autoStrokes.filter((stroke) => !isEditableAutoPath(stroke) || stroke.points.length);
}

function getDefaultAutoRobotStarts() {
  return Object.fromEntries(
    Object.entries(AUTO_ROBOTS).map(([robotId, robot]) => [
      robotId,
      { x: robot.start.x, y: robot.start.y },
    ]),
  );
}

function createStarterAutoStrokes() {
  const robotId = "one";
  const start = state.autoRobotStarts?.[robotId] || AUTO_ROBOTS[robotId].start;
  const margin = AUTO_ROBOT_HEIGHT / 2;
  const point = {
    x: start.x,
    y: Math.max(margin, start.y - AUTO_STARTER_LINE_LENGTH),
  };

  return [{
    tool: "draw",
    mode: "path",
    robot: robotId,
    color: els.autoColor?.value || "#19c37d",
    size: Number(els.autoSize?.value) || 9,
    points: [point],
  }];
}

function normalizeAutoRobotStarts(starts) {
  const defaults = getDefaultAutoRobotStarts();

  Object.keys(AUTO_ROBOTS).forEach((robotId) => {
    const point = normalizeAutoPoint(starts?.[robotId]);
    if (point) {
      defaults[robotId] = clampAutoPoint(point);
    }
  });

  return defaults;
}

function clampAutoPoint(point) {
  const xMargin = AUTO_ROBOT_SIZE / 2;
  const yMargin = AUTO_ROBOT_HEIGHT / 2;

  return {
    x: Math.max(xMargin, Math.min(els.autoCanvas.width - xMargin, point.x)),
    y: Math.max(yMargin, Math.min(els.autoCanvas.height - yMargin, point.y)),
  };
}

function findAutoRobotStart(targetPoint) {
  const hitRadius = Math.max(AUTO_ROBOT_SIZE, AUTO_ROBOT_HEIGHT) * 0.68;
  let best = null;

  Object.keys(AUTO_ROBOTS).forEach((robotId) => {
    const point = state.autoRobotStarts[robotId];
    if (!point) return;

    const distance = Math.hypot(point.x - targetPoint.x, point.y - targetPoint.y);
    if (distance <= hitRadius && (!best || distance < best.distance)) {
      best = { robotId, distance };
    }
  });

  return best?.robotId || null;
}

function findAutoPoint(targetPoint) {
  const hitRadius = 34;
  let best = null;

  state.autoStrokes.forEach((stroke, strokeIndex) => {
    if (!isEditableAutoPath(stroke)) return;

    stroke.points.forEach((point, pointIndex) => {
      const distance = Math.hypot(point.x - targetPoint.x, point.y - targetPoint.y);
      if (distance <= hitRadius && (!best || distance < best.distance)) {
        best = {
          strokeIndex,
          pointIndex,
          distance,
        };
      }
    });
  });

  return best ? { strokeIndex: best.strokeIndex, pointIndex: best.pointIndex } : null;
}

function downloadAutoCanvas() {
  renderAutoCanvas();
  const link = document.createElement("a");
  const teamName = state.autoTeamKey || "team";
  link.download = `matchcat-scoutingform-${teamName}-${new Date().toISOString().slice(0, 10)}.png`;
  link.href = els.autoCanvas.toDataURL("image/png");
  link.click();
}

function getAutoStorage() {
  try {
    const rawStorage = JSON.parse(localStorage.getItem(AUTO_STORAGE_KEY)) || {};
    const storage = {};

    Object.entries(rawStorage).forEach(([teamKey, value]) => {
      storage[teamKey] = normalizeAutoTeamRecord(teamKey, value);
    });

    return storage;
  } catch (error) {
    return {};
  }
}

function setAutoStorage(storage) {
  localStorage.setItem(AUTO_STORAGE_KEY, JSON.stringify(storage));
}

function queueCloudAutoSave(teamKey, gameKey, teamRecord, autoRecord) {
  if (!state.cloudSyncAvailable || !teamKey || !gameKey || !teamRecord || !autoRecord) return;

  const row = makeCloudAutoRow(teamKey, gameKey, teamRecord, autoRecord);
  state.cloudPendingSaves.set(row.id, row);
  updateAutoCloudStatus("Cloud sync queued.");
  window.clearTimeout(state.cloudSyncTimer);
  state.cloudSyncTimer = window.setTimeout(flushCloudAutoSaves, CLOUD_SYNC_DEBOUNCE);
}

async function flushCloudAutoSaves() {
  if (!state.cloudSyncAvailable || !state.cloudPendingSaves.size) return;

  const rows = [...state.cloudPendingSaves.values()];
  state.cloudSyncing = true;
  updateAutoCloudStatus("Saving to shared MatchCat cloud...");

  try {
    await cloudRequest(`?on_conflict=id`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify(rows),
    });
    rows.forEach((row) => state.cloudPendingSaves.delete(row.id));
    updateAutoCloudStatus("Saved to shared cloud. Other phones can see it.");
  } catch (error) {
    console.warn("Could not sync ScoutingForm to cloud.", error);
    updateAutoCloudStatus("Saved on this phone. Cloud sync will retry when online.");
  } finally {
    state.cloudSyncing = false;
  }
}

async function syncAutoStorageFromCloud(options = {}) {
  if (!state.cloudSyncAvailable || state.cloudSyncing || !navigator.onLine) {
    updateAutoCloudStatus();
    return;
  }

  state.cloudSyncing = true;

  if (!options.silent) {
    updateAutoCloudStatus("Loading shared ScoutingForms...");
  }

  try {
    const rows = await cloudRequest("?select=*&order=updated_at.desc");
    const mergedCount = mergeCloudAutoRows(Array.isArray(rows) ? rows : []);
    updateAutoCloudStatus(mergedCount
      ? `Synced ${mergedCount} shared ScoutingForm${mergedCount === 1 ? "" : "s"}.`
      : "Cloud sync ready. No shared forms yet.");
    renderTeamDetail();
    renderTeamSearch();
  } catch (error) {
    console.warn("Could not load shared ScoutingForms.", error);
    updateAutoCloudStatus("Cloud sync is having trouble. Local saves still work.");
  } finally {
    state.cloudSyncing = false;
  }
}

async function deleteCloudAuto(teamKey, gameKey) {
  if (!state.cloudSyncAvailable || !teamKey || !gameKey) return;

  const id = getCloudAutoId(teamKey, gameKey);

  try {
    await cloudRequest(`?id=eq.${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { Prefer: "return=minimal" },
    });
    updateAutoCloudStatus("Deleted from shared cloud.");
  } catch (error) {
    console.warn("Could not delete shared ScoutingForm.", error);
    updateAutoCloudStatus("Deleted on this phone. Cloud delete needs a retry.");
  }
}

async function cloudRequest(query = "", options = {}) {
  const url = `${String(CLOUD_CONFIG.supabaseUrl).replace(/\/+$/, "")}/rest/v1/${encodeURIComponent(CLOUD_CONFIG.table)}${query}`;
  const headers = {
    apikey: CLOUD_CONFIG.supabaseAnonKey,
    Authorization: `Bearer ${CLOUD_CONFIG.supabaseAnonKey}`,
    ...options.headers,
  };
  const response = await fetch(url, { ...options, headers });

  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }

  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

function mergeCloudAutoRows(rows) {
  const storage = getAutoStorage();
  let mergedCount = 0;

  rows.forEach((row) => {
    const teamKey = getAutoTeamKey(row.team_key || "");
    const gameKey = String(row.game_key || "");

    if (!teamKey || !gameKey) return;

    storage[teamKey] = storage[teamKey] || {
      label: row.team_label || teamKey,
      updatedAt: "",
      autos: {},
    };

    const existing = storage[teamKey].autos?.[gameKey];
    const incomingUpdatedAt = row.updated_at || "";
    const existingUpdatedAt = existing?.updatedAt || "";

    if (existing && existingUpdatedAt > incomingUpdatedAt) return;

    storage[teamKey].label = row.team_label || storage[teamKey].label || teamKey;
    storage[teamKey].updatedAt = incomingUpdatedAt || storage[teamKey].updatedAt;
    storage[teamKey].autos[gameKey] = {
      gameKey,
      gameLabel: row.game_label || getAutoGameLabel(gameKey),
      addedDate: row.added_date || incomingUpdatedAt.slice(0, 10) || getTodayDateString(),
      motorRpm: row.motor_rpm || "312rpm",
      robotPhoto: safeAutoPhotoSrc(row.robot_photo),
      ...decodeCloudScoutingAnswers(row.notes),
      updatedAt: incomingUpdatedAt,
      strokes: Array.isArray(row.strokes) ? row.strokes : [],
    };
    mergedCount += 1;
  });

  if (mergedCount) {
    setAutoStorage(storage);
  }

  return mergedCount;
}

function makeCloudAutoRow(teamKey, gameKey, teamRecord, autoRecord) {
  return {
    id: getCloudAutoId(teamKey, gameKey),
    team_key: teamKey,
    game_key: gameKey,
    team_label: teamRecord.label || teamKey,
    game_label: autoRecord.gameLabel || getAutoGameLabel(gameKey),
    added_date: autoRecord.addedDate || getTodayDateString(),
    motor_rpm: autoRecord.motorRpm || "312rpm",
    robot_photo: safeAutoPhotoSrc(autoRecord.robotPhoto),
    notes: JSON.stringify({ matchcatAnswers: 1, notes: autoRecord.notes || "", autoNotes: autoRecord.autoNotes || "", ballType: autoRecord.ballType || "", autoName: autoRecord.autoName || "Default auto", robotStarts: autoRecord.robotStarts }),
    strokes: Array.isArray(autoRecord.strokes) ? autoRecord.strokes : [],
    updated_at: autoRecord.updatedAt || new Date().toISOString(),
  };
}

function getCloudAutoId(teamKey, gameKey) {
  return `${teamKey}__${gameKey}`;
}

function decodeCloudScoutingAnswers(value) {
  try {
    const answers = JSON.parse(value);
    if (answers?.matchcatAnswers === 1) {
      return {
        notes: typeof answers.notes === "string" ? answers.notes : "",
        autoNotes: typeof answers.autoNotes === "string" ? answers.autoNotes : "",
        ballType: typeof answers.ballType === "string" ? answers.ballType : "",
        autoName: typeof answers.autoName === "string" ? answers.autoName : "Default auto",
        robotStarts: normalizeAutoRobotStarts(answers.robotStarts),
      };
    }
  } catch { /* Older reports store plain notes. */ }
  return { notes: typeof value === "string" ? value : "", autoNotes: "", ballType: "" };
}

function updateAutoCloudStatus(message = "") {
  if (!els.autoCloudStatus) return;

  if (!state.cloudSyncAvailable) {
    els.autoCloudStatus.dataset.mode = "on";
    els.autoCloudStatus.textContent = message || "Cloud sync on. Waiting for shared cloud settings.";
    return;
  }

  if (!navigator.onLine) {
    els.autoCloudStatus.dataset.mode = "offline";
    els.autoCloudStatus.textContent = "Offline. Reports save here and sync when internet comes back.";
    return;
  }

  els.autoCloudStatus.dataset.mode = state.cloudSyncing ? "syncing" : "on";
  els.autoCloudStatus.textContent = message || "Cloud sync on. Reports are shared across devices.";
}

function getAutoTeamKey(label) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getAutoTeamPromptStatus() {
  const savedCount = Object.values(getAutoStorage()).reduce(
    (total, teamRecord) => total + Object.keys(teamRecord.autos || {}).length,
    0,
  );
  const syncLabel = "Shared cloud sync is on.";
  return savedCount
    ? `${savedCount} saved ScoutingForm${savedCount === 1 ? "" : "s"}. ${syncLabel}`
    : `No saved ScoutingForms yet. ${syncLabel}`;
}

function renderAutoGameOptions() {
  els.autoGameInput.innerHTML = Object.entries(GAME_SEASONS)
    .sort((a, b) => Number(b[0]) - Number(a[0]))
    .map(([year, seasonLabel]) => {
      const selected = String(year) === String(state.year) ? " selected" : "";
      return `<option value="${year}"${selected}>${escapeHtml(seasonLabel)}</option>`;
    })
    .join("");
}

function getDefaultAutoGameKey() {
  return String(state.year);
}

function getAutoGameLabel(gameKey) {
  return GAME_SEASONS[Number(String(gameKey).split("~")[0])] || gameKey || getSeasonLabel(state.year);
}

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function normalizeAutoTeamRecord(teamKey, record) {
  const fallbackLabel = record?.label || teamKey;

  if (record?.autos && typeof record.autos === "object") {
    const autos = {};

    Object.entries(record.autos).forEach(([gameKey, autoRecord]) => {
      autos[gameKey] = {
        ...autoRecord,
        robotPhoto: safeAutoPhotoSrc(autoRecord?.robotPhoto),
        notes: autoRecord?.notes || "",
        autoNotes: autoRecord?.autoNotes || "",
        robotStarts: normalizeAutoRobotStarts(autoRecord?.robotStarts),
        strokes: normalizeAutoStrokes(autoRecord?.strokes),
      };
    });

    return {
      label: fallbackLabel,
      updatedAt: record.updatedAt || "",
      autos,
    };
  }

  if (Array.isArray(record?.strokes)) {
    const gameKey = getDefaultAutoGameKey();
    return {
      label: fallbackLabel,
      updatedAt: record.updatedAt || "",
      autos: {
        [gameKey]: {
          gameKey,
          gameLabel: getAutoGameLabel(gameKey),
          addedDate: record.addedDate || record.updatedAt?.slice(0, 10) || getTodayDateString(),
          motorRpm: record.motorRpm || "312rpm",
          robotPhoto: safeAutoPhotoSrc(record.robotPhoto),
          notes: record.notes || "",
          robotStarts: normalizeAutoRobotStarts(record.robotStarts),
          updatedAt: record.updatedAt || "",
          strokes: normalizeAutoStrokes(record.strokes),
        },
      },
    };
  }

  return {
    label: fallbackLabel,
    updatedAt: "",
    autos: {},
  };
}

function normalizeAutoStrokes(strokes) {
  if (!Array.isArray(strokes)) return [];

  return strokes
    .map(normalizeAutoStroke)
    .filter(Boolean);
}

function normalizeAutoStroke(stroke) {
  if (!stroke || stroke.tool === "erase" || !Array.isArray(stroke.points)) return null;

  const points = stroke.points
    .map(normalizeAutoPoint)
    .filter(Boolean)
    .filter((point, index, list) => {
      if (index === 0) return true;
      const previous = list[index - 1];
      return Math.hypot(point.x - previous.x, point.y - previous.y) >= 2;
    });

  if (!points.length) return null;

  const isLegacyFreehand = stroke.mode !== "path";
  const linePoints = isLegacyFreehand && points.length > 1
    ? [points[0], points[points.length - 1]]
    : points;

  return {
    tool: "draw",
    mode: "path",
    robot: "one",
    color: typeof stroke.color === "string" ? stroke.color : AUTO_ROBOTS.one.color,
    size: Number.isFinite(Number(stroke.size)) ? Number(stroke.size) : 9,
    points: linePoints,
  };
}

function normalizeAutoPoint(point) {
  const x = Number(point?.x);
  const y = Number(point?.y);

  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;

  return {
    x,
    y,
    shoot: Boolean(point?.shoot),
  };
}

function loadAutoDrawingForTeam(
  label,
  gameKey = getDefaultAutoGameKey(),
  addedDate = getTodayDateString(),
  motorRpm = "312rpm",
  robotPhoto = "",
  notes = "",
) {
  const key = getAutoTeamKey(label);
  const storage = getAutoStorage();
  const teamRecord = storage[key];
  const savedAuto = teamRecord?.autos?.[gameKey];

  state.autoTeamKey = key;
  state.autoTeamLabel = teamRecord?.label || label.trim();
  state.autoGameKey = gameKey;
  state.autoName = savedAuto?.autoName || "Default auto";
  state.autoGameLabel = savedAuto?.gameLabel || getAutoGameLabel(gameKey);
  state.autoAddedDate = savedAuto?.addedDate || addedDate;
  state.autoMotorRpm = savedAuto?.motorRpm || motorRpm;
  state.autoRobotPhoto = safeAutoPhotoSrc(robotPhoto) || safeAutoPhotoSrc(savedAuto?.robotPhoto);
  state.autoNotes = notes || savedAuto?.notes || "";
  state.autoAutoNotes = savedAuto?.autoNotes || "";
  state.autoBallType = savedAuto?.ballType || "";
  state.autoRobotStarts = normalizeAutoRobotStarts(savedAuto?.robotStarts);
  state.autoStrokes = normalizeAutoStrokes(savedAuto?.strokes);
  state.autoSelectedPoint = null;
  if (!state.autoStrokes.length) {
    state.autoStrokes = createStarterAutoStrokes();
    state.autoSelectedPoint = { strokeIndex: 0, pointIndex: 0 };
  }
  state.autoCurrentStroke = null;
  state.autoDraggingPoint = false;
  state.autoDrawing = false;
  resetAutoRobotDistances();
  updateAutoHeader();
  els.autoSaveStatus.textContent = savedAuto
    ? `Loaded ${state.autoGameLabel} ScoutingForm for ${state.autoTeamLabel}.`
    : `New ${state.autoGameLabel} ScoutingForm for ${state.autoTeamLabel}.`;
}

function createNewAutoRoutine() {
  if (!state.autoTeamKey) return;
  const name = window.prompt("Name this auto", "New auto");
  if (!name?.trim()) return;
  saveAutoDrawing({ silent: true });
  stopAutoPath();
  state.autoGameKey = `${state.autoGameKey.split("~")[0]}~${crypto.randomUUID()}`;
  state.autoName = name.trim().slice(0, 80);
  state.autoAddedDate = getTodayDateString();
  state.autoRobotStarts = getDefaultAutoRobotStarts();
  state.autoStrokes = createStarterAutoStrokes();
  state.autoCurrentStroke = null;
  state.autoSelectedPoint = null;
  state.autoDraggingPoint = false;
  state.autoDraggingStartRobot = null;
  resetAutoRobotDistances();
  saveAutoDrawing();
  updateAutoHeader();
  renderAutoCanvas();
}

function saveAutoDrawing(options = {}) {
  if (!state.autoTeamKey) {
    if (!options.silent) {
      els.autoSaveStatus.textContent = "Choose a team before saving.";
    }
    return;
  }

  const storage = getAutoStorage();
  const gameKey = state.autoGameKey || getDefaultAutoGameKey();
  state.autoStrokes = normalizeAutoStrokes(state.autoStrokes);
  storage[state.autoTeamKey] = storage[state.autoTeamKey] || {
    label: state.autoTeamLabel,
    updatedAt: "",
    autos: {},
  };
  storage[state.autoTeamKey].label = state.autoTeamLabel;
  storage[state.autoTeamKey].updatedAt = new Date().toISOString();
  storage[state.autoTeamKey].autos[gameKey] = {
    gameKey,
    autoName: state.autoName || "Default auto",
    gameLabel: state.autoGameLabel || getAutoGameLabel(gameKey),
    addedDate: state.autoAddedDate || getTodayDateString(),
    motorRpm: state.autoMotorRpm || "312rpm",
    robotPhoto: safeAutoPhotoSrc(state.autoRobotPhoto),
    notes: state.autoNotes || "",
    autoNotes: state.autoAutoNotes || "",
    ballType: state.autoBallType || "",
    robotStarts: normalizeAutoRobotStarts(state.autoRobotStarts),
    updatedAt: new Date().toISOString(),
    strokes: state.autoStrokes,
  };
  setAutoStorage(storage);
  queueCloudAutoSave(state.autoTeamKey, gameKey, storage[state.autoTeamKey], storage[state.autoTeamKey].autos[gameKey]);

  if (!options.silent) {
    els.autoSaveStatus.textContent = `Saved ${storage[state.autoTeamKey].autos[gameKey].gameLabel} ScoutingForm for ${state.autoTeamLabel}.`;
  }
  renderTeamSearch();
}

function getAutosForTeam(teamNumber, teamName) {
  const storage = getAutoStorage();
  const possibleKeys = [
    getAutoTeamKey(String(teamNumber)),
    getAutoTeamKey(teamName),
  ].filter(Boolean);
  const autos = [];

  possibleKeys.forEach((teamKey) => {
    const teamRecord = storage[teamKey];
    if (!teamRecord?.autos) return;

    Object.values(teamRecord.autos).forEach((autoRecord) => {
      autos.push({
        teamKey,
        label: teamRecord.label,
        ...autoRecord,
      });
    });
  });

  return autos.sort((a, b) => String(b.addedDate || "").localeCompare(String(a.addedDate || "")));
}

function openSavedAuto(teamKey, gameKey) {
  const storage = getAutoStorage();
  const teamRecord = storage[teamKey];
  const autoRecord = teamRecord?.autos?.[gameKey];

  if (!teamRecord || !autoRecord) return;

  state.autoTeamKey = teamKey;
  state.autoTeamLabel = teamRecord.label;
  state.autoGameKey = gameKey;
  state.autoName = autoRecord.autoName || "Default auto";
  state.autoGameLabel = autoRecord.gameLabel || getAutoGameLabel(gameKey);
  state.autoAddedDate = autoRecord.addedDate || getTodayDateString();
  state.autoMotorRpm = autoRecord.motorRpm || "312rpm";
  state.autoRobotPhoto = safeAutoPhotoSrc(autoRecord.robotPhoto);
  state.autoNotes = autoRecord.notes || "";
  state.autoAutoNotes = autoRecord.autoNotes || "";
  state.autoBallType = autoRecord.ballType || "";
  state.autoRobotStarts = normalizeAutoRobotStarts(autoRecord.robotStarts);
  state.autoStrokes = normalizeAutoStrokes(autoRecord.strokes);
  state.autoSelectedPoint = null;
  if (!state.autoStrokes.length) {
    state.autoStrokes = createStarterAutoStrokes();
    state.autoSelectedPoint = { strokeIndex: 0, pointIndex: 0 };
  }
  state.autoCurrentStroke = null;
  state.autoDraggingPoint = false;
  state.autoDrawing = false;
  resetAutoRobotDistances();
  openAutoMenu();
  updateAutoHeader();
  els.autoSaveStatus.textContent = `Viewing saved ${state.autoGameLabel} ScoutingForm for ${state.autoTeamLabel}.`;
}

function deleteSavedAuto(teamKey, gameKey) {
  const storage = getAutoStorage();
  if (!storage[teamKey]?.autos?.[gameKey]) return;

  delete storage[teamKey].autos[gameKey];
  storage[teamKey].updatedAt = new Date().toISOString();

  if (!Object.keys(storage[teamKey].autos).length) {
    delete storage[teamKey];
  }

  setAutoStorage(storage);
  deleteCloudAuto(teamKey, gameKey);

  if (state.autoTeamKey === teamKey && state.autoGameKey === gameKey) {
    state.autoStrokes = [];
    state.autoRobotPhoto = "";
    state.autoNotes = "";
    state.autoAutoNotes = "";
    state.autoBallType = "";
    state.autoRobotStarts = getDefaultAutoRobotStarts();
    state.autoCurrentStroke = null;
    state.autoSelectedPoint = null;
    state.autoDraggingPoint = false;
    state.autoDraggingStartRobot = null;
    resetAutoRobotDistances();
    renderAutoPhotoPreview();
    renderAutoCanvas();
  }

  renderTeamDetail();
  renderTeamSearch();
}

function getAutoCanvasPoint(event) {
  const rect = els.autoCanvas.getBoundingClientRect();
  const scaleX = els.autoCanvas.width / rect.width;
  const scaleY = els.autoCanvas.height / rect.height;

  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function renderAutoCanvas() {
  const canvas = els.autoCanvas;
  const ctx = canvas.getContext("2d");

  drawAutoField(ctx, canvas.width, canvas.height);
  [...state.autoStrokes, state.autoCurrentStroke].filter(Boolean).forEach((stroke) => {
    drawAutoStroke(ctx, stroke);
  });
  Object.keys(AUTO_ROBOTS).forEach((robotId) => {
    drawAutoRobot(ctx, robotId);
  });
  syncAutoShootButton();
}

function drawAutoField(ctx, width, height) {
  ctx.clearRect(0, 0, width, height);

  if (autoFieldImage.complete && autoFieldImage.naturalWidth > 0) {
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(AUTO_FIELD_ROTATION);
    ctx.drawImage(autoFieldImage, -width / 2, -height / 2, width, height);
    ctx.restore();
    return;
  }

  ctx.fillStyle = "#101011";
  ctx.fillRect(0, 0, width, height);

  const tile = width / 6;
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.13)";

  for (let index = 0; index <= 6; index += 1) {
    const pos = index * tile;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(width, pos);
    ctx.stroke();
  }

  ctx.lineWidth = 8;
  ctx.strokeStyle = "rgba(35, 136, 217, 0.62)";
  ctx.strokeRect(18, 18, width - 36, height - 36);

  ctx.fillStyle = "rgba(35, 136, 217, 0.13)";
  ctx.fillRect(0, 0, width, tile * 1.25);
  ctx.fillStyle = "rgba(25, 195, 125, 0.13)";
  ctx.fillRect(0, height - tile * 1.25, width, tile * 1.25);

  ctx.fillStyle = "rgba(246, 247, 251, 0.62)";
  ctx.font = "900 38px Inter, sans-serif";
  ctx.fillText("BACKSTAGE / START", 42, height - 54);
  ctx.fillText("SCORING SIDE", 42, 70);
  ctx.fillStyle = "rgba(25, 195, 125, 0.9)";
  ctx.beginPath();
  ctx.arc(width - 92, height - 92, 36, 0, Math.PI * 2);
  ctx.fill();
}

function drawAutoStroke(ctx, stroke) {
  if (!Array.isArray(stroke.points) || !stroke.points.length) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(6, Number(stroke.size) || 9);
  ctx.strokeStyle = stroke.tool === "erase" ? "#101011" : stroke.color;
  ctx.shadowColor = stroke.color || "rgba(25, 195, 125, 0.5)";
  ctx.shadowBlur = stroke.tool === "erase" ? 0 : 14;

  const startPoint = getAutoStrokeStartPoint(stroke);
  ctx.beginPath();
  ctx.moveTo(startPoint.x, startPoint.y);
  stroke.points.forEach((point) => ctx.lineTo(point.x, point.y));
  ctx.stroke();

  ctx.shadowBlur = 0;
  if (stroke.tool !== "erase" && (stroke.mode === "path" || stroke.points.length <= 12)) {
    drawAutoControlPoints(ctx, stroke);
  }

  ctx.restore();
}

function getAutoStrokeStartPoint(stroke) {
  const robotId = stroke.robot || "one";
  const strokeIndex = state.autoStrokes.indexOf(stroke);
  const previousPoint = { ...(state.autoRobotStarts[robotId] || AUTO_ROBOTS[robotId].start) };

  if (strokeIndex < 0) {
    const lastPoint = getLastAutoPointForRobot(robotId);
    return lastPoint || previousPoint;
  }

  for (let index = 0; index < strokeIndex; index += 1) {
    const candidate = state.autoStrokes[index];
    if (!isEditableAutoPath(candidate) || (candidate.robot || "one") !== robotId || !candidate.points.length) continue;
    const point = candidate.points[candidate.points.length - 1];
    previousPoint.x = point.x;
    previousPoint.y = point.y;
  }

  return previousPoint;
}

function drawAutoControlPoints(ctx, stroke) {
  const strokeIndex = state.autoStrokes.indexOf(stroke);

  stroke.points.forEach((point, pointIndex) => {
    const isSelected =
      state.autoSelectedPoint?.strokeIndex === strokeIndex &&
      state.autoSelectedPoint?.pointIndex === pointIndex;

    ctx.beginPath();
    ctx.arc(point.x, point.y, isSelected ? 17 : 12, 0, Math.PI * 2);
    ctx.fillStyle = isSelected ? "#ffd84d" : (stroke.color || varToCanvasFallback());
    ctx.fill();
    ctx.lineWidth = isSelected ? 6 : 4;
    ctx.strokeStyle = isSelected ? "rgba(246, 247, 251, 0.95)" : "rgba(12, 12, 13, 0.82)";
    ctx.stroke();

    if (point.shoot) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, isSelected ? 29 : 23, 0, Math.PI * 2);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#ffd84d";
      ctx.stroke();
      ctx.fillStyle = "#ffd84d";
      ctx.font = "900 22px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("Shoot", point.x, point.y - 30);
    }
  });
}

function syncAutoShootButton() {
  const point = getMutableSelectedAutoPoint();
  els.autoShoot.classList.toggle("is-active", Boolean(point?.shoot));
}

function varToCanvasFallback() {
  return "#19c37d";
}

function playAutoPath() {
  if (state.autoRobotPlaying) {
    stopAutoPath();
    renderAutoCanvas();
    return;
  }

  const canPlay = Object.keys(AUTO_ROBOTS).some((robotId) => getAutoPathLength(robotId) > 0);

  if (!canPlay) {
    return;
  }

  stopAutoPath();
  state.autoRobotPlaying = true;
  resetAutoRobotDistances();
  state.autoRobotLastTime = 0;
  state.autoShootPauseUntil = 0;
  state.autoPausedShootPoints = new Set();
  els.autoPlay.classList.add("is-active");
  state.autoRobotFrame = requestAnimationFrame(stepAutoRobot);
}

function stopAutoPath() {
  if (state.autoRobotFrame) {
    cancelAnimationFrame(state.autoRobotFrame);
  }

  state.autoRobotPlaying = false;
  state.autoRobotFrame = null;
  state.autoRobotLastTime = 0;
  state.autoShootPauseUntil = 0;
  els.autoPlay.classList.remove("is-active");
}

function stepAutoRobot(timestamp) {
  if (!state.autoRobotPlaying) {
    return;
  }

  if (state.autoShootPauseUntil) {
    if (timestamp < state.autoShootPauseUntil) {
      renderAutoCanvas();
      state.autoRobotFrame = requestAnimationFrame(stepAutoRobot);
      return;
    }

    state.autoShootPauseUntil = 0;
    state.autoRobotLastTime = timestamp;
    els.autoSaveStatus.textContent = "Shoot pause done.";
  }

  if (!state.autoRobotLastTime) {
    state.autoRobotLastTime = timestamp;
  }

  const elapsedSeconds = (timestamp - state.autoRobotLastTime) / 1000;
  state.autoRobotLastTime = timestamp;
  let pausedAtShoot = false;

  Object.keys(AUTO_ROBOTS).forEach((robotId) => {
    if (pausedAtShoot) return;
    const pathLength = getAutoPathLength(robotId);
    if (pathLength <= 0) return;
    const previousDistance = state.autoRobotDistances[robotId];
    const nextDistance = Math.min(
      previousDistance + AUTO_ROBOT_SPEED * elapsedSeconds,
      pathLength,
    );
    const shootEvent = getAutoShootEvent(robotId, previousDistance, nextDistance);

    if (shootEvent) {
      state.autoRobotDistances[robotId] = shootEvent.distance;
      state.autoShootPauseUntil = timestamp + AUTO_SHOOT_PAUSE_MS;
      state.autoPausedShootPoints.add(shootEvent.key);
      els.autoSaveStatus.textContent = "Shoot point reached. Pausing for 1 second.";
      pausedAtShoot = true;
      return;
    }

    state.autoRobotDistances[robotId] = Math.min(
      nextDistance,
      pathLength,
    );
  });

  if (pausedAtShoot) {
    renderAutoCanvas();
    state.autoRobotFrame = requestAnimationFrame(stepAutoRobot);
    return;
  }

  const allRobotsDone = Object.keys(AUTO_ROBOTS).every((robotId) => {
    const pathLength = getAutoPathLength(robotId);
    return pathLength <= 0 || state.autoRobotDistances[robotId] >= pathLength;
  });

  if (allRobotsDone) {
    state.autoRobotPlaying = false;
    state.autoRobotFrame = null;
    state.autoRobotLastTime = 0;
    els.autoPlay.classList.remove("is-active");
    renderAutoCanvas();
    return;
  }

  renderAutoCanvas();
  state.autoRobotFrame = requestAnimationFrame(stepAutoRobot);
}

function resetAutoRobotDistances() {
  Object.keys(AUTO_ROBOTS).forEach((robotId) => {
    state.autoRobotDistances[robotId] = 0;
  });
  state.autoShootPauseUntil = 0;
  state.autoPausedShootPoints = new Set();
}

function getAutoPathSegments(robotId) {
  const strokes = [...state.autoStrokes, state.autoCurrentStroke].filter(
    (stroke) =>
      stroke &&
      stroke.tool !== "erase" &&
      (stroke.robot || "one") === robotId &&
      stroke.points.length > 0,
  );
  const segments = [];
  const startPoint = state.autoRobotStarts[robotId] || AUTO_ROBOTS[robotId].start;
  let previousPoint = startPoint;

  strokes.forEach((stroke) => {
    stroke.points.forEach((point) => {
      const from = previousPoint;
      const to = point;
      const length = Math.hypot(to.x - from.x, to.y - from.y);

      if (length > 0) {
        segments.push({
          from,
          to,
          length,
          strokeIndex: state.autoStrokes.indexOf(stroke),
          pointIndex: stroke.points.indexOf(point),
          point,
        });
      }

      previousPoint = point;
    });
  });

  return segments;
}

function getAutoShootEvent(robotId, previousDistance, nextDistance) {
  let distance = 0;

  for (const segment of getAutoPathSegments(robotId)) {
    distance += segment.length;
    const key = `${robotId}:${segment.strokeIndex}:${segment.pointIndex}`;

    if (
      segment.point?.shoot &&
      !state.autoPausedShootPoints.has(key) &&
      previousDistance < distance &&
      nextDistance >= distance
    ) {
      return {
        key,
        distance,
        point: segment.to,
      };
    }
  }

  return null;
}

function getAutoPathLength(robotId) {
  return getAutoPathSegments(robotId).reduce((total, segment) => total + segment.length, 0);
}

function getAutoRobotPose(robotId) {
  const segments = getAutoPathSegments(robotId);
  const startPoint = state.autoRobotStarts[robotId] || AUTO_ROBOTS[robotId].start;

  if (!segments.length) {
    return {
      x: startPoint.x,
      y: startPoint.y,
      angle: -Math.PI / 2,
      atStart: true,
    };
  }

  let remainingDistance = Math.min(state.autoRobotDistances[robotId], getAutoPathLength(robotId));

  for (const segment of segments) {
    if (remainingDistance <= segment.length) {
      const progress = segment.length ? remainingDistance / segment.length : 0;
      return {
        x: segment.from.x + (segment.to.x - segment.from.x) * progress,
        y: segment.from.y + (segment.to.y - segment.from.y) * progress,
        angle: -Math.PI / 2,
      };
    }

    remainingDistance -= segment.length;
  }

  const lastSegment = segments[segments.length - 1];
  return {
    x: lastSegment.to.x,
    y: lastSegment.to.y,
    angle: -Math.PI / 2,
  };
}

function drawAutoRobot(ctx, robotId) {
  const pose = getAutoRobotPose(robotId);

  if (!pose) {
    return;
  }

  const robot = AUTO_ROBOTS[robotId];
  const width = AUTO_ROBOT_SIZE;
  const height = AUTO_ROBOT_HEIGHT;
  const outlineWidth = width * 0.045;
  const innerInset = width * 0.13;
  const stripeInset = width * 0.12;
  const stripeStep = height * 0.155;
  const stripeLength = width * 0.22;
  const railWidth = width * 0.09;

  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.angle);
  ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "rgba(8, 8, 10, 0.48)";
  ctx.strokeStyle = robot.color;
  ctx.lineWidth = outlineWidth;
  ctx.strokeRect(-width / 2, -height / 2, width, height);
  ctx.fillRect(-width / 2 + outlineWidth, -height / 2 + outlineWidth, width - outlineWidth * 2, height - outlineWidth * 2);
  ctx.shadowBlur = 0;

  ctx.lineWidth = Math.max(4, width * 0.026);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
  ctx.strokeRect(-width / 2 + innerInset, -height / 2 + innerInset, width - innerInset * 2, height - innerInset * 2);

  ctx.strokeStyle = robot.color;
  ctx.lineWidth = Math.max(4, width * 0.026);
  for (let y = -height / 2 + innerInset; y < height / 2 - innerInset; y += stripeStep) {
    ctx.beginPath();
    ctx.moveTo(-width / 2 + stripeInset, y);
    ctx.lineTo(-width / 2 + stripeInset + stripeLength, y + stripeStep);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(width / 2 - stripeInset - stripeLength, y);
    ctx.lineTo(width / 2 - stripeInset, y + stripeStep);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(255, 63, 174, 0.9)";
  ctx.fillRect(-width / 2 + outlineWidth, -height / 2 + outlineWidth, railWidth, height - outlineWidth * 2);
  ctx.fillRect(width / 2 - outlineWidth - railWidth, -height / 2 + outlineWidth, railWidth, height - outlineWidth * 2);
  ctx.restore();
}

document.addEventListener("click", (event) => {
  const viewAutoButton = event.target.closest(".auto-view-button");
  if (viewAutoButton) {
    openSavedAuto(viewAutoButton.dataset.teamKey, viewAutoButton.dataset.gameKey);
    return;
  }

  const deleteAutoButton = event.target.closest(".auto-delete-button");
  if (deleteAutoButton) {
    deleteSavedAuto(deleteAutoButton.dataset.teamKey, deleteAutoButton.dataset.gameKey);
    return;
  }

  const teamButton = event.target.closest(".team-link");
  if (!teamButton) return;

  closePicksMenu();
  closeRankingMenu();
  closeSimulatorMenu();
  closeAutoMenu();
  openTeamDetail(Number(teamButton.dataset.teamNumber), teamButton.dataset.eventKey);
});

renderAutoCanvas();
loadTracker();

async function loadTracker() {
  state.loadController?.abort();
  const loadController = new AbortController();
  const loadId = state.loadId + 1;
  state.loadController = loadController;
  state.loadId = loadId;
  const { signal } = loadController;

  setLoading();
  state.usedCachedData = false;
  state.details = new Map();
  state.events = new Map();
  state.eventTeamReports = new Map();
  state.eventTeamInsights = new Map();
  state.teamEventStats = new Map();
  state.teamEventRanks = new Map();
  state.teamNames = new Map();
  state.teamProfiles = new Map();
  state.teamSeasonEventCache = new Map();
  state.eventFilter = "all";
  state.picksEventFilter = "all";
  state.rankingEventFilter = "";
  state.simEventFilter = "";
  state.simPartnerTeam = "";
  state.selectedTeam = null;
  els.eventFilter.value = "all";
  els.picksEventFilter.value = "all";

  try {
    const [teamInfo, seasonMatches] = await Promise.all([
      getJson(`${API_ROOT}/teams/${state.team}`, { signal }),
      loadTeamMatchesForGameYear(state.year, { signal }),
    ]);

    if (loadId !== state.loadId) return;
    state.teamInfo = teamInfo;
    state.participation = seasonMatches;
    await loadEventDetails({ signal });
    if (loadId !== state.loadId) return;
    state.participation = state.participation.filter((match) => isMatchInGameYear(match));
    state.eventTeamInsights = buildEventTeamInsights();
    state.teamEventStats = buildTeamEventStats();
    state.teamEventRanks = buildTeamEventRanks();
    await loadOpponentTeamNames({ signal });
    if (loadId !== state.loadId) return;
    populateEventFilter();
    populatePicksEventFilter();
    populateRankingEventFilter();
    populateSimulatorEventFilter();
    populateSimulatorPartnerFilter();
    render();
    document.body.classList.remove("is-loading");
    state.dataSource = state.usedCachedData ? "cached" : "live";
    state.lastSyncAt = new Date().toISOString();
    setStatus(state.usedCachedData
      ? `Loaded saved FTCScout data for ${getSeasonLabel(state.year)}.`
      : `Updated from FTCScout for ${getSeasonLabel(state.year)}.`);
    updateDataStatus(state.usedCachedData
      ? `Offline-ready: showing last saved FTCScout/Orange Alliance data for ${getSeasonLabel(state.year)}.`
      : `Live data loaded. Offline copy saved for ${getSeasonLabel(state.year)}.`);
  } catch (error) {
    if (error.name === "AbortError" || loadId !== state.loadId) return;
    console.error(error);
    document.body.classList.remove("is-loading");
    state.dataSource = navigator.onLine ? "error" : "offline";
    setStatus("FTCScout data could not load right now.");
    updateDataStatus(navigator.onLine
      ? "Live data is having trouble and no saved copy was found for this season."
      : "Offline with no saved copy for this season yet. Open MatchCat online once to save it.");
    els.picksStatus.textContent = "No pick data loaded.";
    els.picksList.innerHTML = `<div class="empty">No pick data returned for this team and season.</div>`;
    els.rankingStatus.textContent = "No ranking data loaded.";
    els.rankingList.innerHTML = `<div class="empty">No ranking data returned for this team and season.</div>`;
    els.simStatus.textContent = "No simulator data loaded.";
    els.simList.innerHTML = `<div class="empty">No simulator data returned for this team and season.</div>`;
    els.matchBody.innerHTML = `<tr><td colspan="8" class="empty">No live data returned for this team and season.</td></tr>`;
  }
}

async function loadTeamMatchesForGameYear(year, options = {}) {
  const season = ftcScoutSeasonForGameYear(year);
  const responses = await Promise.allSettled([
    getJson(`${API_ROOT}/teams/${state.team}/matches?season=${season}`, options),
  ]);

  return responses.flatMap((response) =>
    response.status === "fulfilled" ? normalizeCollection(response.value) : [],
  );
}

async function loadEventDetails(options = {}) {
  const eventKeys = [...new Set(
    state.participation.map((match) => `${match.season}:${match.eventCode}`),
  )];
  const requests = eventKeys.map(async (eventKey) => {
    const [season, eventCode] = eventKey.split(":");
    try {
      const [matchesResponse, eventInfoResponse, eventTeamsResponse] = await Promise.allSettled([
        getJson(`${API_ROOT}/events/${season}/${eventCode}/matches`, options),
        getJson(`${API_ROOT}/events/${season}/${eventCode}`, options),
        getJson(`${API_ROOT}/events/${season}/${eventCode}/teams`, options),
      ]);

      if (eventInfoResponse.status === "fulfilled") {
        state.events.set(`${season}:${eventCode}`, eventInfoResponse.value);
      }

      if (eventTeamsResponse.status === "fulfilled") {
        const eventReports = normalizeCollection(eventTeamsResponse.value);
        state.eventTeamReports.set(`${season}:${eventCode}`, eventReports);
        eventReports.forEach((report) => {
          const teamNumber = Number(report?.teamNumber);
          const name = getReportTeamName(report);

          if (Number.isFinite(teamNumber) && name) {
            state.teamNames.set(teamNumber, name);
          }

          if (Number.isFinite(teamNumber) && report?.team) {
            state.teamProfiles.set(teamNumber, report.team);
          }
        });
      }

      const matches = matchesResponse.status === "fulfilled"
        ? normalizeCollection(matchesResponse.value)
        : [];
      matches.forEach((match) => {
        state.details.set(`${match.eventSeason}:${eventCode}:${match.id}`, match);
      });
    } catch (error) {
      console.warn(`Could not load details for ${eventCode}`, error);
    }
  });

  await Promise.allSettled(requests);
}

async function loadOpponentTeamNames(options = {}) {
  const teamNumbers = new Set();

  state.participation.forEach((entry) => {
    const detail = state.details.get(`${entry.season}:${entry.eventCode}:${entry.matchId}`);
    (detail?.teams ?? [])
      .filter((team) => team.teamNumber !== state.team)
      .forEach((team) => teamNumbers.add(team.teamNumber));
  });

  state.eventTeamReports.forEach((reports) => {
    normalizeCollection(reports).forEach((report) => {
      const teamNumber = Number(report?.teamNumber);
      if (Number.isFinite(teamNumber)) {
        teamNumbers.add(teamNumber);
      }
    });
  });

  const requests = [...teamNumbers].map(async (teamNumber) => {
    try {
      const team = await getJson(`${API_ROOT}/teams/${teamNumber}`, options);
      state.teamNames.set(teamNumber, team?.name ?? `Team ${teamNumber}`);
      state.teamProfiles.set(teamNumber, team);
    } catch (error) {
      console.warn(`Could not load team ${teamNumber}`, error);
      state.teamNames.set(teamNumber, `Team ${teamNumber}`);
    }
  });

  await Promise.allSettled(requests);
}

async function getJson(url, options = {}) {
  const request = new Request(url, {
    headers: { accept: "application/json" },
    signal: options.signal,
  });

  try {
    const response = await fetch(request);
    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }

    await cacheApiResponse(request, response.clone());
    rememberCachedUrl(url);
    return response.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    const cached = await getCachedApiResponse(request);

    if (cached) {
      state.usedCachedData = true;
      return cached.json();
    }

    throw error;
  }
}

async function cacheApiResponse(request, response) {
  if (!("caches" in window)) return;

  try {
    const cache = await caches.open(DATA_CACHE_NAME);
    await cache.put(request, response);
  } catch (error) {
    console.warn("Could not save MatchCat API cache.", error);
  }
}

async function getCachedApiResponse(request) {
  if (!("caches" in window)) return null;

  try {
    const cache = await caches.open(DATA_CACHE_NAME);
    const cached = await cache.match(request);
    return cached || null;
  } catch (error) {
    console.warn("Could not read MatchCat API cache.", error);
    return null;
  }
}

function rememberCachedUrl(url) {
  try {
    const meta = JSON.parse(localStorage.getItem(DATA_CACHE_META_KEY) || "{}");
    meta[url] = new Date().toISOString();
    localStorage.setItem(DATA_CACHE_META_KEY, JSON.stringify(meta));
  } catch (error) {
    console.warn("Could not update MatchCat cache metadata.", error);
  }
}

function normalizeCollection(response) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.value)) return response.value;
  return [];
}

function populateEventFilter() {
  const events = getLoadedEvents();

  els.eventFilter.innerHTML = `<option value="all">All competitions</option>`;
  events.forEach((event) => {
    const option = document.createElement("option");
    option.value = event.key;
    option.textContent = event.name;
    els.eventFilter.append(option);
  });
}

function populatePicksEventFilter() {
  const events = getLoadedEvents();

  els.picksEventFilter.innerHTML = `<option value="all">All loaded competitions</option>`;
  events.forEach((event) => {
    const option = document.createElement("option");
    option.value = event.key;
    option.textContent = event.name;
    els.picksEventFilter.append(option);
  });
}

function populateRankingEventFilter() {
  const events = getLoadedEvents();
  state.rankingEventFilter = state.eventFilter !== "all" && events.some((event) => event.key === state.eventFilter)
    ? state.eventFilter
    : getDefaultRankingEventKey(events);
  els.rankingEventFilter.innerHTML = events.map((event) => {
    const selected = event.key === state.rankingEventFilter ? " selected" : "";
    return `<option value="${escapeHtml(event.key)}"${selected}>${escapeHtml(event.name)}</option>`;
  }).join("");
}

function populateSimulatorEventFilter() {
  const events = getLoadedEvents();
  state.simEventFilter = state.eventFilter !== "all" && events.some((event) => event.key === state.eventFilter)
    ? state.eventFilter
    : getDefaultSimulatorEventKey(events);
  els.simEventFilter.innerHTML = events.map((event) => {
    const selected = event.key === state.simEventFilter ? " selected" : "";
    return `<option value="${escapeHtml(event.key)}"${selected}>${escapeHtml(event.name)}</option>`;
  }).join("");
}

function populateSimulatorPartnerFilter() {
  const partners = getSimulatorPartners(state.simEventFilter);

  if (!partners.length) {
    state.simPartnerTeam = "";
    els.simPartnerFilter.innerHTML = `<option value="">No ranked teams found</option>`;
    return;
  }

  if (!partners.some((partner) => String(partner.teamNumber) === String(state.simPartnerTeam))) {
    state.simPartnerTeam = String(partners[0].teamNumber);
  }

  els.simPartnerFilter.innerHTML = partners.map((partner) => {
    const selected = String(partner.teamNumber) === String(state.simPartnerTeam) ? " selected" : "";
    return `<option value="${partner.teamNumber}"${selected}>#${partner.teamNumber} ${escapeHtml(partner.name)}</option>`;
  }).join("");
}

function getDefaultSimulatorEventKey(events = getLoadedEvents()) {
  return [...events].sort((a, b) => eventSortTime(b.key) - eventSortTime(a.key))[0]?.key || "";
}

function getDefaultRankingEventKey(events = getLoadedEvents()) {
  return [...events].sort((a, b) => eventSortTime(b.key) - eventSortTime(a.key))[0]?.key || "";
}

function getLoadedEvents() {
  return [...new Map(
    state.participation.map((match) => {
      const key = eventKey(match);
      return [key, { key, name: eventName(match), code: match.eventCode }];
    }),
  ).values()].sort((a, b) => a.name.localeCompare(b.name));
}

function render() {
  const rows = getRows();
  const visibleRows =
    state.eventFilter === "all"
      ? rows
      : rows.filter((row) => row.eventKey === state.eventFilter);
  const upcomingMatch = getUpcomingMatch(rows);
  const pastRows = visibleRows.filter((row) => !isUpcoming(row));

  renderSummary(rows, rows);
  renderClagueRating(visibleRows);
  renderUpcomingMatch(upcomingMatch);
  renderTeamDetail();
  renderPicks();
  renderRanking();
  renderAllianceSimulator();
  renderTeamSearch();
  renderMatches(pastRows);
}

function getRows() {
  return state.participation
    .map((entry) => {
      const detail = state.details.get(`${entry.season}:${entry.eventCode}:${entry.matchId}`);
      const teams = detail?.teams ?? [];
      const myAlliance = entry.alliance?.toLowerCase();
      const redScore = detail?.scores?.red?.totalPoints;
      const blueScore = detail?.scores?.blue?.totalPoints;
      const myScore = myAlliance === "red" ? redScore : blueScore;
      const oppScore = myAlliance === "red" ? blueScore : redScore;
      const allianceTeams = teams
        .filter((team) => team.alliance === entry.alliance)
        .map((team) => team.teamNumber);
      const opponentTeams = teams
        .filter((team) => team.alliance !== entry.alliance)
        .map((team) => team.teamNumber);
      const partners = allianceTeams
        .filter((teamNumber) => teamNumber !== state.team)
        .map((teamNumber) => getTeamRating(teamNumber, entry));
      const opponents = opponentTeams.map((teamNumber) => getTeamRating(teamNumber, entry));
      const redTeams = teams
        .filter((team) => team.alliance === "Red")
        .map((team) => getTeamRating(team.teamNumber, entry));
      const blueTeams = teams
        .filter((team) => team.alliance === "Blue")
        .map((team) => getTeamRating(team.teamNumber, entry));

      return {
        ...entry,
        detail,
        eventKey: eventKey(entry),
        eventName: eventName(entry),
        partners,
        opponents,
        redTeams,
        blueTeams,
        redScore,
        blueScore,
        myScore,
        oppScore,
        result: getResult(myScore, oppScore),
        scheduledStartTime: detail?.scheduledStartTime ?? entry.createdAt,
        tournamentLevel: detail?.tournamentLevel ?? matchType(entry.matchId),
        hasBeenPlayed: detail?.hasBeenPlayed ?? null,
      };
    })
    .sort((a, b) => {
      const eventSort = String(a.eventName).localeCompare(String(b.eventName));
      return eventSort || Number(a.matchId) - Number(b.matchId);
    });
}

function renderSummary(allRows, visibleRows) {
  const team = state.teamInfo;
  const eventCodes = new Set(allRows.map((row) => row.eventKey));
  const played = allRows.filter((row) => row.result !== "Pending" && row.result !== "No score");
  const wins = played.filter((row) => row.result === "Win").length;
  const losses = played.filter((row) => row.result === "Loss").length;
  const ties = played.filter((row) => row.result === "Tie").length;
  const scored = allRows.filter((row) => Number.isFinite(row.myScore));
  const average = scored.length
    ? Math.round(scored.reduce((sum, row) => sum + row.myScore, 0) / scored.length)
    : "--";
  const latest = [...allRows]
    .filter((row) => row.scheduledStartTime)
    .sort((a, b) => new Date(b.scheduledStartTime) - new Date(a.scheduledStartTime))[0];

  els.teamTitle.textContent = `Team ${state.team}`;
  els.teamName.textContent = team?.name ?? `Team ${state.team}`;
  els.teamLocation.textContent = [team?.city, team?.state, team?.country]
    .filter(Boolean)
    .join(", ") || "FTC team profile";
  els.matchCount.textContent = String(visibleRows.length);
  els.eventCount.textContent = `Across ${eventCodes.size || "--"} events`;
  els.recordCount.textContent = played.length ? `${wins}-${losses}-${ties}` : "--";
  els.avgScore.textContent = `Avg alliance score ${average}`;
  els.latestMatch.textContent = latest ? formatMatchName(latest) : "--";
  els.latestEvent.textContent = latest ? `${latest.eventName} / ${formatDate(latest.scheduledStartTime)}` : "Waiting for data";
}

function renderClagueRating(rows) {
  const rating = getClagueRating(rows);
  const record = rating.record;
  const scheduleStrength = getScheduleStrengthForRows(rows);
  const title = state.eventFilter === "all"
    ? `${getSeasonLabel(state.year)} overall`
    : eventDisplayName(state.eventFilter);
  const stars = record.played ? rating.stars : 0;
  const rate = record.played ? `${Math.round(record.winRate * 100)}% win rate` : "No played matches";
  const starText = starRating(stars) || "0 stars";
  const scheduleText = scheduleStrength.matches
    ? `Schedule strength ${starRating(scheduleStrength.stars) || "0 stars"}`
    : "Schedule strength --";

  els.clagueRating.innerHTML = `
    <span>Clague rating</span>
    <strong class="clague-rating__stars" aria-label="${stars} out of 5 stars">${starText}</strong>
    <small>${escapeHtml(title)} / ${record.played ? `${record.wins}-${record.losses}-${record.ties}` : "0-0-0"} / ${rate} / ${scheduleText} / ${escapeHtml(rating.source)}</small>
  `;
}

function getClagueRating(rows) {
  const record = getTeamRecord(rows);
  const eventKeys = [...new Set(rows.map((row) => row.eventKey))];

  if (state.eventFilter !== "all") {
    const eventStats = state.teamEventStats.get(teamStatsKey(state.eventFilter, state.team));
    const ratingScore = Number.isFinite(eventStats?.ratingScore)
      ? eventStats.ratingScore
      : record.winRate;

    return {
      record,
      stars: Math.round(ratingScore * 5),
      source: eventStats?.ratingSource ?? "Match record",
    };
  }

  const eventRatings = eventKeys
    .map((key) => state.teamEventStats.get(teamStatsKey(key, state.team)))
    .filter((stats) => Number.isFinite(stats?.ratingScore) && stats.played);
  const totalPlayed = eventRatings.reduce((sum, stats) => sum + stats.played, 0);
  const ratingScore = totalPlayed
    ? eventRatings.reduce((sum, stats) => sum + stats.ratingScore * stats.played, 0) / totalPlayed
    : record.winRate;

  return {
    record,
    stars: Math.round(ratingScore * 5),
    source: eventRatings.length
      ? "65% non-penalty OPR, 15% rank, 15% auto OPR, 5% win-rate"
      : "Match record",
  };
}

function getTeamRecord(rows) {
  const played = rows.filter((row) => row.result === "Win" || row.result === "Loss" || row.result === "Tie");
  const wins = played.filter((row) => row.result === "Win").length;
  const losses = played.filter((row) => row.result === "Loss").length;
  const ties = played.filter((row) => row.result === "Tie").length;
  const winRate = played.length ? (wins + ties * 0.5) / played.length : 0;

  return { wins, losses, ties, played: played.length, winRate };
}

function getScheduleStrengthForRows(rows) {
  const playedRows = rows.filter((row) => row.result === "Win" || row.result === "Loss" || row.result === "Tie");
  const opponentStars = playedRows.flatMap((row) =>
    row.opponents
      .map((opponent) => opponent.stats?.stars)
      .filter((stars) => Number.isFinite(stars)),
  );

  if (!opponentStars.length) {
    return { score: "--", stars: 0, matches: 0, averageStars: null };
  }

  const averageStars = opponentStars.reduce((sum, stars) => sum + stars, 0) / opponentStars.length;
  return {
    score: Math.round((averageStars / 5) * 100),
    stars: Math.round(averageStars),
    matches: playedRows.length,
    averageStars,
  };
}

function getScheduleStrengthForTeam(teamNumber, preferredEventKey) {
  const matches = [...state.details.values()].filter((match) => {
    if (!isDetailInGameYear(match)) return false;
    const key = detailEventKey(match);
    if (preferredEventKey && key !== preferredEventKey) return false;

    const redScore = match?.scores?.red?.totalPoints;
    const blueScore = match?.scores?.blue?.totalPoints;
    if (!Number.isFinite(redScore) || !Number.isFinite(blueScore)) return false;

    return (match.teams ?? []).some((team) => team.teamNumber === teamNumber);
  });
  const opponentStars = [];

  matches.forEach((match) => {
    const key = detailEventKey(match);
    const teamEntry = (match.teams ?? []).find((team) => team.teamNumber === teamNumber);
    if (!teamEntry) return;

    (match.teams ?? [])
      .filter((team) => team.alliance !== teamEntry.alliance)
      .forEach((opponent) => {
        const stars = state.teamEventStats.get(teamStatsKey(key, opponent.teamNumber))?.stars
          ?? state.eventTeamInsights.get(teamStatsKey(key, opponent.teamNumber))?.stars;
        if (Number.isFinite(stars)) {
          opponentStars.push(stars);
        }
      });
  });

  if (!opponentStars.length) {
    return { score: "--", stars: 0, matches: matches.length, averageStars: null };
  }

  const averageStars = opponentStars.reduce((sum, stars) => sum + stars, 0) / opponentStars.length;
  return {
    score: Math.round((averageStars / 5) * 100),
    stars: Math.round(averageStars),
    matches: matches.length,
    averageStars,
  };
}

function renderMatches(rows) {
  if (!rows.length) {
    els.matchBody.innerHTML = `<tr><td colspan="8" class="empty">No matches found for this filter.</td></tr>`;
    return;
  }

  els.matchBody.innerHTML = rows.map((row) => {
    const allianceClass = row.alliance === "Red" ? "pill--red" : "pill--blue";

    return `
      <tr>
        <td data-label="Match">
          <div class="match-title match-title--desktop">
            <strong>${formatMatchName(row)}</strong>
            <span>${row.tournamentLevel}</span>
          </div>
          ${formatMobileMatchCard(row)}
        </td>
        <td data-label="Competition">${escapeHtml(row.eventName)}</td>
        <td data-label="Alliance"><span class="pill ${allianceClass}">${row.alliance} ${row.station}</span></td>
        <td data-label="Teammates">${formatTeamRatings(row.partners)}</td>
        <td data-label="Opponents">${formatTeamRatings(row.opponents)}</td>
        <td data-label="Score">${formatScore(row)}</td>
        <td data-label="Result" class="${resultClass(row.result)}">${row.result}</td>
        <td data-label="Time">${formatDate(row.scheduledStartTime)}</td>
      </tr>
    `;
  }).join("");
}

function renderUpcomingMatch(nextMatch) {
  if (!nextMatch) {
    els.upcomingCard.innerHTML = `
      <div class="empty">No upcoming match is listed for this filter yet.</div>
    `;
    return;
  }

  const allianceClass = nextMatch.alliance === "Red" ? "pill--red" : "pill--blue";

  els.upcomingCard.innerHTML = `
    <article class="upcoming-match">
      <div class="upcoming-match__main">
        <span class="pill ${allianceClass}">${nextMatch.alliance} ${nextMatch.station}</span>
        <h3>${formatMatchName(nextMatch)}</h3>
        <p>${escapeHtml(nextMatch.eventName)} / ${nextMatch.tournamentLevel}</p>
      </div>
      <div class="upcoming-match__meta">
        <div>
          <span>Time</span>
          <strong>${formatDate(nextMatch.scheduledStartTime)}</strong>
        </div>
        <div>
          <span>Teammates</span>
          ${formatTeamRatings(nextMatch.partners)}
        </div>
      </div>
      <div class="upcoming-match__opponents">
        <span>Opponents</span>
        ${formatTeamRatings(nextMatch.opponents)}
      </div>
    </article>
  `;
}

function renderPicks() {
  const picks = getPickCandidates().slice(0, 10);
  const scope = state.picksEventFilter === "all"
    ? getSeasonLabel(state.year)
    : eventDisplayName(state.picksEventFilter);

  els.picksStatus.textContent = picks.length
    ? `Top ${picks.length} playoff alliance picks for ${scope}.`
    : `No pick data found for ${scope}.`;

  if (!picks.length) {
    els.picksList.innerHTML = `<div class="empty">No ranked pick options found yet.</div>`;
    return;
  }

  els.picksList.innerHTML = picks.map((pick, index) => `
    <article class="pick-card">
      <div class="pick-card__rank">#${index + 1}</div>
      <div class="pick-card__main">
        <button class="team-link pick-card__team" type="button" data-team-number="${pick.teamNumber}" data-event-key="${escapeHtml(pick.eventKey)}">
          <span>${pick.teamNumber}</span>
          ${escapeHtml(pick.name)}
        </button>
        <div class="pick-card__meta">${escapeHtml(pick.eventName)} / ${pick.record} / ${pick.winRate}% win rate / ${escapeHtml(pick.source)}</div>
        <div class="stars" aria-label="${pick.stars} out of 5 stars">${starRating(pick.stars)}</div>
      </div>
      <div class="pick-card__stats">
        <span>Rank <strong>${Number.isFinite(pick.rank) ? pick.rank : "--"}</strong></span>
        <span>OPR <strong>${Number.isFinite(pick.opr) ? pick.opr.toFixed(1) : "--"}</strong></span>
        <span>Score <strong>${Math.round(pick.pickScore * 100)}</strong></span>
      </div>
    </article>
  `).join("");
}

function renderRanking() {
  if (!els.rankingList) return;

  const eventKeyForRanking = state.rankingEventFilter;
  const rows = getRankingRows(eventKeyForRanking);
  const scope = eventKeyForRanking ? eventDisplayName(eventKeyForRanking) : getSeasonLabel(state.year);

  els.rankingStatus.textContent = rows.length
    ? `${rows.length} ranked team${rows.length === 1 ? "" : "s"} for ${scope}.`
    : `No ranking data found for ${scope}.`;

  if (!rows.length) {
    els.rankingList.innerHTML = `<div class="empty">No teams found for this competition yet.</div>`;
    return;
  }

  els.rankingList.innerHTML = rows.map((team, index) => `
    <article class="ranking-card ${team.teamNumber === TEAM_NUMBER ? "ranking-card--home" : ""}">
      <div class="ranking-card__number">${team.teamNumber}</div>
      <div class="ranking-card__main">
        <button class="team-link ranking-card__team" type="button" data-team-number="${team.teamNumber}" data-event-key="${escapeHtml(team.eventKey)}">
          ${escapeHtml(team.name)}
        </button>
        <div class="ranking-card__location">${escapeHtml(team.location || "Location unknown")}</div>
        <div class="pick-card__meta">Rank ${Number.isFinite(team.rank) ? `#${team.rank}` : `#${index + 1}`} / ${team.record} / ${team.winRate}% win rate</div>
        <div class="stars ranking-card__stars" aria-label="${team.stars} out of 5 stars">${starRating(team.stars) || "0 stars"}</div>
      </div>
      <div class="ranking-card__stats">
        <span>OPR <strong>${formatMaybeFixed(team.opr)}</strong></span>
        <span>Auto <strong>${formatMaybeFixed(team.autoOpr)}</strong></span>
        <span>Teleop <strong>${formatMaybeFixed(team.teleopOpr)}</strong></span>
        <span>Score <strong>${Math.round(team.pickScore * 100)}</strong></span>
      </div>
    </article>
  `).join("");
}

function getRankingRows(eventKeyForRanking) {
  if (!eventKeyForRanking) return [];

  const reports = normalizeCollection(state.eventTeamReports.get(eventKeyForRanking));
  const teamNumbers = new Set(reports.map((report) => Number(report?.teamNumber)).filter(Number.isFinite));

  state.teamEventStats.forEach((stats) => {
    if (stats.eventKey === eventKeyForRanking) teamNumbers.add(stats.teamNumber);
  });

  return [...teamNumbers]
    .map((teamNumber) => buildRankingRow(eventKeyForRanking, teamNumber, reports))
    .filter(Boolean)
    .sort((a, b) =>
      getSortableRank(a.rank) - getSortableRank(b.rank) ||
      b.pickScore - a.pickScore ||
      (b.opr ?? 0) - (a.opr ?? 0) ||
      a.teamNumber - b.teamNumber,
    );
}

function buildRankingRow(eventKeyForRanking, teamNumber, reports) {
  const candidate = buildPickCandidate(eventKeyForRanking, teamNumber, reports);
  const report = reports.find((entry) => Number(entry?.teamNumber) === teamNumber);
  const insight = state.eventTeamInsights.get(teamStatsKey(eventKeyForRanking, teamNumber));

  if (!candidate) return null;

  return {
    ...candidate,
    location: getReportTeamLocation(report, teamNumber),
    autoOpr: insight?.autoOpr,
    teleopOpr: insight?.teleopOpr,
  };
}

function getSortableRank(rank) {
  return Number.isFinite(rank) ? rank : Number.POSITIVE_INFINITY;
}

function formatMaybeFixed(value) {
  return Number.isFinite(value) ? value.toFixed(1) : "--";
}

function getPickCandidates() {
  const eventKeys = state.picksEventFilter === "all"
    ? getLoadedEvents().map((event) => event.key)
    : [state.picksEventFilter];
  const bestByTeam = new Map();

  eventKeys.forEach((key) => {
    const reports = normalizeCollection(state.eventTeamReports.get(key));
    const pickContext = buildPickEventContext(key, reports);
    const teamNumbers = new Set(reports.map((report) => Number(report?.teamNumber)).filter(Number.isFinite));

    state.teamEventStats.forEach((stats) => {
      if (stats.eventKey === key) teamNumbers.add(stats.teamNumber);
    });

    teamNumbers.forEach((teamNumber) => {
      if (teamNumber === TEAM_NUMBER) return;

      const current = buildPickCandidate(key, teamNumber, reports, pickContext);
      const previous = bestByTeam.get(teamNumber);

      if (current && (!previous || current.pickScore > previous.pickScore)) {
        bestByTeam.set(teamNumber, current);
      }
    });
  });

  return [...bestByTeam.values()].sort((a, b) =>
    b.pickScore - a.pickScore ||
    (b.opr ?? 0) - (a.opr ?? 0) ||
    (a.rank ?? Number.POSITIVE_INFINITY) - (b.rank ?? Number.POSITIVE_INFINITY) ||
    a.teamNumber - b.teamNumber,
  );
}

function buildPickCandidate(eventKeyForPick, teamNumber, reports, pickContext = null) {
  const context = pickContext ?? buildPickEventContext(eventKeyForPick, reports);
  return buildPickCandidateWithContext(eventKeyForPick, teamNumber, reports, context);
}

function buildPickCandidateWithContext(eventKeyForPick, teamNumber, reports, context) {
  const stats = state.teamEventStats.get(teamStatsKey(eventKeyForPick, teamNumber));
  const insight = state.eventTeamInsights.get(teamStatsKey(eventKeyForPick, teamNumber));
  const report = reports.find((entry) => Number(entry?.teamNumber) === teamNumber);
  const rank = state.teamEventRanks.get(teamStatsKey(eventKeyForPick, teamNumber))
    ?? insight?.rank
    ?? Number(report?.stats?.rank);
  const opr = stats?.opr ?? insight?.opr ?? getOprValue(report);
  const wins = stats?.wins ?? Number(report?.stats?.wins) ?? 0;
  const losses = stats?.losses ?? Number(report?.stats?.losses) ?? 0;
  const ties = stats?.ties ?? Number(report?.stats?.ties) ?? 0;
  const reportPlayed = Number(report?.stats?.qualMatchesPlayed);
  const played = Number.isFinite(stats?.played)
    ? stats.played
    : Number.isFinite(reportPlayed)
      ? reportPlayed
      : wins + losses + ties;
  const winRate = played ? (wins + ties * 0.5) / played : 0;
  const autoOpr = insight?.autoOpr ?? getAutoOprValue(report);
  const rankScore = Number.isFinite(insight?.rankScore)
    ? insight.rankScore
    : getLinearRankScore(rank, context.teamCount);
  const oprScore = Number.isFinite(insight?.oprScore)
    ? insight.oprScore
    : percentileScore(opr, context.oprValues);
  const autoOprScore = Number.isFinite(insight?.autoOprScore)
    ? insight.autoOprScore
    : percentileScore(autoOpr, context.autoOprValues);
  const winRateScore = Number.isFinite(insight?.winRateScore)
    ? insight.winRateScore
    : percentileScore(winRate, context.winRateValues);
  const reliabilityScore = getPickReliabilityScore({ played, opr, rank, report, insight });
  const pickScore = weightedRatingScore([
    { value: rankScore, weight: 0.38 },
    { value: winRateScore, weight: 0.28 },
    { value: oprScore, weight: 0.22 },
    { value: autoOprScore, weight: 0.06 },
    { value: reliabilityScore, weight: 0.06 },
  ]);

  if (!Number.isFinite(pickScore)) return null;

  return {
    teamNumber,
    name: state.teamNames.get(teamNumber) ?? getReportTeamName(report) ?? `Team ${teamNumber}`,
    eventKey: eventKeyForPick,
    eventName: eventDisplayName(eventKeyForPick),
    rank,
    opr,
    stars: stats?.stars ?? insight?.stars ?? Math.round(pickScore * 5),
    record: `${wins}-${losses}-${ties}`,
    winRate: Math.round(winRate * 100),
    pickScore,
    source: "Pick score: rank + record + OPR",
  };
}

function buildPickEventContext(eventKeyForPick, reports) {
  const teamCountFromReports = normalizeCollection(reports).length;
  const teamCountFromStats = [...state.teamEventStats.values()]
    .filter((stats) => stats.eventKey === eventKeyForPick).length;
  const valuesFromReports = normalizeCollection(reports);
  const valuesFromInsights = [...state.eventTeamInsights.entries()]
    .filter(([key]) => key.startsWith(`${eventKeyForPick}:`))
    .map(([, insight]) => insight);
  const statsRows = [...state.teamEventStats.values()]
    .filter((stats) => stats.eventKey === eventKeyForPick);

  return {
    teamCount: Math.max(teamCountFromReports, teamCountFromStats, valuesFromInsights.length),
    oprValues: finiteValues([
      ...valuesFromReports.map((report) => getOprValue(report)),
      ...valuesFromInsights.map((insight) => insight.opr),
      ...statsRows.map((stats) => stats.opr),
    ]),
    autoOprValues: finiteValues([
      ...valuesFromReports.map((report) => getAutoOprValue(report)),
      ...valuesFromInsights.map((insight) => insight.autoOpr),
    ]),
    winRateValues: finiteValues([
      ...valuesFromReports.map((report) => getReportWinRate(report)),
      ...valuesFromInsights.map((insight) => insight.winRate),
      ...statsRows.map((stats) => stats.winRate),
    ]),
  };
}

function finiteValues(values) {
  return values
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value));
}

function getLinearRankScore(rank, teamCount) {
  if (!Number.isFinite(rank) || !Number.isFinite(teamCount) || teamCount <= 1) return null;
  return Math.max(0, Math.min(1, 1 - ((rank - 1) / (teamCount - 1))));
}

function getPickReliabilityScore({ played, opr, rank, report, insight }) {
  let score = 0;

  if (Number.isFinite(opr)) score += 0.36;
  if (Number.isFinite(rank)) score += 0.28;
  if (report || insight) score += 0.18;
  score += Math.min(0.18, Math.max(0, played) / 5 * 0.18);

  return Math.max(0, Math.min(1, score));
}

function renderAllianceSimulator() {
  if (!els.simList) return;

  const result = getAllianceSimulation();
  const scope = state.simEventFilter ? eventDisplayName(state.simEventFilter) : getSeasonLabel(state.year);

  if (!result.partner) {
    els.simStatus.textContent = `No partner options found for ${scope}.`;
    els.simList.innerHTML = `<div class="empty">Choose a competition with team ranking data first.</div>`;
    return;
  }

  els.simStatus.textContent = result.beatingAlliances.length
    ? `${result.beatingAlliances.length} alliance combo${result.beatingAlliances.length === 1 ? "" : "s"} project above 7305 + ${result.partner.teamNumber} at ${scope}.`
    : `7305 + ${result.partner.teamNumber} projects above every other two-team alliance at ${scope}.`;

  const threatRows = result.beatingAlliances.length
    ? result.beatingAlliances.slice(0, 12).map((alliance, index) => `
        <article class="sim-card">
          <div class="sim-card__rank">#${index + 1}</div>
          <div class="sim-card__main">
            <div class="sim-card__teams">
              ${formatSimulatorTeamButton(alliance.teams[0], state.simEventFilter)}
              <span>+</span>
              ${formatSimulatorTeamButton(alliance.teams[1], state.simEventFilter)}
            </div>
            <div class="pick-card__meta">Projected edge +${Math.round((alliance.score - result.ourAlliance.score) * 100)} / ${starRating(Math.round(alliance.score * 5)) || "0 stars"}</div>
          </div>
          <div class="pick-card__stats">
            <span>Score <strong>${Math.round(alliance.score * 100)}</strong></span>
            <span>OPR <strong>${formatAllianceOpr(alliance)}</strong></span>
            <span>Ranks <strong>${formatAllianceRanks(alliance)}</strong></span>
          </div>
        </article>
      `).join("")
    : `<div class="empty">No alliance combo projects above your pick.</div>`;

  els.simList.innerHTML = `
    <article class="sim-summary-card">
      <div>
        <span>Your alliance</span>
        <strong>7305 + ${result.partner.teamNumber}</strong>
        <small>${escapeHtml(result.partner.name)} / ${starRating(Math.round(result.ourAlliance.score * 5)) || "0 stars"}</small>
      </div>
      <div class="pick-card__stats">
        <span>Score <strong>${Math.round(result.ourAlliance.score * 100)}</strong></span>
        <span>OPR <strong>${formatAllianceOpr(result.ourAlliance)}</strong></span>
        <span>Rank <strong>${Number.isFinite(result.partner.rank) ? result.partner.rank : "--"}</strong></span>
      </div>
    </article>
    ${threatRows}
  `;
}

function renderTeamSearch() {
  if (!els.teamSearchResults) return;

  const query = (state.teamSearchQuery || "").trim().toLowerCase();

  if (!query) {
    els.teamSearchResults.innerHTML = "";
    return;
  }

  const matches = getTeamSearchRows(query).slice(0, 12);

  if (!matches.length) {
    els.teamSearchResults.innerHTML = `<div class="empty">No teams found for "${escapeHtml(state.teamSearchQuery)}".</div>`;
    return;
  }

  els.teamSearchResults.innerHTML = matches.map((team) => `
    <article class="team-search-card">
      <div class="team-search-card__main">
        <span>#${team.teamNumber}</span>
        <strong>${escapeHtml(team.name)}</strong>
        <small>${escapeHtml(team.eventLabel)} / ${team.record} / Season ${team.seasonRecord}</small>
        ${team.notes.length
          ? `<p>${escapeHtml(team.notes[0].notes)}</p>`
          : `<p class="team-search-card__empty-note">No saved scouting notes yet.</p>`}
      </div>
      <div class="team-search-card__rating">
        <span class="stars" aria-label="${team.stars} out of 5 stars">${starRating(team.stars) || "0 stars"}</span>
        <small>${team.notes.length} note${team.notes.length === 1 ? "" : "s"}</small>
      </div>
      <button class="button button--small team-link" type="button" data-team-number="${team.teamNumber}" data-event-key="${escapeHtml(team.eventKey)}">View Team</button>
    </article>
  `).join("");
}

function getTeamSearchRows(query) {
  return [...collectSearchTeamNumbers()]
    .map((teamNumber) => buildTeamSearchRow(teamNumber))
    .filter(Boolean)
    .filter((team) => team.searchText.includes(query))
    .sort((a, b) =>
      Number(b.numberStartsWithQuery) - Number(a.numberStartsWithQuery) ||
      Number(b.nameIncludesQuery) - Number(a.nameIncludesQuery) ||
      b.notes.length - a.notes.length ||
      b.score - a.score ||
      a.teamNumber - b.teamNumber,
    );
}

function collectSearchTeamNumbers() {
  const teams = new Set();

  state.teamNames.forEach((_, teamNumber) => {
    if (Number.isFinite(Number(teamNumber))) teams.add(Number(teamNumber));
  });

  state.teamEventStats.forEach((record) => {
    if (Number.isFinite(record.teamNumber)) teams.add(Number(record.teamNumber));
  });

  state.eventTeamInsights.forEach((_, key) => {
    const { teamNumber } = parseTeamStatsKey(key);
    if (Number.isFinite(teamNumber)) teams.add(teamNumber);
  });

  Object.values(getAutoStorage()).forEach((teamRecord) => {
    const parsedNumber = getTeamNumberFromAutoRecord(teamRecord);
    if (Number.isFinite(parsedNumber)) teams.add(parsedNumber);
  });

  return teams;
}

function buildTeamSearchRow(teamNumber) {
  if (!Number.isFinite(teamNumber)) return null;

  const query = state.teamSearchQuery.trim().toLowerCase();
  const name = state.teamNames.get(teamNumber) ?? getAutoStorageLabelForTeam(teamNumber) ?? `Team ${teamNumber}`;
  const history = getTeamEventHistory(teamNumber);
  const latest = history[0];
  const seasonRecord = getTeamSeasonRecord(teamNumber);
  const notes = getAutosForTeam(teamNumber, name)
    .filter((autoRecord) => autoRecord.notes)
    .map((autoRecord) => ({
      notes: autoRecord.notes,
      gameLabel: autoRecord.gameLabel || getAutoGameLabel(autoRecord.gameKey),
      addedDate: autoRecord.addedDate || "",
    }));
  const eventKeyForCard = latest?.eventKey ?? getFirstKnownEventKey();
  const stars = latest?.stars ?? getAverageSearchStars(teamNumber) ?? 0;
  const record = latest?.record ?? "--";
  const eventLabel = latest?.eventName ?? "No loaded competition";
  const searchText = [
    teamNumber,
    name,
    record,
    seasonRecord,
    eventLabel,
    ...notes.flatMap((note) => [note.notes, note.gameLabel, note.addedDate]),
  ].join(" ").toLowerCase();

  return {
    teamNumber,
    name,
    record,
    seasonRecord,
    eventKey: eventKeyForCard,
    eventLabel,
    stars,
    score: stars + notes.length * 0.25 + (latest ? 1 : 0),
    notes,
    searchText,
    numberStartsWithQuery: String(teamNumber).startsWith(query),
    nameIncludesQuery: name.toLowerCase().includes(query),
  };
}

function getTeamSeasonRecord(teamNumber) {
  const totals = { wins: 0, losses: 0, ties: 0, played: 0 };

  state.teamEventStats.forEach((record) => {
    if (record.teamNumber !== teamNumber) return;
    totals.wins += record.wins || 0;
    totals.losses += record.losses || 0;
    totals.ties += record.ties || 0;
    totals.played += record.played || 0;
  });

  return totals.played ? `${totals.wins}-${totals.losses}-${totals.ties}` : "--";
}

function getAverageSearchStars(teamNumber) {
  const stars = [];

  state.teamEventStats.forEach((record) => {
    if (record.teamNumber === teamNumber && Number.isFinite(record.stars)) stars.push(record.stars);
  });

  if (!stars.length) return null;
  return Math.round(stars.reduce((sum, value) => sum + value, 0) / stars.length);
}

function getTeamNumberFromAutoRecord(teamRecord) {
  const labelNumber = String(teamRecord?.label || "").match(/\d{2,6}/)?.[0];
  return labelNumber ? Number(labelNumber) : null;
}

function getAutoStorageLabelForTeam(teamNumber) {
  return Object.values(getAutoStorage()).find((teamRecord) =>
    getTeamNumberFromAutoRecord(teamRecord) === teamNumber
  )?.label;
}

function getFirstKnownEventKey() {
  return state.participation.length ? eventKey(state.participation[0]) : "";
}

function getAllianceSimulation() {
  const eventKeyForSim = state.simEventFilter;
  const candidates = getSimulatorPartners(eventKeyForSim);
  const clague = getSimulatorTeam(eventKeyForSim, TEAM_NUMBER);
  const partner = candidates.find((candidate) => String(candidate.teamNumber) === String(state.simPartnerTeam))
    ?? candidates[0]
    ?? null;

  if (!eventKeyForSim || !clague || !partner) {
    return { partner: null, ourAlliance: null, beatingAlliances: [] };
  }

  const ourAlliance = buildSimAlliance([clague, partner]);
  const opponentPool = candidates.filter((candidate) => candidate.teamNumber !== partner.teamNumber);
  const beatingAlliances = [];

  for (let firstIndex = 0; firstIndex < opponentPool.length; firstIndex += 1) {
    for (let secondIndex = firstIndex + 1; secondIndex < opponentPool.length; secondIndex += 1) {
      const alliance = buildSimAlliance([opponentPool[firstIndex], opponentPool[secondIndex]]);

      if (alliance.score > ourAlliance.score) {
        beatingAlliances.push(alliance);
      }
    }
  }

  beatingAlliances.sort((a, b) =>
    b.score - a.score ||
    Number(b.oprTotal) - Number(a.oprTotal),
  );

  return { partner, ourAlliance, beatingAlliances };
}

function getSimulatorPartners(eventKeyForSim) {
  if (!eventKeyForSim) return [];

  const reports = normalizeCollection(state.eventTeamReports.get(eventKeyForSim));
  const teamNumbers = new Set(reports.map((report) => Number(report?.teamNumber)).filter(Number.isFinite));

  state.teamEventStats.forEach((stats) => {
    if (stats.eventKey === eventKeyForSim) teamNumbers.add(stats.teamNumber);
  });

  return [...teamNumbers]
    .filter((teamNumber) => teamNumber !== TEAM_NUMBER)
    .map((teamNumber) => getSimulatorTeam(eventKeyForSim, teamNumber))
    .filter(Boolean)
    .sort((a, b) =>
      b.pickScore - a.pickScore ||
      (b.opr ?? 0) - (a.opr ?? 0) ||
      (a.rank ?? Number.POSITIVE_INFINITY) - (b.rank ?? Number.POSITIVE_INFINITY),
    );
}

function getSimulatorTeam(eventKeyForSim, teamNumber) {
  const reports = normalizeCollection(state.eventTeamReports.get(eventKeyForSim));
  return buildPickCandidate(eventKeyForSim, teamNumber, reports);
}

function buildSimAlliance(teams) {
  const score = weightedRatingScore([
    { value: averageFinite(teams.map((team) => team.pickScore)), weight: 0.68 },
    { value: Math.min(1, sumFinite(teams.map((team) => team.opr)) / 220), weight: 0.22 },
    { value: averageFinite(teams.map((team) => Number.isFinite(team.rank) ? 1 / Math.max(team.rank, 1) : null)), weight: 0.1 },
  ]);

  return {
    teams,
    score: Number.isFinite(score) ? score : 0,
    oprTotal: sumFinite(teams.map((team) => team.opr)),
  };
}

function averageFinite(values) {
  const finiteValues = values.filter(Number.isFinite);
  return finiteValues.length
    ? finiteValues.reduce((sum, value) => sum + value, 0) / finiteValues.length
    : null;
}

function sumFinite(values) {
  return values.filter(Number.isFinite).reduce((sum, value) => sum + value, 0);
}

function formatSimulatorTeamButton(team, eventKeyForSim) {
  return `
    <button class="team-link sim-team-link" type="button" data-team-number="${team.teamNumber}" data-event-key="${escapeHtml(eventKeyForSim)}">
      <span>${team.teamNumber}</span>
      ${escapeHtml(team.name)}
    </button>
  `;
}

function formatAllianceOpr(alliance) {
  return alliance.teams
    .map((team) => Number.isFinite(team.opr) ? team.opr.toFixed(1) : "--")
    .join(" + ");
}

function formatAllianceRanks(alliance) {
  return alliance.teams
    .map((team) => Number.isFinite(team.rank) ? `#${team.rank}` : "--")
    .join(" + ");
}

async function openTeamDetail(teamNumber, eventKeyForCard) {
  state.selectedTeam = {
    teamNumber,
    eventKey: eventKeyForCard,
    loading: true,
  };
  renderTeamDetail();
  els.teamDetailPanel.scrollIntoView({ behavior: "smooth", block: "start" });

  try {
    await loadTeamSeasonEvents(teamNumber);
  } catch (error) {
    console.warn(`Could not load season events for ${teamNumber}`, error);
  } finally {
    if (state.selectedTeam?.teamNumber === teamNumber) {
      state.selectedTeam.loading = false;
      renderTeamDetail();
    }
  }
}

async function loadTeamSeasonEvents(teamNumber) {
  const cacheKey = `${state.year}:${teamNumber}`;
  if (state.teamSeasonEventCache.has(cacheKey)) return;

  const season = ftcScoutSeasonForGameYear(state.year);
  const matches = normalizeCollection(
    await getJson(`${API_ROOT}/teams/${teamNumber}/matches?season=${season}`),
  );
  const eventKeys = [...new Set(matches.map((match) => `${match.season}:${match.eventCode}`))];
  const requests = eventKeys.map(async (key) => {
    const [eventSeason, eventCode] = key.split(":");
    const requestsForEvent = [];

    if (!state.events.has(key)) {
      requestsForEvent.push(
        getJson(`${API_ROOT}/events/${eventSeason}/${eventCode}`)
          .then((eventInfo) => state.events.set(key, eventInfo)),
      );
    }

    if (!state.eventTeamReports.has(key)) {
      requestsForEvent.push(
        getJson(`${API_ROOT}/events/${eventSeason}/${eventCode}/teams`)
          .then((reports) => state.eventTeamReports.set(key, normalizeCollection(reports))),
      );
    }

    requestsForEvent.push(
      getJson(`${API_ROOT}/events/${eventSeason}/${eventCode}/matches`)
        .then((matchesResponse) => {
          normalizeCollection(matchesResponse).forEach((match) => {
            state.details.set(`${match.eventSeason}:${eventCode}:${match.id}`, match);
          });
        }),
    );

    await Promise.allSettled(requestsForEvent);
  });

  await Promise.allSettled(requests);
  state.eventTeamInsights = buildEventTeamInsights();
  state.teamEventStats = buildTeamEventStats();
  state.teamEventRanks = buildTeamEventRanks();
  state.teamSeasonEventCache.set(cacheKey, true);
}

function renderTeamDetail() {
  if (!state.selectedTeam?.teamNumber) {
    els.teamDetailPanel.hidden = true;
    els.teamDetailBody.innerHTML = "";
    return;
  }

  const teamNumber = state.selectedTeam.teamNumber;
  const teamName = state.teamNames.get(teamNumber) ?? `Team ${teamNumber}`;
  const eventKeyForCard = getBestDetailEventKey(teamNumber, state.selectedTeam.eventKey);
  const insight = state.eventTeamInsights.get(teamStatsKey(eventKeyForCard, teamNumber));
  const stats = state.teamEventStats.get(teamStatsKey(eventKeyForCard, teamNumber));
  const rows = getTeamEventHistory(teamNumber);
  const savedAutos = getAutosForTeam(teamNumber, teamName);
  const detailStars = stats?.stars ?? insight?.stars ?? 0;
  const scheduleStrength = getScheduleStrengthForTeam(teamNumber, eventKeyForCard);
  const scheduleStars = scheduleStrength.matches
    ? starRating(scheduleStrength.stars) || "0 stars"
    : "No matches";
  const autoRows = savedAutos.length
    ? savedAutos.map((autoRecord) => `
        <article class="team-auto-card">
          ${safeAutoPhotoSrc(autoRecord.robotPhoto) ? `<img class="team-auto-card__photo" src="${safeAutoPhotoSrc(autoRecord.robotPhoto)}" alt="${escapeHtml(autoRecord.label)} robot">` : ""}
          <div>
            <span>${escapeHtml(autoRecord.autoName || "Default auto")} / ${escapeHtml(autoRecord.gameLabel || getAutoGameLabel(autoRecord.gameKey))}</span>
            <strong>${escapeHtml(autoRecord.addedDate || "No date")}</strong>
            <small>${escapeHtml(autoRecord.label)} ScoutingForm${autoRecord.motorRpm ? ` / ${escapeHtml(autoRecord.motorRpm)}` : ""}</small>
            <p class="team-auto-card__notes"><strong>How Many Tips in TeleOp:</strong> ${escapeHtml(autoRecord.notes || "Not recorded")}</p>
            <p class="team-auto-card__notes"><strong>How Many In Auto:</strong> ${escapeHtml(autoRecord.autoNotes || "Not recorded")}</p>
            ${autoRecord.ballType ? `<p class="team-auto-card__notes"><strong>Balls:</strong> ${escapeHtml(autoRecord.ballType)}</p>` : ""}
          </div>
          <div class="team-auto-card__actions">
            <button class="button button--small auto-view-button" type="button" data-team-key="${escapeHtml(autoRecord.teamKey)}" data-game-key="${escapeHtml(autoRecord.gameKey)}">View Form</button>
            <button class="button button--dark button--small auto-delete-button" type="button" data-team-key="${escapeHtml(autoRecord.teamKey)}" data-game-key="${escapeHtml(autoRecord.gameKey)}">Delete Form</button>
          </div>
        </article>
      `).join("")
    : `<div class="empty">No saved ScoutingForms for this team yet.</div>`;
  const rankRows = rows.length
    ? rows.map((row) => `
        <tr>
          <td data-label="Competition">${escapeHtml(row.eventName)}</td>
          <td data-label="Rank">${Number.isFinite(row.rank) ? row.rank : "--"}</td>
          <td data-label="OPR">${Number.isFinite(row.opr) ? row.opr.toFixed(1) : "--"}</td>
          <td data-label="Auto OPR">${Number.isFinite(row.autoOpr) ? row.autoOpr.toFixed(1) : "--"}</td>
          <td data-label="Teleop OPR">${Number.isFinite(row.teleopOpr) ? row.teleopOpr.toFixed(1) : "--"}</td>
          <td data-label="Record">${row.record}</td>
          <td data-label="Stars"><span class="stars">${starRating(row.stars) || "0 stars"}</span></td>
        </tr>
      `).join("")
    : `<tr><td colspan="7" class="empty">No past competition ranking data found for this team.</td></tr>`;

  els.teamDetailPanel.hidden = false;
  els.teamDetailTitle.textContent = `${teamName} #${teamNumber}`;
  els.teamDetailBody.innerHTML = `
    ${state.selectedTeam.loading ? `<div class="team-detail__loading">Loading all ${getSeasonLabel(state.year)} competitions for this team...</div>` : ""}
    <div class="team-detail__stats">
      <article>
        <span>Competition</span>
        <strong>${escapeHtml(eventDisplayName(eventKeyForCard))}</strong>
      </article>
      <article>
        <span>Total OPR</span>
        <strong>${formatNumber(insight?.opr)}</strong>
      </article>
      <article>
        <span>Auto OPR</span>
        <strong>${formatNumber(insight?.autoOpr)}</strong>
      </article>
      <article>
        <span>Teleop OPR</span>
        <strong>${formatNumber(insight?.teleopOpr)}</strong>
      </article>
      <article>
        <span>Rank</span>
        <strong>${Number.isFinite(insight?.rank) ? insight.rank : "--"}</strong>
      </article>
      <article>
        <span>Stars</span>
        <strong>${starRating(detailStars) || "0 stars"}</strong>
      </article>
      <article>
        <span>Strength of Schedule</span>
        <strong>${scheduleStars}</strong>
      </article>
    </div>
    <section class="team-auto-list" aria-label="Saved ScoutingForms">
      <div class="team-auto-list__header">
        <h3>Saved ScoutingForms</h3>
        <span>${savedAutos.length} saved</span>
      </div>
      ${autoRows}
    </section>
    <div class="team-detail__table-wrap">
      <table class="team-detail__table">
        <thead>
          <tr>
            <th>Past Competition</th>
            <th>Rank</th>
            <th>OPR</th>
            <th>Auto OPR</th>
            <th>Teleop OPR</th>
            <th>Record</th>
            <th>Stars</th>
          </tr>
        </thead>
        <tbody>${rankRows}</tbody>
      </table>
    </div>
  `;
}

function getBestDetailEventKey(teamNumber, preferredEventKey) {
  if (state.eventTeamInsights.has(teamStatsKey(preferredEventKey, teamNumber))) {
    return preferredEventKey;
  }

  const history = getTeamEventHistory(teamNumber);
  return history[0]?.eventKey ?? preferredEventKey;
}

function getTeamEventHistory(teamNumber) {
  const rows = [];

  state.eventTeamInsights.forEach((insight, key) => {
    const { eventKey: keyEvent, teamNumber: keyTeam } = parseTeamStatsKey(key);
    if (keyTeam !== teamNumber) return;

    const stats = state.teamEventStats.get(key);
    rows.push({
      eventKey: keyEvent,
      eventName: eventDisplayName(keyEvent),
      eventTime: eventSortTime(keyEvent),
      rank: insight.rank,
      opr: insight.opr,
      autoOpr: insight.autoOpr,
      teleopOpr: insight.teleopOpr,
      record: stats
        ? `${stats.wins}-${stats.losses}-${stats.ties}`
        : Number.isFinite(insight.played)
          ? `${insight.wins}-${insight.losses}-${insight.ties}`
          : "--",
      stars: stats?.stars ?? insight.stars ?? 0,
    });
  });

  return rows.sort((a, b) => b.eventTime - a.eventTime);
}

function parseTeamStatsKey(key) {
  const parts = key.split(":");
  return {
    eventKey: `${parts[0]}:${parts[1]}`,
    teamNumber: Number(parts[2]),
  };
}

function getUpcomingMatch(rows) {
  return rows
    .filter((row) => isUpcoming(row))
    .sort((a, b) => getTime(a.scheduledStartTime) - getTime(b.scheduledStartTime))[0];
}

function eventKey(match) {
  return `${match.season}:${match.eventCode}`;
}

function eventName(match) {
  return state.events.get(eventKey(match))?.name ?? match.eventCode;
}

function detailEventKey(match) {
  return `${match.eventSeason}:${match.eventCode}`;
}

function teamStatsKey(key, teamNumber) {
  return `${key}:${teamNumber}`;
}

function eventDisplayName(key) {
  if (!key) return "Selected competition";
  return state.events.get(key)?.name ?? key.split(":")[1] ?? key;
}

function eventSortTime(key) {
  const event = state.events.get(key);
  const value = event?.end ?? event?.start ?? event?.dateEnd ?? event?.dateStart ?? event?.createdAt;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? Number.NEGATIVE_INFINITY : time;
}

function buildEventTeamInsights() {
  const insights = new Map();

  state.eventTeamReports.forEach((reports, key) => {
    const rows = normalizeCollection(reports);
    const nonPenaltyOprValues = rows
      .map((report) => getOprValue(report))
      .filter((value) => Number.isFinite(value));
    const autoOprValues = rows
      .map((report) => getAutoOprValue(report))
      .filter((value) => Number.isFinite(value));
    const winRateValues = rows
      .map((report) => getReportWinRate(report))
      .filter((value) => Number.isFinite(value));
    const teamCount = rows.length;

    rows.forEach((report) => {
      const teamNumber = report.teamNumber;
      const rank = Number(report?.stats?.rank);
      const opr = getOprValue(report);
      const autoOpr = getAutoOprValue(report);
      const rankScore = Number.isFinite(rank) && teamCount > 1
        ? 1 - ((rank - 1) / (teamCount - 1))
        : null;
      const oprScore = percentileScore(opr, nonPenaltyOprValues);
      const autoOprScore = percentileScore(autoOpr, autoOprValues);
      const wins = Number(report?.stats?.wins) || 0;
      const losses = Number(report?.stats?.losses) || 0;
      const ties = Number(report?.stats?.ties) || 0;
      const played = Number(report?.stats?.qualMatchesPlayed) || wins + losses + ties;
      const winRate = getReportWinRate(report);
      const winRateScore = percentileScore(winRate, winRateValues);
      const partnerAdjustedWinRate = getPartnerAdjustedWinRate(key, teamNumber, winRate);
      const ratingScore = weightedRatingScore([
        { value: oprScore, weight: 0.65 },
        { value: rankScore, weight: 0.15 },
        { value: autoOprScore, weight: 0.15 },
        { value: winRateScore, weight: 0.05 },
      ]);

      insights.set(teamStatsKey(key, teamNumber), {
        rank,
        opr,
        autoOpr,
        teleopOpr: Number(report?.stats?.opr?.dcPoints),
        wins,
        losses,
        ties,
        played,
        oprScore,
        autoOprScore,
        rankScore,
        winRate,
        winRateScore,
        partnerAdjustedWinRate,
        ratingScore,
        stars: Number.isFinite(ratingScore) ? Math.round(ratingScore * 5) : null,
        source: "65% non-penalty OPR, 15% rank, 15% auto OPR, 5% win-rate percentiles",
      });
    });
  });

  return insights;
}

function getOprValue(report) {
  return Number(report?.stats?.opr?.totalPointsNp ?? report?.stats?.opr?.totalPoints);
}

function getAutoOprValue(report) {
  return Number(report?.stats?.opr?.autoPoints);
}

function getReportWinRate(report) {
  const wins = Number(report?.stats?.wins) || 0;
  const losses = Number(report?.stats?.losses) || 0;
  const ties = Number(report?.stats?.ties) || 0;
  const played = Number(report?.stats?.qualMatchesPlayed) || wins + losses + ties;

  return played ? (wins + ties * 0.5) / played : null;
}

function percentileScore(value, values) {
  if (!Number.isFinite(value) || !values.length) return null;
  if (values.length === 1) return 1;

  const sortedValues = [...values].sort((a, b) => a - b);
  const belowOrEqual = sortedValues.filter((entry) => entry <= value).length;
  return Math.max(0, Math.min(1, (belowOrEqual - 1) / (sortedValues.length - 1)));
}

function getReportTeamName(report) {
  return report?.team?.name
    ?? report?.name
    ?? report?.teamName
    ?? report?.nickname
    ?? report?.displayName
    ?? null;
}

function getReportTeamLocation(report, teamNumber) {
  const profile = state.teamProfiles.get(teamNumber);
  const team = {
    ...(profile ?? {}),
    ...(report ?? {}),
    ...(report?.team ?? {}),
  };
  const city = team.city ?? team.town ?? team.location?.city;
  const region = team.state ?? team.stateProv ?? team.province ?? team.location?.state;
  const country = team.country ?? team.location?.country;
  const fullLocation = team.locationName ?? team.location?.name ?? team.location;

  if (typeof fullLocation === "string" && fullLocation.trim()) {
    return fullLocation.trim();
  }

  return [city, region, country].filter(Boolean).join(", ");
}

function getPartnerAdjustedWinRate(key, teamNumber, fallbackWinRate) {
  const matches = getEventMatches(key).filter((match) =>
    (match.teams ?? []).some((team) => team.teamNumber === teamNumber),
  );
  const ownOpr = state.eventTeamInsights.get(teamStatsKey(key, teamNumber))?.opr
    ?? getReportOpr(key, teamNumber);

  if (!matches.length || !Number.isFinite(ownOpr)) return fallbackWinRate;

  let score = 0;
  let played = 0;

  matches.forEach((match) => {
    const redScore = match?.scores?.red?.totalPoints;
    const blueScore = match?.scores?.blue?.totalPoints;
    const team = (match.teams ?? []).find((entry) => entry.teamNumber === teamNumber);

    if (!team || !Number.isFinite(redScore) || !Number.isFinite(blueScore)) return;

    const teamScore = team.alliance === "Red" ? redScore : blueScore;
    const otherScore = team.alliance === "Red" ? blueScore : redScore;
    const resultValue = teamScore > otherScore ? 1 : teamScore === otherScore ? 0.5 : 0;
    const partnerOprs = (match.teams ?? [])
      .filter((entry) => entry.alliance === team.alliance && entry.teamNumber !== teamNumber)
      .map((entry) => getReportOpr(key, entry.teamNumber))
      .filter((value) => Number.isFinite(value));
    const partnerAverage = partnerOprs.length
      ? partnerOprs.reduce((sum, value) => sum + value, 0) / partnerOprs.length
      : null;
    const teammateFactor = getTeammateFactor(ownOpr, partnerAverage);

    score += resultValue * teammateFactor;
    played += 1;
  });

  return played ? score / played : fallbackWinRate;
}

function getEventMatches(key) {
  const [eventSeason, eventCode] = key.split(":");
  return [...state.details.values()].filter((match) =>
    Number(match?.eventSeason) === Number(eventSeason) && match?.eventCode === eventCode,
  );
}

function getReportOpr(key, teamNumber) {
  const report = normalizeCollection(state.eventTeamReports.get(key))
    .find((entry) => entry.teamNumber === teamNumber);

  return getOprValue(report);
}

function getTeammateFactor(ownOpr, partnerAverage) {
  if (!Number.isFinite(partnerAverage)) return 1;
  if (partnerAverage <= 0) return 1.25;
  if (partnerAverage < ownOpr) return Math.min(1.25, Math.sqrt(ownOpr / partnerAverage));

  return Math.max(0.45, Math.min(1, ownOpr / partnerAverage));
}

function weightedRatingScore(parts) {
  const validParts = parts.filter((part) => Number.isFinite(part.value));
  const totalWeight = validParts.reduce((sum, part) => sum + part.weight, 0);

  if (!totalWeight) return null;
  const score = validParts.reduce((sum, part) => sum + part.value * part.weight, 0) / totalWeight;
  return Math.max(0, Math.min(1, score));
}

function buildTeamEventStats() {
  const stats = new Map();

  state.details.forEach((match) => {
    const redScore = match?.scores?.red?.totalPoints;
    const blueScore = match?.scores?.blue?.totalPoints;
    const key = detailEventKey(match);

    if (!isDetailInGameYear(match)) return;
    if (!Number.isFinite(redScore) || !Number.isFinite(blueScore)) return;

    (match.teams ?? []).forEach((team) => {
      const currentKey = teamStatsKey(key, team.teamNumber);
      const current = stats.get(currentKey) ?? {
        eventKey: key,
        teamNumber: team.teamNumber,
        wins: 0,
        losses: 0,
        ties: 0,
        played: 0,
      };
      const teamScore = team.alliance === "Red" ? redScore : blueScore;
      const otherScore = team.alliance === "Red" ? blueScore : redScore;

      current.played += 1;
      if (teamScore > otherScore) current.wins += 1;
      if (teamScore < otherScore) current.losses += 1;
      if (teamScore === otherScore) current.ties += 1;
      stats.set(currentKey, current);
    });
  });

  stats.forEach((record) => {
    const insight = state.eventTeamInsights.get(teamStatsKey(record.eventKey, record.teamNumber));

    record.winRate = record.played
      ? (record.wins + record.ties * 0.5) / record.played
      : 0;
    record.opr = insight?.opr ?? null;
    record.ratingScore = Number.isFinite(insight?.ratingScore) ? insight.ratingScore : record.winRate;
    record.ratingSource = insight?.source ?? "Match record";
    record.stars = Math.round(record.ratingScore * 5);
  });

  return stats;
}

function buildTeamEventRanks() {
  const ranks = new Map();
  const groupedStats = new Map();

  state.teamEventStats.forEach((record) => {
    const insight = state.eventTeamInsights.get(teamStatsKey(record.eventKey, record.teamNumber));

    if (Number.isFinite(insight?.rank)) {
      ranks.set(teamStatsKey(record.eventKey, record.teamNumber), insight.rank);
      return;
    }

    const records = groupedStats.get(record.eventKey) ?? [];
    records.push(record);
    groupedStats.set(record.eventKey, records);
  });

  groupedStats.forEach((records, key) => {
    records
      .sort((a, b) =>
        b.winRate - a.winRate ||
        b.wins - a.wins ||
        a.losses - b.losses ||
        Number(a.teamNumber) - Number(b.teamNumber),
      )
      .forEach((record, index) => {
        ranks.set(teamStatsKey(key, record.teamNumber), index + 1);
      });
  });

  return ranks;
}

function getTeamRating(teamNumber, matchEntry) {
  const currentEventKey = eventKey(matchEntry);
  const currentKey = teamStatsKey(currentEventKey, teamNumber);
  const currentStats = state.teamEventStats.get(currentKey);
  const resolved = currentStats?.played
    ? {
        stats: currentStats,
        rank: state.teamEventRanks.get(currentKey),
        sourceEventName: eventName(matchEntry),
        isFallback: false,
      }
    : findPreviousTeamEventRating(teamNumber, currentEventKey);

  return {
    teamNumber,
    eventKey: resolved?.stats?.eventKey ?? currentEventKey,
    name: state.teamNames.get(teamNumber) ?? `Team ${teamNumber}`,
    ...resolved,
  };
}

function findPreviousTeamEventRating(teamNumber, currentEventKey) {
  const currentTime = eventSortTime(currentEventKey);
  const candidates = [];

  state.teamEventStats.forEach((stats) => {
    if (stats.teamNumber !== teamNumber || stats.eventKey === currentEventKey || !stats.played) return;

    const eventTime = eventSortTime(stats.eventKey);
    if (Number.isFinite(currentTime) && Number.isFinite(eventTime) && eventTime >= currentTime) return;

    candidates.push({
      stats,
      rank: state.teamEventRanks.get(teamStatsKey(stats.eventKey, teamNumber)),
      sourceEventName: eventDisplayName(stats.eventKey),
      eventTime,
      isFallback: true,
    });
  });

  return candidates.sort((a, b) => b.eventTime - a.eventTime)[0] ?? {
    stats: null,
    rank: null,
    sourceEventName: "",
    isFallback: false,
  };
}

function formatTeamRatings(teams) {
  if (!teams.length) return "TBD";

  return `
    <div class="team-rating-list">
      ${teams.map(({ teamNumber, name, eventKey, stats, rank, sourceEventName, isFallback }) => {
        const record = stats ? `${stats.wins}-${stats.losses}-${stats.ties}` : "0-0-0";
        const stars = stats ? stats.stars : 0;
        const rate = stats ? `${Math.round(stats.winRate * 100)}%` : "--";
        const rankLabel = Number.isFinite(rank) ? ` / rank ${rank}` : "";
        const oprLabel = Number.isFinite(stats?.opr) ? ` / OPR ${stats.opr.toFixed(1)}` : "";
        const sourceLabel = isFallback && sourceEventName
          ? `<span class="rating-source">Stars from ${escapeHtml(sourceEventName)}</span>`
          : "";

        return `
          <div class="team-rating">
            <button class="team-link" type="button" data-team-number="${teamNumber}" data-event-key="${escapeHtml(eventKey)}">
              ${escapeHtml(name)}
            </button>
            <span>#${teamNumber}${rankLabel}</span>
            <span>${record} / ${rate}${oprLabel}</span>
            <span class="stars" aria-label="${stars} out of 5 stars">${starRating(stars)}</span>
            ${sourceLabel}
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function formatMobileMatchCard(row) {
  const scoreLabel = Number.isFinite(row.redScore) && Number.isFinite(row.blueScore)
    ? `${row.redScore} - ${row.blueScore}`
    : "Pending";
  const resultLabel = row.result === "Pending" || row.result === "No score"
    ? row.result
    : `${row.result} for 7305`;

  return `
    <article class="mobile-match-card" aria-label="${escapeHtml(formatMatchName(row))} alliance matchup">
      <header class="mobile-match-card__header">
        <div>
          <strong>${formatMatchName(row)}</strong>
          <span>${escapeHtml(row.eventName)}</span>
        </div>
        <span class="mobile-match-card__result ${resultClass(row.result)}">${resultLabel}</span>
      </header>
      <div class="mobile-match-board">
        <div class="mobile-match-board__head mobile-match-board__head--match">Match</div>
        <div class="mobile-match-board__head mobile-match-board__head--red">Red Alliance</div>
        <div class="mobile-match-board__head mobile-match-board__head--blue">Blue Alliance</div>
        <div class="mobile-match-board__score">
          <strong>${scoreLabel}</strong>
          <span>${formatDate(row.scheduledStartTime)}</span>
        </div>
        <div class="mobile-alliance mobile-alliance--red">
          ${formatMobileAllianceTeams(row.redTeams)}
        </div>
        <div class="mobile-alliance mobile-alliance--blue">
          ${formatMobileAllianceTeams(row.blueTeams)}
        </div>
      </div>
    </article>
  `;
}

function formatMobileAllianceTeams(teams) {
  if (!teams.length) return `<div class="mobile-team mobile-team--empty">TBD</div>`;

  return teams.map(({ teamNumber, name, eventKey, stats, rank, sourceEventName, isFallback }) => {
    const record = stats ? `${stats.wins}-${stats.losses}-${stats.ties}` : "0-0-0";
    const stars = stats ? stats.stars : 0;
    const rankLabel = Number.isFinite(rank) ? `Rank ${rank}` : "Rank --";
    const oprLabel = Number.isFinite(stats?.opr) ? `OPR ${stats.opr.toFixed(1)}` : "OPR --";
    const clagueClass = teamNumber === TEAM_NUMBER ? " mobile-team--clague" : "";
    const sourceLabel = isFallback && sourceEventName
      ? `<small>Stars from ${escapeHtml(sourceEventName)}</small>`
      : "";

    return `
      <div class="mobile-team${clagueClass}">
        <button class="team-link mobile-team__name" type="button" data-team-number="${teamNumber}" data-event-key="${escapeHtml(eventKey)}">
          <span>${teamNumber}</span>
          ${escapeHtml(name)}
        </button>
        <div class="mobile-team__meta">${rankLabel} / ${record} / ${oprLabel}</div>
        <div class="stars" aria-label="${stars} out of 5 stars">${starRating(stars)}</div>
        ${sourceLabel}
      </div>
    `;
  }).join("");
}

function starRating(stars) {
  const filled = Math.max(0, Math.min(5, stars));
  return filled ? "&#9733;".repeat(filled) : "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatMatchName(row) {
  const id = Number(row.matchId);
  if (id >= 20000) return `Playoff ${id}`;
  return `Match ${id}`;
}

function matchType(id) {
  return Number(id) >= 20000 ? "Playoff" : "Quals";
}

function formatScore(row) {
  if (!Number.isFinite(row.redScore) || !Number.isFinite(row.blueScore)) {
    return "Pending";
  }
  return `<span class="score-red">${row.redScore}</span> - <span class="score-blue">${row.blueScore}</span>`;
}

function getResult(myScore, oppScore) {
  if (!Number.isFinite(myScore) || !Number.isFinite(oppScore)) return "Pending";
  if (myScore > oppScore) return "Win";
  if (myScore < oppScore) return "Loss";
  return "Tie";
}

function isUpcoming(row) {
  const matchTime = getTime(row.scheduledStartTime);
  const now = Date.now();

  if (row.hasBeenPlayed === false) return true;
  return Number.isFinite(matchTime) && matchTime > now;
}

function getTime(value) {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? Number.POSITIVE_INFINITY : time;
}

function resultClass(result) {
  return {
    Win: "result result--win",
    Loss: "result result--loss",
    Tie: "result result--tie",
  }[result] ?? "result";
}

function formatDate(value) {
  if (!value) return "TBD";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "TBD";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatNumber(value) {
  return Number.isFinite(value) ? value.toFixed(1) : "--";
}

function isMatchInGameYear(match) {
  return Number(match.season) === ftcScoutSeasonForGameYear(state.year);
}

function isDetailInGameYear(match) {
  return Number(match?.eventSeason) === ftcScoutSeasonForGameYear(state.year);
}

function getSeasonLabel(year) {
  const numericYear = Number(year);
  return GAME_SEASONS[numericYear] ?? `${numericYear - 1}-${numericYear}`;
}

function ftcScoutSeasonForGameYear(year) {
  return Number(year) - 1;
}

function setLoading() {
  document.body.classList.add("is-loading");
  state.dataSource = navigator.onLine ? "checking" : "offline";
  els.teamName.textContent = "Loading...";
  els.teamLocation.textContent = "FTC team profile";
  els.matchCount.textContent = "--";
  els.eventCount.textContent = "Across -- events";
  els.recordCount.textContent = "--";
  els.avgScore.textContent = "Avg alliance score --";
  els.latestMatch.textContent = "--";
  els.latestEvent.textContent = "Waiting for data";
  els.clagueRating.innerHTML = `
    <span>Clague rating</span>
    <strong>Loading...</strong>
    <small>Waiting for FTCScout data</small>
  `;
  els.upcomingCard.innerHTML = `<div class="empty">Loading next match...</div>`;
  els.picksStatus.textContent = "Ranking teams from FTCScout data...";
  els.picksList.innerHTML = `<div class="empty">Loading pick list...</div>`;
  els.matchBody.innerHTML = `<tr><td colspan="8" class="empty">Loading matches from FTCScout...</td></tr>`;
  setStatus("Loading FTCScout data...");
  updateDataStatus(navigator.onLine
    ? "Checking FTCScout and Orange Alliance data..."
    : "Offline mode: looking for saved MatchCat data.");
}

function setStatus(message) {
  els.status.textContent = message;
}

function updateDataStatus(message) {
  if (!els.dataStatus) return;

  const mode = state.dataSource || (navigator.onLine ? "live" : "offline");
  const label = message || (navigator.onLine ? "Live FTCScout data ready." : "Offline mode ready.");
  els.dataStatus.dataset.mode = mode;
  els.dataStatus.innerHTML = `
    <span class="data-status__dot"></span>
    <span>${escapeHtml(label)}</span>
  `;
}
