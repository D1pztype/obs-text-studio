/**
 * Unified real-time storage layer for OBS Text Studio.
 * Supports:
 * 1) Cloud Mode (Firebase Realtime Database) — zero local server, free static hosting
 * 2) Local Mode (Node.js server.js SSE + REST API) — automatic fallback when config is empty
 */
(function (global) {
  function makeId(prefix = 'item') {
    const rnd = Math.random().toString(16).slice(2, 10);
    return `${prefix}_${rnd}`;
  }

  function createDefaultStyle(overrides = {}) {
    return {
      fontFamily: 'Montserrat',
      customFont: '',
      fontSize: 72,
      fontWeight: 800,
      italic: false,
      uppercase: false,
      letterSpacing: 1,
      lineHeight: 1.15,
      textAlign: 'center',
      fillType: 'solid',
      color: '#ffffff',
      gradientStart: '#38bdf8',
      gradientEnd: '#a855f7',
      gradientAngle: 135,
      opacity: 100,
      strokeEnabled: true,
      strokeWidth: 6,
      strokeColor: '#0f172a',
      shadowEnabled: true,
      shadowColor: '#000000',
      shadowOpacity: 75,
      shadowX: 0,
      shadowY: 6,
      shadowBlur: 14,
      glowEnabled: false,
      glowColor: '#38bdf8',
      glowBlur: 24,
      bgEnabled: false,
      bgColor: '#0f172a',
      bgOpacity: 70,
      bgPaddingX: 28,
      bgPaddingY: 14,
      bgRadius: 18,
      bgBorderWidth: 0,
      bgBorderColor: '#38bdf8',
      bgBlur: 0,
      ...overrides,
    };
  }

  function createDefaultState() {
    return {
      canvas: { width: 1920, height: 1080 },
      audio: { enabled: true, volume: 80, playInController: false },
      items: [
        {
          id: 'counter_demo',
          type: 'counter',
          name: 'Skor Utama',
          visible: true,
          x: 960,
          y: 160,
          zIndex: 2,
          rotation: 0,
          value: 0,
          resetValue: 0,
          step: 1,
          bigStep: 5,
          prefix: 'SKOR: ',
          suffix: '',
          padDigits: 0,
          thousandsSep: false,
          animation: 'pop',
          soundUp: 'coin',
          soundDown: 'down',
          hotkeys: { inc: '', dec: '', reset: '', toggle: '' },
          lastTrigger: 0,
          lastDirection: 'up',
          style: createDefaultStyle({
            fontFamily: 'Bebas Neue',
            fontSize: 96,
            fontWeight: 400,
            letterSpacing: 3,
            fillType: 'gradient',
            gradientStart: '#fde047',
            gradientEnd: '#f97316',
            gradientAngle: 180,
            strokeEnabled: true,
            strokeWidth: 8,
            strokeColor: '#111827',
            bgEnabled: true,
            bgColor: '#0f172a',
            bgOpacity: 78,
            bgRadius: 20,
            bgPaddingX: 38,
            bgPaddingY: 14,
            bgBorderWidth: 2,
            bgBorderColor: '#f59e0b',
          }),
        },
        {
          id: 'text_demo',
          type: 'text',
          name: 'Judul Live',
          visible: true,
          x: 960,
          y: 940,
          zIndex: 1,
          rotation: 0,
          text: 'LIVE STREAMING',
          hotkeys: { toggle: '' },
          style: createDefaultStyle({
            fontFamily: 'Poppins',
            fontSize: 48,
            fontWeight: 800,
            letterSpacing: 2,
            color: '#ffffff',
            strokeEnabled: true,
            strokeWidth: 4,
            strokeColor: '#0f172a',
            glowEnabled: true,
            glowColor: '#3cffd0',
            glowBlur: 18,
          }),
        },
      ],
      presets: [
        {
          id: 'preset_esports',
          name: 'Esports Neon',
          builtin: true,
          style: createDefaultStyle({
            fontFamily: 'Russo One',
            fontSize: 82,
            fontWeight: 400,
            letterSpacing: 2,
            fillType: 'gradient',
            gradientStart: '#22d3ee',
            gradientEnd: '#818cf8',
            gradientAngle: 135,
            strokeEnabled: true,
            strokeWidth: 7,
            strokeColor: '#020617',
            glowEnabled: true,
            glowColor: '#22d3ee',
            glowBlur: 24,
            bgEnabled: true,
            bgColor: '#020617',
            bgOpacity: 75,
            bgRadius: 16,
            bgBorderWidth: 2,
            bgBorderColor: '#22d3ee',
          }),
        },
        {
          id: 'preset_gaming',
          name: 'Gaming Gold',
          builtin: true,
          style: createDefaultStyle({
            fontFamily: 'Bangers',
            fontSize: 96,
            fontWeight: 400,
            letterSpacing: 4,
            fillType: 'gradient',
            gradientStart: '#fef08a',
            gradientEnd: '#ea580c',
            gradientAngle: 180,
            strokeEnabled: true,
            strokeWidth: 9,
            strokeColor: '#1c1917',
            shadowEnabled: true,
            shadowX: 4,
            shadowY: 8,
            shadowBlur: 0,
            shadowOpacity: 90,
            bgEnabled: false,
          }),
        },
        {
          id: 'preset_glass',
          name: 'Minimalist Glass',
          builtin: true,
          style: createDefaultStyle({
            fontFamily: 'Inter',
            fontSize: 56,
            fontWeight: 700,
            letterSpacing: 0,
            color: '#f8fafc',
            strokeEnabled: false,
            shadowEnabled: true,
            shadowY: 4,
            shadowBlur: 12,
            shadowOpacity: 50,
            bgEnabled: true,
            bgColor: '#0f172a',
            bgOpacity: 62,
            bgRadius: 24,
            bgPaddingX: 34,
            bgPaddingY: 16,
            bgBorderWidth: 1,
            bgBorderColor: '#94a3b8',
            bgBlur: 12,
          }),
        },
        {
          id: 'preset_retro',
          name: 'Retro Pixel',
          builtin: true,
          style: createDefaultStyle({
            fontFamily: 'Press Start 2P',
            fontSize: 44,
            fontWeight: 400,
            letterSpacing: 2,
            color: '#4ade80',
            strokeEnabled: true,
            strokeWidth: 6,
            strokeColor: '#052e16',
            shadowEnabled: true,
            shadowX: 5,
            shadowY: 5,
            shadowBlur: 0,
            shadowOpacity: 100,
            glowEnabled: true,
            glowColor: '#22c55e',
            glowBlur: 16,
            bgEnabled: true,
            bgColor: '#052e16',
            bgOpacity: 85,
            bgRadius: 6,
            bgBorderWidth: 3,
            bgBorderColor: '#4ade80',
          }),
        },
        {
          id: 'preset_clean',
          name: 'Clean Broadcast',
          builtin: true,
          style: createDefaultStyle({
            fontFamily: 'Montserrat',
            fontSize: 64,
            fontWeight: 800,
            uppercase: true,
            letterSpacing: 2,
            color: '#ffffff',
            strokeEnabled: true,
            strokeWidth: 4,
            strokeColor: '#0f172a',
            shadowEnabled: true,
            shadowY: 4,
            shadowBlur: 16,
            shadowOpacity: 80,
            bgEnabled: false,
          }),
        },
      ],
    };
  }

  function toArray(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val.filter(Boolean);
    if (typeof val === 'object') return Object.values(val).filter(Boolean);
    return [];
  }

  function normalizeState(raw) {
    const def = createDefaultState();
    if (!raw || typeof raw !== 'object') return def;
    const items = toArray(raw.items).map((it) => ({
      ...it,
      hotkeys: it.hotkeys || {},
      ...(it.type === 'counter'
        ? { soundUp: it.soundUp ?? 'coin', soundDown: it.soundDown ?? 'down' }
        : {}),
      ...(it.type === 'timer'
        ? { soundOnFinish: it.soundOnFinish ?? 'alarm' }
        : {}),
      style: createDefaultStyle(it.style || {}),
    }));
    const presets = toArray(raw.presets);
    return {
      canvas: raw.canvas || def.canvas,
      audio: { ...def.audio, ...(raw.audio || {}) },
      items,
      presets: presets.length ? presets : def.presets,
    };
  }

  function sanitizeRoomId(raw) {
    const cleaned = String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '');
    return cleaned.slice(0, 32);
  }

  function resolveRoomId() {
    const params = new URLSearchParams(global.location.search);
    const fromUrl = sanitizeRoomId(params.get('room'));
    if (fromUrl) {
      try {
        localStorage.setItem('obs_studio_room', fromUrl);
      } catch {}
      return fromUrl;
    }
    try {
      const saved = sanitizeRoomId(localStorage.getItem('obs_studio_room'));
      if (saved) return saved;
    } catch {}
    const generated = `room-${Math.random().toString(36).slice(2, 8)}`;
    try {
      localStorage.setItem('obs_studio_room', generated);
    } catch {}
    return generated;
  }

  async function sha256(text) {
    if (!text) return '';
    if (global.crypto && global.crypto.subtle) {
      const buf = await global.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    // Simple deterministic fallback if subtle crypto unavailable on non-HTTPS LAN
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `fnv_${(h >>> 0).toString(16)}`;
  }

  function getFirebaseConfig() {
    const cfg = global.OBS_CLOUD_CONFIG || {};
    if (cfg && cfg.databaseURL && cfg.apiKey && cfg.projectId) {
      return cfg;
    }
    try {
      const saved = JSON.parse(localStorage.getItem('obs_studio_fb_config') || 'null');
      if (saved && saved.databaseURL && saved.apiKey && saved.projectId) return saved;
    } catch {}
    return null;
  }

  function isCloudConfigured() {
    return Boolean(getFirebaseConfig());
  }

  // ==================== STORE INSTANCE ====================
  let mode = 'local'; // 'firebase' | 'local'
  let roomId = resolveRoomId();
  let db = null;
  let stateRef = null;
  let pinRef = null;
  let currentState = createDefaultState();
  let serverClockOffset = 0;
  let remotePinHash = '';
  let unlockedPinHash = '';
  let callbacks = { onState: () => {}, onConnection: () => {}, onPinState: () => {} };

  function loadUnlockedPin() {
    try {
      unlockedPinHash = localStorage.getItem(`obs_studio_pin_${roomId}`) || '';
    } catch {
      unlockedPinHash = '';
    }
  }

  function saveUnlockedPin(hash) {
    unlockedPinHash = hash;
    try {
      if (hash) localStorage.setItem(`obs_studio_pin_${roomId}`, hash);
      else localStorage.removeItem(`obs_studio_pin_${roomId}`);
    } catch {}
  }

  function isPinLocked() {
    if (mode !== 'firebase') return false;
    if (!remotePinHash) return false;
    return unlockedPinHash !== remotePinHash;
  }

  async function writeCloudState(nextState) {
    if (isPinLocked()) {
      throw new Error('Room terkunci PIN. Buka kunci terlebih dahulu.');
    }
    currentState = nextState;
    // Strip undefined values so Firebase RTDB never throws
    const clean = JSON.parse(JSON.stringify(nextState));
    await stateRef.set(clean);
  }

  async function localApi(url, method = 'GET', body = null) {
    const opts = { method, headers: {} };
    if (body !== null) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(url, opts);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Terjadi kesalahan');
    }
    return res.json();
  }

  function connectLocal(isOverlay) {
    mode = 'local';
    if (isOverlay) {
      fetch('/api/state')
        .then((r) => r.json())
        .then((st) => {
          currentState = normalizeState(st);
          if (typeof st.serverNow === 'number') serverClockOffset = st.serverNow - Date.now();
          callbacks.onState(currentState, { type: 'init' }, serverClockOffset);
        })
        .catch(() => {});
    }

    function openSSE() {
      const es = new EventSource('/events');
      es.onopen = () => callbacks.onConnection(true, 'local');
      es.addEventListener('state', (e) => {
        callbacks.onConnection(true, 'local');
        try {
          const payload = JSON.parse(e.data);
          currentState = normalizeState(payload.state);
          if (typeof payload.serverNow === 'number') {
            serverClockOffset = payload.serverNow - Date.now();
          }
          callbacks.onState(currentState, payload.meta, serverClockOffset);
        } catch {}
      });
      es.onerror = () => {
        callbacks.onConnection(false, 'local');
        es.close();
        setTimeout(openSSE, 1500);
      };
    }
    openSSE();
  }

  function connectFirebase(cfg, isOverlay) {
    mode = 'firebase';
    loadUnlockedPin();

    if (!global.firebase) {
      throw new Error('Firebase SDK gagal dimuat. Periksa koneksi internet Anda.');
    }
    if (!global.firebase.apps.length) {
      global.firebase.initializeApp(cfg);
    }
    db = global.firebase.database();

    // Sync server clock offset for exact Timer / Stopwatch accuracy
    db.ref('.info/serverTimeOffset').on('value', (snap) => {
      serverClockOffset = Number(snap.val()) || 0;
    });

    db.ref('.info/connected').on('value', (snap) => {
      callbacks.onConnection(Boolean(snap.val()), 'firebase');
    });

    const roomRoot = db.ref(`rooms/${roomId}`);
    stateRef = roomRoot.child('state');
    pinRef = roomRoot.child('pinHash');

    if (!isOverlay) {
      pinRef.on('value', (snap) => {
        remotePinHash = snap.val() || '';
        callbacks.onPinState({ hasPin: Boolean(remotePinHash), locked: isPinLocked() });
      });
    }

    let initialized = false;
    stateRef.on('value', async (snap) => {
      const val = snap.val();
      if (!val) {
        currentState = createDefaultState();
        if (!isOverlay && !initialized) {
          initialized = true;
          try {
            await stateRef.set(JSON.parse(JSON.stringify(currentState)));
          } catch {}
        }
        callbacks.onState(currentState, { type: 'init' }, serverClockOffset);
        return;
      }
      initialized = true;
      currentState = normalizeState(val);
      callbacks.onState(currentState, { type: 'sync' }, serverClockOffset);
    });
  }

  const ObsStore = {
    createDefaultStyle,
    createDefaultState,
    isCloudConfigured,
    getMode: () => mode,
    getRoomId: () => roomId,
    getClockOffset: () => serverClockOffset,
    isPinLocked,
    hasPin: () => Boolean(remotePinHash),

    init(opts = {}) {
      callbacks = {
        onState: opts.onState || (() => {}),
        onConnection: opts.onConnection || (() => {}),
        onPinState: opts.onPinState || (() => {}),
      };
      if (opts.roomId) roomId = sanitizeRoomId(opts.roomId) || roomId;
      const cfg = getFirebaseConfig();
      if (cfg) {
        connectFirebase(cfg, Boolean(opts.isOverlay));
      } else {
        connectLocal(Boolean(opts.isOverlay));
      }
    },

    switchRoom(nextRoomRaw) {
      const clean = sanitizeRoomId(nextRoomRaw);
      if (!clean) throw new Error('Kode room hanya boleh huruf, angka, - atau _');
      try {
        localStorage.setItem('obs_studio_room', clean);
      } catch {}
      const url = new URL(global.location.href);
      url.searchParams.set('room', clean);
      global.location.href = url.toString();
    },

    async unlockWithPin(pinText) {
      const hash = await sha256(String(pinText || '').trim());
      if (hash !== remotePinHash) return false;
      saveUnlockedPin(hash);
      callbacks.onPinState({ hasPin: Boolean(remotePinHash), locked: false });
      return true;
    },

    async setRoomPin(newPinText) {
      if (mode !== 'firebase') throw new Error('PIN hanya tersedia di Mode Cloud Firebase');
      if (isPinLocked()) throw new Error('Buka kunci PIN lama terlebih dahulu');
      const trimmed = String(newPinText || '').trim();
      const hash = trimmed ? await sha256(trimmed) : '';
      await pinRef.set(hash || null);
      saveUnlockedPin(hash);
      remotePinHash = hash;
      callbacks.onPinState({ hasPin: Boolean(hash), locked: false });
    },

    async getNetworkInfo() {
      if (mode === 'firebase') {
        const origin = global.location.origin;
        const obsUrl = `${origin}/overlay.html?room=${encodeURIComponent(roomId)}`;
        const mobileUrl = `${origin}/?room=${encodeURIComponent(roomId)}`;
        return { mode: 'firebase', roomId, obsUrl, mobileUrl, baseOrigin: origin };
      }
      const net = await localApi('/api/network');
      return { ...net, mode: 'local', roomId, baseOrigin: `http://localhost:${net.port}` };
    },

    getSingleItemOverlayUrl(itemId, netInfo) {
      if (mode === 'firebase') {
        return `${global.location.origin}/overlay.html?room=${encodeURIComponent(roomId)}&item=${encodeURIComponent(itemId)}`;
      }
      const base = netInfo ? netInfo.baseOrigin || `http://localhost:${netInfo.port}` : global.location.origin;
      return `${base}/overlay/${encodeURIComponent(itemId)}`;
    },

    async patchCanvas({ width, height }) {
      if (mode === 'local') return localApi('/api/canvas', 'PATCH', { width, height });
      const next = structuredClone(currentState);
      next.canvas = {
        width: Math.max(320, Math.min(3840, Number(width) || 1920)),
        height: Math.max(320, Math.min(3840, Number(height) || 1080)),
      };
      await writeCloudState(next);
      return next.canvas;
    },

    async patchAudio(patch) {
      if (mode === 'local') return localApi('/api/audio', 'PATCH', patch);
      const next = structuredClone(currentState);
      next.audio = { ...next.audio, ...patch };
      await writeCloudState(next);
      return next.audio;
    },

    async addItem(body) {
      if (mode === 'local') return localApi('/api/items', 'POST', body);
      const next = structuredClone(currentState);
      const itemType = body.type === 'counter' ? 'counter' : body.type === 'timer' ? 'timer' : 'text';
      const maxZ = next.items.reduce((m, it) => Math.max(m, it.zIndex || 0), 0);
      const count = next.items.length;

      let typeFields;
      if (itemType === 'counter') {
        typeFields = {
          value: Number.isFinite(Number(body.value)) ? Number(body.value) : 0,
          resetValue: Number.isFinite(Number(body.resetValue)) ? Number(body.resetValue) : 0,
          step: Number.isFinite(Number(body.step)) ? Number(body.step) : 1,
          bigStep: Number.isFinite(Number(body.bigStep)) ? Number(body.bigStep) : 5,
          prefix: typeof body.prefix === 'string' ? body.prefix : '',
          suffix: typeof body.suffix === 'string' ? body.suffix : '',
          padDigits: Number(body.padDigits) || 0,
          thousandsSep: Boolean(body.thousandsSep),
          animation: body.animation || 'pop',
          soundUp: body.soundUp ?? 'coin',
          soundDown: body.soundDown ?? 'down',
          hotkeys: { inc: '', dec: '', reset: '', toggle: '' },
          lastTrigger: 0,
          lastDirection: 'up',
        };
      } else if (itemType === 'timer') {
        const tMode = body.mode === 'stopwatch' ? 'stopwatch' : 'countdown';
        const durationMs = Math.max(1000, Number(body.durationMs) || 300000);
        typeFields = {
          mode: tMode,
          durationMs,
          baseMs: tMode === 'countdown' ? durationMs : 0,
          running: false,
          startedAt: null,
          showHours: Boolean(body.showHours),
          prefix: typeof body.prefix === 'string' ? body.prefix : '',
          suffix: typeof body.suffix === 'string' ? body.suffix : '',
          finishText: typeof body.finishText === 'string' ? body.finishText : '',
          soundOnFinish: body.soundOnFinish ?? 'alarm',
          hotkeys: { startPause: '', reset: '', toggle: '' },
        };
      } else {
        typeFields = {
          text: typeof body.text === 'string' ? body.text : 'TEKS BARU',
          hotkeys: { toggle: '' },
        };
      }

      const idPrefix = itemType === 'counter' ? 'cnt' : itemType === 'timer' ? 'tmr' : 'txt';
      const newItem = {
        id: makeId(idPrefix),
        type: itemType,
        name:
          body.name ||
          (itemType === 'counter' ? `Angka ${count + 1}` : itemType === 'timer' ? `Timer ${count + 1}` : `Teks ${count + 1}`),
        visible: true,
        x: Math.round(next.canvas.width / 2),
        y: Math.round(next.canvas.height / 2 + ((count % 5) - 2) * 80),
        zIndex: maxZ + 1,
        rotation: 0,
        ...typeFields,
        style: createDefaultStyle(
          body.style ||
            (itemType === 'timer'
              ? {
                  fontFamily: 'JetBrains Mono',
                  fontSize: 80,
                  fontWeight: 800,
                  letterSpacing: 2,
                  bgEnabled: true,
                  bgColor: '#0f172a',
                  bgOpacity: 75,
                  bgRadius: 18,
                  bgPaddingX: 32,
                  bgPaddingY: 14,
                  bgBorderWidth: 2,
                  bgBorderColor: '#3cffd0',
                }
              : {})
        ),
      };
      next.items.push(newItem);
      await writeCloudState(next);
      return newItem;
    },

    async patchItem(id, patch) {
      if (mode === 'local') return localApi(`/api/items/${encodeURIComponent(id)}`, 'PATCH', patch);
      const next = structuredClone(currentState);
      const item = next.items.find((it) => it.id === id);
      if (!item) throw new Error('Item tidak ditemukan');

      const prevVal = item.value;
      let valueChanged = false;
      for (const [k, v] of Object.entries(patch)) {
        if (k === 'style' && v && typeof v === 'object') {
          item.style = { ...item.style, ...v };
        } else if (k === 'hotkeys' && v && typeof v === 'object') {
          item.hotkeys = { ...(item.hotkeys || {}), ...v };
        } else if (k === 'value' && item.type === 'counter') {
          const num = Number(v);
          if (Number.isFinite(num)) {
            item.value = num;
            if (num !== prevVal) valueChanged = true;
          }
        } else if (k === 'mode' && item.type === 'timer') {
          const nextMode = v === 'stopwatch' ? 'stopwatch' : 'countdown';
          if (nextMode !== item.mode) {
            item.mode = nextMode;
            item.running = false;
            item.startedAt = null;
            item.baseMs = nextMode === 'countdown' ? (item.durationMs || 300000) : 0;
          }
        } else if (k === 'durationMs' && item.type === 'timer') {
          const nextDur = Math.max(1000, Number(v) || 60000);
          item.durationMs = nextDur;
          if (!item.running && item.mode === 'countdown') item.baseMs = nextDur;
        } else {
          item[k] = v;
        }
      }
      if (valueChanged) {
        item.lastTrigger = Date.now() + serverClockOffset;
        item.lastDirection = item.value >= prevVal ? 'up' : 'down';
      }
      await writeCloudState(next);
      return item;
    },

    async stepCounter(id, body) {
      if (mode === 'local') return localApi(`/api/items/${encodeURIComponent(id)}/step`, 'POST', body);
      const next = structuredClone(currentState);
      const item = next.items.find((it) => it.id === id);
      if (!item || item.type !== 'counter') throw new Error('Item bukan counter');
      const prevVal = Number(item.value) || 0;
      let nextVal = prevVal;
      if (body.reset) nextVal = Number(item.resetValue) || 0;
      else if (body.value !== undefined && Number.isFinite(Number(body.value))) nextVal = Number(body.value);
      else if (body.delta !== undefined && Number.isFinite(Number(body.delta))) nextVal = prevVal + Number(body.delta);
      nextVal = Math.round(nextVal * 1000) / 1000;
      item.value = nextVal;
      item.lastTrigger = Date.now() + serverClockOffset;
      item.lastDirection = nextVal >= prevVal ? 'up' : 'down';
      await writeCloudState(next);
      return item;
    },

    async controlTimer(id, body) {
      if (mode === 'local') return localApi(`/api/items/${encodeURIComponent(id)}/timer`, 'POST', body);
      const next = structuredClone(currentState);
      const item = next.items.find((it) => it.id === id);
      if (!item || item.type !== 'timer') throw new Error('Item bukan timer');
      const now = Date.now() + serverClockOffset;
      const getLiveMs = () => {
        if (!item.running || !item.startedAt) return Number(item.baseMs) || 0;
        const elapsed = Math.max(0, now - Number(item.startedAt));
        return item.mode === 'countdown'
          ? Math.max(0, (Number(item.baseMs) || 0) - elapsed)
          : (Number(item.baseMs) || 0) + elapsed;
      };

      const act = body.action;
      if (act === 'start' || (act === 'toggle' && !item.running)) {
        if (item.mode === 'countdown' && (Number(item.baseMs) || 0) <= 0) {
          item.baseMs = item.durationMs || 300000;
        }
        item.running = true;
        item.startedAt = now;
      } else if (act === 'pause' || (act === 'toggle' && item.running)) {
        item.baseMs = getLiveMs();
        item.running = false;
        item.startedAt = null;
      } else if (act === 'reset') {
        item.running = false;
        item.startedAt = null;
        item.baseMs = item.mode === 'countdown' ? (item.durationMs || 300000) : 0;
      } else if (act === 'adjust') {
        const deltaMs = Number(body.deltaMs) || 0;
        item.baseMs = Math.max(0, getLiveMs() + deltaMs);
        if (item.running) item.startedAt = now;
      } else if (act === 'set') {
        const ms = Math.max(0, Number(body.durationMs) || 0);
        item.durationMs = Math.max(1000, ms);
        item.baseMs = ms;
        if (item.running) item.startedAt = now;
      }
      await writeCloudState(next);
      return item;
    },

    async duplicateItem(id) {
      if (mode === 'local') return localApi(`/api/items/${encodeURIComponent(id)}/duplicate`, 'POST');
      const next = structuredClone(currentState);
      const item = next.items.find((it) => it.id === id);
      if (!item) throw new Error('Item tidak ditemukan');
      const maxZ = next.items.reduce((m, it) => Math.max(m, it.zIndex || 0), 0);
      const copy = structuredClone(item);
      const idPrefix = item.type === 'counter' ? 'cnt' : item.type === 'timer' ? 'tmr' : 'txt';
      copy.id = makeId(idPrefix);
      copy.name = `${item.name} (Salinan)`;
      copy.x = Math.min(next.canvas.width - 40, (item.x || 0) + 40);
      copy.y = Math.min(next.canvas.height - 40, (item.y || 0) + 40);
      copy.zIndex = maxZ + 1;
      copy.hotkeys = {};
      if (copy.type === 'timer') {
        copy.running = false;
        copy.startedAt = null;
      }
      next.items.push(copy);
      await writeCloudState(next);
      return copy;
    },

    async deleteItem(id) {
      if (mode === 'local') return localApi(`/api/items/${encodeURIComponent(id)}`, 'DELETE');
      const next = structuredClone(currentState);
      next.items = next.items.filter((it) => it.id !== id);
      await writeCloudState(next);
      return { ok: true };
    },

    async addPreset(name, style) {
      if (mode === 'local') return localApi('/api/presets', 'POST', { name, style });
      const next = structuredClone(currentState);
      const preset = {
        id: makeId('preset'),
        name: String(name).slice(0, 40),
        builtin: false,
        style: createDefaultStyle(style),
      };
      next.presets.push(preset);
      await writeCloudState(next);
      return preset;
    },

    async deletePreset(id) {
      if (mode === 'local') return localApi(`/api/presets/${encodeURIComponent(id)}`, 'DELETE');
      const next = structuredClone(currentState);
      next.presets = next.presets.filter((p) => p.id !== id);
      await writeCloudState(next);
      return { ok: true };
    },
  };

  global.ObsStore = ObsStore;
})(window);
