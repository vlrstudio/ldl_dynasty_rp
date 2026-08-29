/* =========================================================
   Garry's Mod loading screen logic
   Edit CONFIG below to change texts, music, and preview.
   ========================================================= */

(function () {
  "use strict";

  var CONFIG = {
    music: {
      enabled: true,
      src: "assets/music/ambience.mp3",
      volume: 0.7
    },
    texts: {
      phases: {
        connect: "Dynasty RP",
        download: "Téléchargement",
        init: "Initialisation",
        almost: "Presque prêt",
        done: "Bienvenue"
      },
      status: {
        connect: "Connexion au serveur...",
        download: "Téléchargement des ressources...",
        init: "Préparation du monde...",
        almost: "Préparation de votre arrivée...",
        done: "Connexion terminée",
        waiting: "En attente de Garry's Mod..."
      },
      detail: {
        default: "Chargement des ressources",
        files: "Transfert des archives du royaume",
        lua: "Éveil des anciennes écritures",
        workshop: "Sceau des artefacts",
        client: "Enregistrement de votre présence",
        done: "Les portes s'ouvrent"
      }
    }
  };

  var PHASE = {
    CONNECT: "connect",
    DOWNLOAD: "download",
    INIT: "init",
    ALMOST: "almost",
    DONE: "done"
  };

  var PHASE_FLOOR = {
    connect: 0,
    download: 8,
    init: 82,
    almost: 96,
    done: 100
  };

  var els = {
    logo: document.getElementById("logo"),
    logoWrap: document.getElementById("logoWrap"),
    phase: document.getElementById("phase"),
    status: document.getElementById("status"),
    percent: document.getElementById("percent"),
    detail: document.getElementById("detail"),
    bar: document.getElementById("bar"),
    barFill: document.getElementById("barFill"),
    ambience: document.getElementById("ambience")
  };

  var state = {
    phase: PHASE.CONNECT,
    progress: 0,
    filesTotal: 0,
    filesNeeded: null,
    initialNeeded: null,
    filesStarted: 0,
    lastFile: "",
    serverName: "",
    mapName: "",
    gamemode: "",
    gmodActive: false
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function toInt(value) {
    var n = parseInt(value, 10);
    return isNaN(n) ? 0 : n;
  }

  function shortenPath(fileName) {
    if (!fileName) return "";
    var clean = String(fileName).replace(/\\/g, "/");
    var parts = clean.split("/");
    if (parts.length <= 2) return clean;
    return parts[parts.length - 2] + "/" + parts[parts.length - 1];
  }

  function setText(node, value) {
    if (node && node.textContent !== value) {
      node.textContent = value;
    }
  }

  function applyProgress(next) {
    var value = clamp(Math.round(next), 0, 100);
    if (value < state.progress && state.phase !== PHASE.CONNECT) {
      value = state.progress;
    }
    state.progress = value;
    els.barFill.style.webkitTransform = "scaleX(" + (value / 100) + ")";
    els.barFill.style.transform = "scaleX(" + (value / 100) + ")";
    els.bar.setAttribute("aria-valuenow", String(value));
    setText(els.percent, value + "%");
  }

  function setPhase(phase, extra) {
    extra = extra || {};
    var rank = { connect: 1, download: 2, init: 3, almost: 4, done: 5 };
    if (rank[phase] < rank[state.phase]) return;

    state.phase = phase;
    setText(els.phase, CONFIG.texts.phases[phase]);
    setText(els.status, extra.status || CONFIG.texts.status[phase]);
    setText(els.detail, extra.detail || CONFIG.texts.detail.default);
  }

  function downloadRatio() {
    if (state.filesTotal <= 0) return 0;

    var completed = 0;
    if (state.filesNeeded !== null) {
      completed = state.filesTotal - state.filesNeeded;
    }

    if (state.initialNeeded !== null) {
      completed = Math.max(
        completed,
        state.filesTotal - state.initialNeeded + state.filesStarted
      );
    } else {
      completed = Math.max(completed, state.filesStarted);
    }

    return clamp(completed / state.filesTotal, 0, 0.99);
  }

  function refreshProgress() {
    var value = PHASE_FLOOR[state.phase];

    if (state.phase === PHASE.DOWNLOAD) {
      value = PHASE_FLOOR.download + downloadRatio() * (PHASE_FLOOR.init - PHASE_FLOOR.download);
    } else if (state.phase === PHASE.INIT) {
      value = Math.max(PHASE_FLOOR.init, state.progress);
    } else if (state.phase === PHASE.ALMOST) {
      value = Math.max(PHASE_FLOOR.almost, state.progress);
    } else if (state.phase === PHASE.DONE) {
      value = 100;
    }

    applyProgress(value);
  }

  function classifyStatus(raw) {
    var status = String(raw || "").toLowerCase();

    if (
      status.indexOf("lua started") !== -1 ||
      status.indexOf("fully connected") !== -1 ||
      status.indexOf("connection complete") !== -1 ||
      status.indexOf("connexion terminée") !== -1
    ) {
      return PHASE.DONE;
    }

    if (status.indexOf("starting lua") !== -1) {
      return PHASE.ALMOST;
    }

    if (
      status.indexOf("sending client info") !== -1 ||
      status.indexOf("workshop complete") !== -1 ||
      status.indexOf("mounting") !== -1 ||
      status.indexOf("requesting") !== -1 ||
      status.indexOf("lua files") !== -1 ||
      status.indexOf("cleaned") !== -1
    ) {
      return PHASE.INIT;
    }

    if (
      status.indexOf("downloading") !== -1 ||
      status.indexOf("extracting") !== -1 ||
      status.indexOf("workshop") !== -1
    ) {
      return PHASE.DOWNLOAD;
    }

    return PHASE.CONNECT;
  }

  function detailForStatus(raw, phase) {
    var status = String(raw || "").toLowerCase();
    if (phase === PHASE.DONE) return CONFIG.texts.detail.done;
    if (status.indexOf("starting lua") !== -1 || status.indexOf("lua files") !== -1) {
      return CONFIG.texts.detail.lua;
    }
    if (status.indexOf("workshop") !== -1) return CONFIG.texts.detail.workshop;
    if (status.indexOf("client info") !== -1) return CONFIG.texts.detail.client;
    if (state.lastFile) return shortenPath(state.lastFile);
    if (phase === PHASE.DOWNLOAD) return CONFIG.texts.detail.files;
    return CONFIG.texts.detail.default;
  }

  function onDownloadingFile(fileName) {
    state.gmodActive = true;
    state.lastFile = fileName || "";
    state.filesStarted += 1;

    if (state.filesTotal < state.filesStarted) {
      state.filesTotal = state.filesStarted;
    }

    setPhase(PHASE.DOWNLOAD, {
      status: CONFIG.texts.status.download,
      detail: shortenPath(state.lastFile) || CONFIG.texts.detail.files
    });
    refreshProgress();
  }

  function onFilesTotal(total) {
    state.gmodActive = true;
    state.filesTotal = Math.max(toInt(total), state.filesTotal);
    if (state.filesTotal > 0) {
      setPhase(PHASE.DOWNLOAD, {
        detail: CONFIG.texts.detail.files
      });
    }
    refreshProgress();
  }

  function onFilesNeeded(needed) {
    state.gmodActive = true;
    state.filesNeeded = Math.max(toInt(needed), 0);
    if (state.initialNeeded === null) {
      state.initialNeeded = state.filesNeeded;
    }
    if (state.filesTotal < state.filesNeeded) {
      state.filesTotal = state.filesNeeded;
    }
    if (state.filesNeeded > 0) {
      setPhase(PHASE.DOWNLOAD, {
        detail: state.lastFile ? shortenPath(state.lastFile) : CONFIG.texts.detail.files
      });
    }
    refreshProgress();
  }

  function onStatusChanged(status) {
    state.gmodActive = true;
    var phase = classifyStatus(status);
    setPhase(phase, {
      status: phase === PHASE.CONNECT && status ? status : CONFIG.texts.status[phase],
      detail: detailForStatus(status, phase)
    });
    refreshProgress();
  }

  function queryParam(name) {
    var search = window.location.search || "";
    var match = search.match(new RegExp("[?&]" + name + "=([^&]*)"));
    return match ? decodeURIComponent(match[1].replace(/\+/g, " ")) : "";
  }

  function onGameDetails(servername, serverurl, mapname, maxplayers, steamid, gamemode, volume, language, gamemodeNice) {
    state.gmodActive = true;
    state.serverName = servername || state.serverName;
    state.mapName = mapname || state.mapName;
    state.gamemode = gamemodeNice || gamemode || "";

    if (state.phase === PHASE.CONNECT) {
      setPhase(PHASE.CONNECT);
      applyProgress(Math.max(state.progress, 3));
    }

    syncMusicVolume();
    tryPlayMusic();
  }

  function syncMusicVolume() {
    if (!els.ambience) return;
    els.ambience.volume = clamp(CONFIG.music.volume, 0, 1);
    els.ambience.muted = false;
  }

  function tryPlayMusic() {
    var audio = els.ambience;
    if (!CONFIG.music.enabled || !audio) return;
    if (!audio.paused) return;
    syncMusicVolume();
    audio.muted = false;
    var playResult = audio.play();
    if (playResult && typeof playResult.catch === "function") {
      playResult.catch(function () {});
    }
  }

  function setupMusic() {
    var audio = els.ambience;
    if (!CONFIG.music.enabled || !audio) return;

    if (!audio.getAttribute("src") && audio.currentSrc === "") {
      audio.src = CONFIG.music.src;
    }

    syncMusicVolume();
    audio.loop = true;
    audio.autoplay = true;

    audio.addEventListener("canplay", tryPlayMusic);
    audio.addEventListener("canplaythrough", tryPlayMusic);
    audio.addEventListener("loadeddata", tryPlayMusic);

    tryPlayMusic();
    window.setInterval(function () {
      if (audio.paused) tryPlayMusic();
    }, 800);
  }

  function setupLogo() {
    if (!els.logo) return;
    function hideBrokenLogo() {
      els.logo.className = "logo is-missing";
      els.logo.removeAttribute("src");
    }
    els.logo.onerror = hideBrokenLogo;
    if (els.logo.complete && els.logo.naturalWidth === 0) {
      hideBrokenLogo();
    }
  }

  function setupBackground() {
    var bg = document.querySelector(".bg");
    if (!bg) return;

    var probe = new Image();
    probe.onerror = function () {
      bg.style.backgroundImage = "url(\"assets/background.png\")";
    };
    probe.src = "assets/background.jpg";
  }

  function setupPreview() {
    if (queryParam("preview") !== "1") return;

    var steps = [
      { delay: 400, fn: function () { onGameDetails("LDL Dynasty RP", "", "rp_realm", 64, "", "darkrp", 0.4, "fr", "DarkRP"); } },
      { delay: 1400, fn: function () { onFilesTotal(40); onFilesNeeded(40); } },
      { delay: 1800, fn: function () { onDownloadingFile("materials/models/banner.vtf"); } },
      { delay: 2600, fn: function () { onFilesNeeded(24); onDownloadingFile("models/props/gate.mdl"); } },
      { delay: 3600, fn: function () { onFilesNeeded(10); onDownloadingFile("sound/ambient/hall.wav"); } },
      { delay: 4800, fn: function () { onStatusChanged("Workshop Complete"); } },
      { delay: 5800, fn: function () { onStatusChanged("Sending Client Info"); } },
      { delay: 7000, fn: function () { onStatusChanged("Starting Lua..."); } },
      { delay: 8200, fn: function () { onStatusChanged("Lua Started!"); } }
    ];

    var i;
    for (i = 0; i < steps.length; i++) {
      (function (step) {
        window.setTimeout(step.fn, step.delay);
      })(steps[i]);
    }
  }

  function bindGmodCallbacks() {
    window.GameDetails = onGameDetails;
    window.SetFilesTotal = onFilesTotal;
    window.SetFilesNeeded = onFilesNeeded;
    window.DownloadingFile = onDownloadingFile;
    window.SetStatusChanged = onStatusChanged;
  }

  function initFromUrl() {
    var map = queryParam("Map") || queryParam("map") || queryParam("m");
    if (map) {
      state.mapName = map;
    }
  }

  function init() {
    bindGmodCallbacks();
    setupLogo();
    setupBackground();
    setupMusic();
    initFromUrl();
    setPhase(PHASE.CONNECT);
    applyProgress(0);
    tryPlayMusic();

    if (!state.gmodActive && queryParam("preview") !== "1") {
      setText(els.status, CONFIG.texts.status.connect);
    }

    setupPreview();
  }

  init();
})();
