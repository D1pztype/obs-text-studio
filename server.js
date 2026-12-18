const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 3456;
const HOST = '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function makeId(prefix = 'item') {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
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
    fillType: 'solid', // 'solid' | 'gradient'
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
    canvas: {
      width: 1920,
      height: 1080,
    },
    audio: {
      enabled: true,
      volume: 80,
      playInController: false,
    },
    items: [
      {
        id: 'counter_demo',
        type: 'counter',
        name: 'Skor Utama',
        visible: true,
        x: 960,
        y: 140,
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
        y: 960,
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
          glowColor: '#38bdf8',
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

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items)) {
        const defaults = createDefaultState();
        return {
          canvas: parsed.canvas || defaults.canvas,
          audio: { ...defaults.audio, ...(parsed.audio || {}) },
          items: parsed.items.map((item) => ({
            ...item,
            hotkeys: item.hotkeys || {},
            ...(item.type === 'counter'
              ? {
                  soundUp: item.soundUp ?? 'coin',
                  soundDown: item.soundDown ?? 'down',
                }
              : {}),
            ...(item.type === 'timer'
              ? {
                  soundOnFinish: item.soundOnFinish ?? 'alarm',
                }
              : {}),
            style: createDefaultStyle(item.style || {}),
          })),
          presets: Array.isArray(parsed.presets) && parsed.presets.length > 0
            ? parsed.presets
            : defaults.presets,
        };
      }
    }
  } catch (err) {
    console.error('Gagal memuat state.json, menggunakan default:', err.message);
  }
  return createDefaultState();
}

let state = loadState();
let saveTimer = null;

function persistState() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tempFile = `${STATE_FILE}.tmp`;
      fs.writeFileSync(tempFile, JSON.stringify(state, null, 2), 'utf8');
      fs.renameSync(tempFile, STATE_FILE);
    } catch (err) {
      console.error('Gagal menyimpan state.json:', err.message);
    }
  }, 150);
}

// SSE clients for instant real-time sync
const sseClients = new Set();

function broadcast(eventName, payload) {
  const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(data);
    } catch {
      sseClients.delete(res);
    }
  }
}

function broadcastState(meta = null) {
  broadcast('state', { state, meta, serverNow: Date.now() });
}

// Keepalive ping every 25s so mobile/OBS connections never drop silently
setInterval(() => {
  for (const res of sseClients) {
    try {
      res.write(': ping\n\n');
    } catch {
      sseClients.delete(res);
    }
  }
}, 25000);

function getLanIps() {
  const nets = os.networkInterfaces();
  const results = [];
  for (const [name, addrs] of Object.entries(nets)) {
    if (!addrs) continue;
    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal) {
        results.push({ name, address: addr.address });
      }
    }
  }
  // Prefer typical private LAN IPs (192.168.x.x, 10.x.x.x, 172.16-31.x.x)
  results.sort((a, b) => {
    const score = (ip) => {
      if (ip.startsWith('192.168.')) return 3;
      if (ip.startsWith('10.')) return 2;
      if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return 1;
      return 0;
    };
    return score(b.address) - score(a.address);
  });
  return results;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1024 * 1024) {
        reject(new Error('Payload terlalu besar'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!body.trim()) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new Error('Format JSON tidak valid'));
      }
    });
    req.on('error', reject);
  });
}

function serveFile(res, filePath) {
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;
  const method = req.method;

  // CORS headers for flexibility
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // SSE stream
  if (method === 'GET' && pathname === '/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });
    res.write(
      `event: state\ndata: ${JSON.stringify({ state, meta: { type: 'init' }, serverNow: Date.now() })}\n\n`
    );
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  // API routes
  try {
    if (method === 'GET' && pathname === '/api/state') {
      return sendJson(res, 200, { ...state, serverNow: Date.now() });
    }

    if (method === 'PATCH' && pathname === '/api/audio') {
      const body = await readJsonBody(req);
      if (typeof body.enabled === 'boolean') state.audio.enabled = body.enabled;
      if (body.volume !== undefined) {
        state.audio.volume = Math.max(0, Math.min(100, Number(body.volume) || 0));
      }
      if (typeof body.playInController === 'boolean') {
        state.audio.playInController = body.playInController;
      }
      persistState();
      broadcastState({ type: 'audio' });
      return sendJson(res, 200, state.audio);
    }

    if (method === 'GET' && pathname === '/api/network') {
      const ips = getLanIps();
      const primaryIp = ips.length > 0 ? ips[0].address : 'localhost';
      return sendJson(res, 200, {
        port: PORT,
        primaryIp,
        ips,
        obsUrl: `http://localhost:${PORT}/overlay`,
        mobileUrl: `http://${primaryIp}:${PORT}`,
        clients: sseClients.size,
      });
    }

    if (method === 'PATCH' && pathname === '/api/canvas') {
      const body = await readJsonBody(req);
      const width = Math.max(320, Math.min(3840, Number(body.width) || state.canvas.width));
      const height = Math.max(320, Math.min(3840, Number(body.height) || state.canvas.height));
      state.canvas = { width, height };
      persistState();
      broadcastState({ type: 'canvas' });
      return sendJson(res, 200, state.canvas);
    }

    if (method === 'POST' && pathname === '/api/items') {
      const body = await readJsonBody(req);
      const itemType = body.type === 'counter' ? 'counter' : body.type === 'timer' ? 'timer' : 'text';
      const maxZ = state.items.reduce((m, it) => Math.max(m, it.zIndex || 0), 0);
      const count = state.items.length;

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
        const mode = body.mode === 'stopwatch' ? 'stopwatch' : 'countdown';
        const durationMs = Math.max(1000, Number(body.durationMs) || 300000);
        typeFields = {
          mode,
          durationMs,
          baseMs: mode === 'countdown' ? durationMs : 0,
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

      const defaultName =
        itemType === 'counter'
          ? `Angka ${count + 1}`
          : itemType === 'timer'
            ? `Timer ${count + 1}`
            : `Teks ${count + 1}`;
      const idPrefix = itemType === 'counter' ? 'cnt' : itemType === 'timer' ? 'tmr' : 'txt';

      const newItem = {
        id: makeId(idPrefix),
        type: itemType,
        name: body.name || defaultName,
        visible: true,
        x: typeof body.x === 'number' ? body.x : Math.round(state.canvas.width / 2),
        y: typeof body.y === 'number' ? body.y : Math.round(state.canvas.height / 2 + ((count % 5) - 2) * 80),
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
                  bgBorderColor: '#38bdf8',
                }
              : {})
        ),
      };
      state.items.push(newItem);
      persistState();
      broadcastState({ type: 'add', id: newItem.id });
      return sendJson(res, 201, newItem);
    }

    // Match /api/items/:id and /api/items/:id/:action
    const itemMatch = pathname.match(/^\/api\/items\/([^/]+)(?:\/([^/]+))?$/);
    if (itemMatch) {
      const id = decodeURIComponent(itemMatch[1]);
      const action = itemMatch[2];
      const idx = state.items.findIndex((it) => it.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Item tidak ditemukan' });
      const item = state.items[idx];

      if (method === 'PATCH' && !action) {
        const body = await readJsonBody(req);
        const allowedKeys = [
          'name', 'visible', 'x', 'y', 'zIndex', 'rotation',
          'text', 'value', 'resetValue', 'step', 'bigStep',
          'prefix', 'suffix', 'padDigits', 'thousandsSep', 'animation',
          'soundUp', 'soundDown',
          'mode', 'durationMs', 'showHours', 'finishText', 'soundOnFinish',
        ];
        let valueChanged = false;
        const prevVal = item.value;

        for (const key of allowedKeys) {
          if (body[key] !== undefined) {
            if (key === 'value' && item.type === 'counter') {
              const nextVal = Number(body.value);
              if (Number.isFinite(nextVal)) {
                item.value = nextVal;
                if (nextVal !== prevVal) valueChanged = true;
              }
            } else if (key === 'mode' && item.type === 'timer') {
              const nextMode = body.mode === 'stopwatch' ? 'stopwatch' : 'countdown';
              if (nextMode !== item.mode) {
                item.mode = nextMode;
                item.running = false;
                item.startedAt = null;
                item.baseMs = nextMode === 'countdown' ? (item.durationMs || 300000) : 0;
              }
            } else if (key === 'durationMs' && item.type === 'timer') {
              const nextDur = Math.max(1000, Number(body.durationMs) || 60000);
              item.durationMs = nextDur;
              if (!item.running && item.mode === 'countdown') {
                item.baseMs = nextDur;
              }
            } else {
              item[key] = body[key];
            }
          }
        }
        if (body.hotkeys && typeof body.hotkeys === 'object') {
          item.hotkeys = { ...(item.hotkeys || {}), ...body.hotkeys };
        }
        if (body.style && typeof body.style === 'object') {
          item.style = { ...item.style, ...body.style };
        }
        if (valueChanged) {
          item.lastTrigger = Date.now();
          item.lastDirection = item.value >= prevVal ? 'up' : 'down';
        }
        persistState();
        broadcastState({ type: 'update', id: item.id, animated: valueChanged });
        return sendJson(res, 200, item);
      }

      if (method === 'POST' && action === 'timer') {
        if (item.type !== 'timer') {
          return sendJson(res, 400, { error: 'Item bukan timer' });
        }
        const body = await readJsonBody(req);
        const now = Date.now();
        const getLiveMs = () => {
          if (!item.running || !item.startedAt) return Number(item.baseMs) || 0;
          const elapsed = Math.max(0, now - item.startedAt);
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
          const current = getLiveMs();
          const next = Math.max(0, current + deltaMs);
          item.baseMs = next;
          if (item.running) item.startedAt = now;
        } else if (act === 'set') {
          const ms = Math.max(0, Number(body.durationMs) || 0);
          item.durationMs = Math.max(1000, ms);
          item.baseMs = ms;
          if (item.running) item.startedAt = now;
        }
        persistState();
        broadcastState({ type: 'timer', id: item.id });
        return sendJson(res, 200, item);
      }

      if (method === 'POST' && action === 'step') {
        if (item.type !== 'counter') {
          return sendJson(res, 400, { error: 'Item bukan counter angka' });
        }
        const body = await readJsonBody(req);
        const prevVal = Number(item.value) || 0;
        let nextVal = prevVal;
        if (body.reset) {
          nextVal = Number(item.resetValue) || 0;
        } else if (body.value !== undefined && Number.isFinite(Number(body.value))) {
          nextVal = Number(body.value);
        } else if (body.delta !== undefined && Number.isFinite(Number(body.delta))) {
          nextVal = prevVal + Number(body.delta);
        }
        // Avoid floating point noise like 0.30000000000000004
        nextVal = Math.round(nextVal * 1000) / 1000;
        item.value = nextVal;
        item.lastTrigger = Date.now();
        item.lastDirection = nextVal >= prevVal ? 'up' : 'down';
        persistState();
        broadcastState({ type: 'step', id: item.id, animated: true });
        return sendJson(res, 200, item);
      }

      if (method === 'POST' && action === 'duplicate') {
        const maxZ = state.items.reduce((m, it) => Math.max(m, it.zIndex || 0), 0);
        const copy = JSON.parse(JSON.stringify(item));
        const idPrefix = item.type === 'counter' ? 'cnt' : item.type === 'timer' ? 'tmr' : 'txt';
        copy.id = makeId(idPrefix);
        copy.name = `${item.name} (Salinan)`;
        copy.x = Math.min(state.canvas.width - 40, (item.x || 0) + 40);
        copy.y = Math.min(state.canvas.height - 40, (item.y || 0) + 40);
        copy.zIndex = maxZ + 1;
        copy.hotkeys = {};
        if (copy.type === 'timer') {
          copy.running = false;
          copy.startedAt = null;
        }
        state.items.push(copy);
        persistState();
        broadcastState({ type: 'add', id: copy.id });
        return sendJson(res, 201, copy);
      }

      if (method === 'DELETE' && !action) {
        state.items.splice(idx, 1);
        persistState();
        broadcastState({ type: 'delete', id });
        return sendJson(res, 200, { ok: true });
      }
    }

    if (method === 'POST' && pathname === '/api/presets') {
      const body = await readJsonBody(req);
      if (!body.name || !body.style) {
        return sendJson(res, 400, { error: 'Nama dan style preset wajib diisi' });
      }
      const preset = {
        id: makeId('preset'),
        name: String(body.name).slice(0, 40),
        builtin: false,
        style: createDefaultStyle(body.style),
      };
      state.presets.push(preset);
      persistState();
      broadcastState({ type: 'preset_add' });
      return sendJson(res, 201, preset);
    }

    const presetMatch = pathname.match(/^\/api\/presets\/([^/]+)$/);
    if (presetMatch && method === 'DELETE') {
      const id = decodeURIComponent(presetMatch[1]);
      const idx = state.presets.findIndex((p) => p.id === id);
      if (idx === -1) return sendJson(res, 404, { error: 'Preset tidak ditemukan' });
      state.presets.splice(idx, 1);
      persistState();
      broadcastState({ type: 'preset_delete' });
      return sendJson(res, 200, { ok: true });
    }
  } catch (err) {
    return sendJson(res, 400, { error: err.message });
  }

  // Static page routing
  if (method === 'GET') {
    if (pathname === '/' || pathname === '/control') {
      return serveFile(res, path.join(PUBLIC_DIR, 'index.html'));
    }
    if (pathname === '/overlay' || pathname.startsWith('/overlay/')) {
      return serveFile(res, path.join(PUBLIC_DIR, 'overlay.html'));
    }
    const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
    const fullPath = path.join(PUBLIC_DIR, safePath);
    if (fullPath.startsWith(PUBLIC_DIR) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      return serveFile(res, fullPath);
    }
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

server.listen(PORT, HOST, () => {
  const ips = getLanIps();
  const primaryIp = ips.length > 0 ? ips[0].address : 'localhost';
  console.log('\n======================================================');
  console.log('  OBS TEXT & COUNTER STUDIO — SERVER AKTIF');
  console.log('======================================================');
  console.log(`  OBS Browser Source : http://localhost:${PORT}/overlay`);
  console.log(`  Kontrol di PC      : http://localhost:${PORT}`);
  console.log(`  Kontrol di HP      : http://${primaryIp}:${PORT}`);
  console.log('======================================================');
  console.log('  Pastikan HP & PC terhubung di Wi-Fi yang sama.');
  console.log('  Tekan Ctrl+C untuk menghentikan server.\n');
});
