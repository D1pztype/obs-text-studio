(function () {
  let appState = {
    canvas: { width: 1920, height: 1080 },
    audio: { enabled: true, volume: 80, playInController: false },
    items: [],
    presets: [],
  };
  let selectedId = null;
  let activeTab = 'remote';
  let isDragging = false;
  let networkInfo = null;
  let clockOffset = 0;
  let recordingHotkeyTarget = null;

  const statusDot = document.getElementById('statusDot');
  const statusLabel = document.getElementById('statusLabel');
  const remoteList = document.getElementById('remoteList');
  const canvasWrapper = document.getElementById('canvasWrapper');
  const canvasStage = document.getElementById('canvasStage');
  const snapV = document.getElementById('snapV');
  const snapH = document.getElementById('snapH');
  const styleItemPills = document.getElementById('styleItemPills');
  const styleEditorContainer = document.getElementById('styleEditorContainer');
  const toastEl = document.getElementById('toast');

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2000);
  }

  // Debounced PATCH per item so sliders feel instant without flooding server/Firebase
  const patchTimers = new Map();
  const pendingPatches = new Map();
  function queuePatch(id, patchObj, delay = 90) {
    const prev = pendingPatches.get(id) || {};
    const merged = {
      ...prev,
      ...patchObj,
      ...(patchObj.style ? { style: { ...(prev.style || {}), ...patchObj.style } } : {}),
    };
    pendingPatches.set(id, merged);

    // Optimistic local update
    const localItem = appState.items.find((it) => it.id === id);
    if (localItem) {
      Object.keys(patchObj).forEach((k) => {
        if (k === 'style') {
          localItem.style = { ...localItem.style, ...patchObj.style };
        } else if (k === 'hotkeys') {
          localItem.hotkeys = { ...(localItem.hotkeys || {}), ...patchObj.hotkeys };
        } else {
          localItem[k] = patchObj[k];
        }
      });
      updateMiniPreview();
      if (activeTab === 'canvas') renderCanvasItemsOnly();
    }

    if (patchTimers.has(id)) clearTimeout(patchTimers.get(id));
    patchTimers.set(
      id,
      setTimeout(() => {
        const payload = pendingPatches.get(id);
        pendingPatches.delete(id);
        patchTimers.delete(id);
        ObsStore.patchItem(id, payload).catch((e) => showToast(e.message));
      }, delay)
    );
  }

  function ensureSelection() {
    if (!appState.items.length) {
      selectedId = null;
      return;
    }
    if (!selectedId || !appState.items.some((it) => it.id === selectedId)) {
      selectedId = appState.items[0].id;
    }
  }

  function getSelectedItem() {
    return appState.items.find((it) => it.id === selectedId) || null;
  }

  // ======================== TAB NAVIGATION ========================
  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('.nav-btn, .top-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `tab-${activeTab}`);
    });
    if (activeTab === 'canvas') {
      requestAnimationFrame(() => renderCanvas());
    } else if (activeTab === 'style') {
      renderStyleTab();
    } else if (activeTab === 'setup') {
      renderSetupTab();
    } else {
      renderRemoteTab();
    }
  }

  document.querySelectorAll('.nav-btn, .top-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // ======================== ADD ITEM BUTTONS ========================
  document.getElementById('btnAddCounter').addEventListener('click', async () => {
    try {
      const created = await ObsStore.addItem({
        type: 'counter',
        name: `Angka ${appState.items.filter((i) => i.type === 'counter').length + 1}`,
        prefix: '',
        value: 0,
      });
      selectedId = created.id;
      showToast('COUNTER ANGKA DITAMBAHKAN!');
    } catch (e) {
      showToast(e.message);
    }
  });

  document.getElementById('btnAddTimer').addEventListener('click', async () => {
    try {
      const created = await ObsStore.addItem({
        type: 'timer',
        name: `Timer ${appState.items.filter((i) => i.type === 'timer').length + 1}`,
        mode: 'countdown',
        durationMs: 300000,
      });
      if (created.type !== 'timer') {
        showToast('SERVER LAMA AKTIF! TUTUP & JALANKAN ULANG MULAI.BAT');
        return;
      }
      selectedId = created.id;
      showToast('TIMER BARU DITAMBAHKAN!');
    } catch (e) {
      showToast(e.message);
    }
  });

  document.getElementById('btnAddText').addEventListener('click', async () => {
    try {
      const created = await ObsStore.addItem({
        type: 'text',
        name: `Teks ${appState.items.filter((i) => i.type === 'text').length + 1}`,
        text: 'TEKS BARU',
      });
      selectedId = created.id;
      showToast('TEKS BARU DITAMBAHKAN!');
    } catch (e) {
      showToast(e.message);
    }
  });

  // ======================== TAB 1: REMOTE ========================
  function renderRemoteTab() {
    if (!appState.items.length) {
      remoteList.innerHTML = `<div class="empty-state">Belum ada teks atau angka.<br/>Klik tombol <strong>+ Tambah Angka</strong> atau <strong>+ Tambah Teks</strong> di atas.</div>`;
      return;
    }

    // Preserve focus if user is currently typing in a quick-text-input
    const focused = document.activeElement;
    const focusedId = focused && focused.dataset && focused.dataset.quickTextId;
    const selStart = focused && focused.selectionStart;
    const selEnd = focused && focused.selectionEnd;

    remoteList.innerHTML = '';
    appState.items.forEach((item, index) => {
      const card = document.createElement('article');
      const isCounter = item.type === 'counter';
      const isTimer = item.type === 'timer';
      card.className = `card ${item.id === selectedId ? 'is-selected' : ''} ${isTimer && item.running ? 'is-timer-running' : ''} ${item.visible === false ? 'is-hidden-card' : ''}`;

      const step = Number(item.step) || 1;
      const bigStep = Number(item.bigStep) || 5;
      const pillCls = isCounter ? 'pill-mint' : isTimer ? 'pill-violet' : 'pill-white';
      const pillTxt = isCounter ? 'ANGKA' : isTimer ? (item.mode === 'stopwatch' ? 'STOPWATCH' : 'TIMER') : 'TEKS';
      const idxLabel = String(index + 1).padStart(2, '0');

      card.innerHTML = `
        <div class="card-rail-meta">
          <span class="mono-label muted-meta">${idxLabel} // ${pillTxt}</span>
          <span class="pill-tag ${pillCls}">${pillTxt}</span>
        </div>
        <div class="card-head">
          <h3 class="card-name">${escapeHtml(item.name)}</h3>
          <div class="card-tools">
            <button class="btn btn-icon" data-act="toggle" title="${item.visible ? 'Sembunyikan' : 'Tampilkan'}">
              ${item.visible ? '👁️' : '🙈'}
            </button>
            <button class="btn btn-icon" data-act="style" title="Edit Gaya & Hotkey">🎨</button>
            <button class="btn btn-icon" data-act="dup" title="Duplikat">📄</button>
            <button class="btn btn-icon" data-act="del" title="Hapus">🗑️</button>
          </div>
        </div>
      `;

      if (isCounter) {
        const body = document.createElement('div');
        body.innerHTML = `
          <div class="counter-readout" data-act="manual" title="Ketuk untuk isi angka manual">
            <div class="counter-readout-val">${escapeHtml(ObsShared.formatCounterValue(item))}</div>
          </div>
          <div class="counter-main-btns">
            <button class="btn btn-violet btn-counter-big" data-step="${-step}">−${step}</button>
            <button class="btn btn-primary btn-counter-big" data-step="${step}">+${step}</button>
          </div>
          <div class="counter-sub-btns">
            <button class="btn btn-secondary" data-step="${-bigStep}">−${bigStep}</button>
            <button class="btn btn-secondary" data-step="${bigStep}">+${bigStep}</button>
            <button class="btn btn-secondary" data-act="manual">ISI</button>
            <button class="btn btn-secondary" data-act="reset">RESET</button>
          </div>
        `;
        card.appendChild(body);
      } else if (isTimer) {
        const body = document.createElement('div');
        body.innerHTML = `
          <div class="counter-readout" data-timer-act="set" title="Ketuk untuk atur durasi">
            <div class="counter-readout-val" data-timer-readout="${escapeAttr(item.id)}">${escapeHtml(ObsShared.formatTimerValue(item, clockOffset))}</div>
          </div>
          <div class="counter-main-btns">
            <button class="btn ${item.running ? 'btn-violet' : 'btn-primary'} btn-counter-big" style="font-size:14px;" data-timer-act="toggle">
              ${item.running ? '⏸ JEDA' : '▶ MULAI'}
            </button>
            <button class="btn btn-secondary btn-counter-big" style="font-size:14px;" data-timer-act="reset">↺ RESET</button>
          </div>
          <div class="counter-sub-btns">
            <button class="btn btn-secondary" data-timer-adjust="-60000">−1M</button>
            <button class="btn btn-secondary" data-timer-adjust="60000">+1M</button>
            <button class="btn btn-secondary" data-timer-adjust="10000">+10D</button>
            <button class="btn btn-secondary" data-timer-act="set">ATUR</button>
          </div>
        `;
        card.appendChild(body);
      } else {
        const ta = document.createElement('textarea');
        ta.className = 'quick-text-input';
        ta.rows = 2;
        ta.value = item.text || '';
        ta.placeholder = 'Ketik teks untuk OBS...';
        ta.dataset.quickTextId = item.id;
        ta.addEventListener('input', () => {
          selectedId = item.id;
          queuePatch(item.id, { text: ta.value }, 120);
        });
        card.appendChild(ta);
      }

      // Show assigned hotkeys summary if any
      const hk = item.hotkeys || {};
      const hkBadges = [];
      if (hk.inc) hkBadges.push(`+: ${hk.inc}`);
      if (hk.dec) hkBadges.push(`−: ${hk.dec}`);
      if (hk.startPause) hkBadges.push(`▶/⏸: ${hk.startPause}`);
      if (hk.reset) hkBadges.push(`↺: ${hk.reset}`);
      if (hk.toggle) hkBadges.push(`👁️: ${hk.toggle}`);
      if (hkBadges.length) {
        const hkDiv = document.createElement('div');
        hkDiv.className = 'hotkey-row';
        hkDiv.innerHTML = hkBadges
          .map((t) => `<span class="hotkey-pill">⌨️ ${escapeHtml(t)}</span>`)
          .join('');
        card.appendChild(hkDiv);
      }

      // Button events
      card.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-act], [data-step], [data-timer-act], [data-timer-adjust]');
        if (!btn) {
          selectedId = item.id;
          return;
        }
        selectedId = item.id;

        if (btn.dataset.step !== undefined) {
          const delta = Number(btn.dataset.step);
          try {
            await ObsStore.stepCounter(item.id, { delta });
            playControllerSfx(delta >= 0 ? item.soundUp : item.soundDown);
          } catch (err) {
            showToast(err.message);
          }
          return;
        }

        if (btn.dataset.timerAdjust !== undefined) {
          const deltaMs = Number(btn.dataset.timerAdjust);
          ObsStore.controlTimer(item.id, { action: 'adjust', deltaMs }).catch((err) => showToast(err.message));
          return;
        }

        if (btn.dataset.timerAct) {
          const tact = btn.dataset.timerAct;
          if (tact === 'set') {
            const curMin = Math.round((item.durationMs || 300000) / 60000);
            const input = prompt('Masukkan durasi (contoh: 5 untuk 5 menit, atau 02:30 untuk 2 menit 30 detik):', String(curMin));
            if (input !== null && input.trim() !== '') {
              const parsedMs = parseDurationInput(input.trim());
              if (parsedMs !== null) {
                await ObsStore.controlTimer(item.id, { action: 'set', durationMs: parsedMs }).catch((err) => showToast(err.message));
                showToast('DURASI TIMER DIPERBARUI');
              } else {
                showToast('FORMAT WAKTU TIDAK VALID (ANGKA MENIT ATAU MM:SS)');
              }
            }
          } else {
            await ObsStore.controlTimer(item.id, { action: tact }).catch((err) => showToast(err.message));
          }
          return;
        }

        const act = btn.dataset.act;
        try {
          if (act === 'toggle') {
            await ObsStore.patchItem(item.id, { visible: !item.visible });
          } else if (act === 'style') {
            switchTab('style');
          } else if (act === 'dup') {
            const dup = await ObsStore.duplicateItem(item.id);
            selectedId = dup.id;
            showToast('ITEM DIDUPLIKASI');
          } else if (act === 'del') {
            if (confirm(`Hapus "${item.name}"?`)) {
              await ObsStore.deleteItem(item.id);
              showToast('ITEM DIHAPUS');
            }
          } else if (act === 'reset') {
            await ObsStore.stepCounter(item.id, { reset: true });
            showToast('ANGKA DI-RESET');
          } else if (act === 'manual') {
            const val = prompt(`Masukkan angka baru untuk "${item.name}":`, String(item.value ?? 0));
            if (val !== null && val.trim() !== '') {
              const num = Number(val);
              if (Number.isFinite(num)) {
                await ObsStore.stepCounter(item.id, { value: num });
              } else {
                showToast('HARAP MASUKKAN ANGKA VALID');
              }
            }
          }
        } catch (err) {
          showToast(err.message);
        }
      });

      remoteList.appendChild(card);
    });

    if (focusedId) {
      const nextEl = remoteList.querySelector(`[data-quick-text-id="${CSS.escape(focusedId)}"]`);
      if (nextEl) {
        nextEl.focus();
        if (selStart != null && selEnd != null) nextEl.setSelectionRange(selStart, selEnd);
      }
    }
  }

  // ======================== TAB 2: CANVAS DRAG & DROP ========================
  let canvasScale = 1;

  function sizeCanvasStage() {
    const cw = appState.canvas.width || 1920;
    const ch = appState.canvas.height || 1080;
    document.getElementById('canvasResBadge').textContent = `${cw} × ${ch}`;

    const maxW = canvasWrapper.clientWidth || 320;
    const maxH = Math.max(260, window.innerHeight - 270);
    canvasScale = Math.min(maxW / cw, maxH / ch);

    canvasWrapper.style.height = `${Math.round(ch * canvasScale)}px`;
    canvasStage.style.width = `${cw}px`;
    canvasStage.style.height = `${ch}px`;
    const offsetX = Math.max(0, (maxW - cw * canvasScale) / 2);
    canvasStage.style.left = `${offsetX}px`;
    canvasStage.style.transform = `scale(${canvasScale})`;
  }

  function updateCanvasInfoBar() {
    const item = getSelectedItem();
    const nameEl = document.getElementById('canvasSelectedName');
    const coordsEl = document.getElementById('canvasCoords');
    if (!item) {
      nameEl.textContent = 'Belum ada item';
      coordsEl.textContent = '';
      return;
    }
    nameEl.textContent = item.name;
    coordsEl.textContent = `X: ${Math.round(item.x)}  Y: ${Math.round(item.y)}`;
  }

  function renderCanvasItemsOnly() {
    const existing = new Map();
    canvasStage.querySelectorAll('.obs-item').forEach((el) => existing.set(el.dataset.id, el));
    const activeIds = new Set(appState.items.map((it) => it.id));

    for (const [id, node] of existing.entries()) {
      if (!activeIds.has(id)) node.remove();
    }

    for (const item of appState.items) {
      let el = existing.get(item.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'obs-item';
        attachDragHandlers(el, item.id);
        canvasStage.appendChild(el);
      }
      ObsShared.renderItemElement(el, item, { clockOffset });
      el.classList.toggle('is-selected-canvas', item.id === selectedId);
    }
    updateCanvasInfoBar();
  }

  function renderCanvas() {
    sizeCanvasStage();
    renderCanvasItemsOnly();
  }

  window.addEventListener('resize', () => {
    if (activeTab === 'canvas') sizeCanvasStage();
  });

  function attachDragHandlers(el, itemId) {
    let startClientX = 0;
    let startClientY = 0;
    let startItemX = 0;
    let startItemY = 0;

    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      selectedId = itemId;
      isDragging = true;

      const item = appState.items.find((it) => it.id === itemId);
      if (!item) return;

      startClientX = e.clientX;
      startClientY = e.clientY;
      startItemX = Number(item.x) || 0;
      startItemY = Number(item.y) || 0;

      canvasStage.querySelectorAll('.obs-item').forEach((n) => {
        n.classList.toggle('is-selected-canvas', n.dataset.id === itemId);
      });
      updateCanvasInfoBar();
    });

    el.addEventListener('pointermove', (e) => {
      if (!isDragging || selectedId !== itemId) return;
      const item = appState.items.find((it) => it.id === itemId);
      if (!item) return;

      const dx = (e.clientX - startClientX) / canvasScale;
      const dy = (e.clientY - startClientY) / canvasScale;
      let nx = Math.round(startItemX + dx);
      let ny = Math.round(startItemY + dy);

      const cw = appState.canvas.width || 1920;
      const ch = appState.canvas.height || 1080;
      const snapThreshold = 18;

      if (Math.abs(nx - cw / 2) <= snapThreshold) {
        nx = Math.round(cw / 2);
        snapV.classList.add('show');
      } else {
        snapV.classList.remove('show');
      }
      if (Math.abs(ny - ch / 2) <= snapThreshold) {
        ny = Math.round(ch / 2);
        snapH.classList.add('show');
      } else {
        snapH.classList.remove('show');
      }

      nx = Math.max(0, Math.min(cw, nx));
      ny = Math.max(0, Math.min(ch, ny));

      item.x = nx;
      item.y = ny;
      el.style.left = `${nx}px`;
      el.style.top = `${ny}px`;
      updateCanvasInfoBar();
      queuePatch(itemId, { x: nx, y: ny }, 50);
    });

    const endDrag = () => {
      if (!isDragging) return;
      isDragging = false;
      snapV.classList.remove('show');
      snapH.classList.remove('show');
    };
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
  }

  // Nudge & align buttons
  document.getElementById('nudgeBar').addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const item = getSelectedItem();
    if (!item) return;
    const cw = appState.canvas.width || 1920;
    const ch = appState.canvas.height || 1080;

    if (btn.dataset.align === 'center-h') {
      queuePatch(item.id, { x: Math.round(cw / 2) }, 30);
    } else if (btn.dataset.align === 'center-v') {
      queuePatch(item.id, { y: Math.round(ch / 2) }, 30);
    } else if (btn.dataset.nudge) {
      const [dx, dy] = btn.dataset.nudge.split(',').map(Number);
      const nx = Math.max(0, Math.min(cw, Math.round((item.x || 0) + dx)));
      const ny = Math.max(0, Math.min(ch, Math.round((item.y || 0) + dy)));
      queuePatch(item.id, { x: nx, y: ny }, 30);
    }
  });

  // ======================== TAB 3: STYLE CUSTOMIZER ========================
  let renderedStyleItemId = null;

  function updateMiniPreview() {
    const previewInner = document.getElementById('miniPreviewInner');
    if (!previewInner) return;
    const item = getSelectedItem();
    if (!item) return;
    let el = previewInner.querySelector('.obs-item');
    if (!el) {
      el = document.createElement('div');
      el.className = 'obs-item';
      el.style.position = 'relative';
      previewInner.appendChild(el);
    }
    ObsShared.renderItemElement(el, item, { skipPosition: true, clockOffset });
    el.classList.remove('is-hidden');

    // Auto-scale mini preview so large fonts always fit inside the preview box
    previewInner.style.transform = 'scale(1)';
    requestAnimationFrame(() => {
      const box = el.getBoundingClientRect();
      const wrap = previewInner.parentElement.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) {
        const s = Math.min(1, (wrap.width - 24) / box.width, (wrap.height - 20) / box.height);
        previewInner.style.transform = `scale(${s.toFixed(3)})`;
      }
    });
  }

  function renderStylePills() {
    styleItemPills.innerHTML = '';
    for (const item of appState.items) {
      const btn = document.createElement('button');
      btn.className = `item-pill ${item.id === selectedId ? 'active' : ''}`;
      btn.textContent = `${item.type === 'counter' ? '🔢' : item.type === 'timer' ? '⏱️' : '🔤'} ${item.name}`;
      btn.addEventListener('click', () => {
        selectedId = item.id;
        renderedStyleItemId = null;
        renderStyleTab();
      });
      styleItemPills.appendChild(btn);
    }
  }

  function renderStyleTab(forceRebuild = false) {
    renderStylePills();
    const item = getSelectedItem();
    if (!item) {
      styleEditorContainer.innerHTML = `<div class="empty-state">Belum ada teks atau angka untuk dikostumisasi.</div>`;
      renderedStyleItemId = null;
      return;
    }

    if (!forceRebuild && renderedStyleItemId === item.id) {
      updateMiniPreview();
      return;
    }
    renderedStyleItemId = item.id;
    const s = item.style || {};
    const hk = item.hotkeys || {};
    const isCounter = item.type === 'counter';
    const isTimer = item.type === 'timer';

    const fontOptions = ObsShared.GOOGLE_FONTS.map(
      (f) => `<option value="${f.name}" ${s.fontFamily === f.name ? 'selected' : ''}>${f.name}</option>`
    ).join('');

    const soundOptionsHtml = (selectedVal) =>
      ObsShared.SOUND_OPTIONS.map(
        (o) => `<option value="${o.value}" ${selectedVal === o.value ? 'selected' : ''}>${o.label}</option>`
      ).join('');

    const hotkeyFieldHtml = (keyName, labelText) => `
      <div class="field">
        <label>${labelText}</label>
        <div class="hotkey-input-wrap">
          <input type="text" readonly class="hotkey-input" data-hk-key="${keyName}" placeholder="Klik lalu tekan tombol..." value="${escapeAttr(hk[keyName] || '')}" />
          <button type="button" class="btn btn-sm" data-hk-clear="${keyName}" title="Hapus hotkey">×</button>
        </div>
      </div>
    `;

    const presetChips = appState.presets
      .map(
        (p) => `
        <div class="preset-chip" data-preset-id="${escapeHtml(p.id)}">
          <span>${escapeHtml(p.name)}</span>
          ${p.builtin ? '' : `<span class="preset-del" data-del-preset="${escapeHtml(p.id)}" title="Hapus preset">×</span>`}
        </div>
      `
      )
      .join('');

    styleEditorContainer.innerHTML = `
      <div class="mini-preview">
        <div id="miniPreviewInner" class="mini-preview-inner"></div>
      </div>

      <!-- PRESETS -->
      <div class="section-card">
        <div class="section-title">
          <span>✨ Preset Gaya 1-Klik</span>
          <button id="btnSavePreset" class="btn btn-sm btn-primary">+ Simpan Gaya Ini</button>
        </div>
        <div class="presets-grid">${presetChips}</div>
      </div>

      <!-- CONTENT & COUNTER/TIMER CONFIG -->
      <div class="section-card">
        <div class="section-title">${isCounter ? '🔢 Pengaturan Angka, Animasi & Suara' : isTimer ? '⏱️ Pengaturan Timer / Stopwatch' : '📝 Konten Teks'}</div>
        <div class="form-grid">
          <div class="field">
            <label>Nama Label (di panel HP)</label>
            <input type="text" data-prop="name" value="${escapeAttr(item.name)}" />
          </div>
          ${
            isCounter
              ? `
            <div class="field">
              <label>Animasi Saat Angka Berubah</label>
              <select data-prop="animation">
                <option value="pop" ${item.animation === 'pop' ? 'selected' : ''}>Pop (Membesar)</option>
                <option value="bounce" ${item.animation === 'bounce' ? 'selected' : ''}>Bounce (Memantul)</option>
                <option value="slide-up" ${item.animation === 'slide-up' ? 'selected' : ''}>Slide (Geser)</option>
                <option value="flip" ${item.animation === 'flip' ? 'selected' : ''}>Flip 3D</option>
                <option value="glow-pulse" ${item.animation === 'glow-pulse' ? 'selected' : ''}>Glow Pulse (Kilau)</option>
                <option value="shake" ${item.animation === 'shake' ? 'selected' : ''}>Shake (Getar)</option>
                <option value="none" ${item.animation === 'none' ? 'selected' : ''}>Tanpa Animasi</option>
              </select>
            </div>
            <div class="field">
              <label>Suara Saat Naik (+)</label>
              <select data-prop="soundUp">${soundOptionsHtml(item.soundUp ?? 'coin')}</select>
            </div>
            <div class="field">
              <label>Suara Saat Turun (−)</label>
              <select data-prop="soundDown">${soundOptionsHtml(item.soundDown ?? 'down')}</select>
            </div>
            <div class="field">
              <label>Teks Depan (Prefix)</label>
              <input type="text" data-prop="prefix" placeholder="cth: SKOR: " value="${escapeAttr(item.prefix || '')}" />
            </div>
            <div class="field">
              <label>Teks Belakang (Suffix)</label>
              <input type="text" data-prop="suffix" placeholder="cth: pts" value="${escapeAttr(item.suffix || '')}" />
            </div>
            <div class="field">
              <label>Tombol Utama (+ / −)</label>
              <input type="number" data-prop="step" data-num="1" value="${item.step ?? 1}" />
            </div>
            <div class="field">
              <label>Tombol Cepat (+ / −)</label>
              <input type="number" data-prop="bigStep" data-num="1" value="${item.bigStep ?? 5}" />
            </div>
            <div class="field">
              <label>Nilai Reset</label>
              <input type="number" data-prop="resetValue" data-num="1" value="${item.resetValue ?? 0}" />
            </div>
            <div class="field">
              <label>Minimal Digit (0 = normal, 2 = 05)</label>
              <input type="number" min="0" max="8" data-prop="padDigits" data-num="1" value="${item.padDigits ?? 0}" />
            </div>
          `
              : isTimer
                ? `
            <div class="field">
              <label>Mode Waktu</label>
              <select data-prop="mode">
                <option value="countdown" ${item.mode === 'countdown' ? 'selected' : ''}>Countdown (Hitung Mundur)</option>
                <option value="stopwatch" ${item.mode === 'stopwatch' ? 'selected' : ''}>Stopwatch (Hitung Maju)</option>
              </select>
            </div>
            <div class="field">
              <label>Durasi Awal (Detik)</label>
              <input type="number" min="1" id="timerDurSecInput" value="${Math.round((item.durationMs || 300000) / 1000)}" />
            </div>
            <div class="field">
              <label>Suara Saat Waktu Habis</label>
              <select data-prop="soundOnFinish">${soundOptionsHtml(item.soundOnFinish ?? 'alarm')}</select>
            </div>
            <div class="field">
              <label>Teks Depan (Prefix)</label>
              <input type="text" data-prop="prefix" placeholder="cth: WAKTU: " value="${escapeAttr(item.prefix || '')}" />
            </div>
            <div class="field">
              <label>Teks Belakang (Suffix)</label>
              <input type="text" data-prop="suffix" placeholder="" value="${escapeAttr(item.suffix || '')}" />
            </div>
            <div class="field">
              <label>Teks Saat Habis (Opsional)</label>
              <input type="text" data-prop="finishText" placeholder="cth: WAKTU HABIS!" value="${escapeAttr(item.finishText || '')}" />
            </div>
          `
                : `
            <div class="field" style="grid-column: 1 / -1;">
              <label>Isi Teks</label>
              <textarea rows="2" data-prop="text">${escapeHtml(item.text || '')}</textarea>
            </div>
          `
          }
        </div>
        ${
          isCounter
            ? `
          <div class="toggle-row" style="margin-top:8px;">
            <span>Format Pemisah Ribuan (cth: 1.000)</span>
            <label class="switch">
              <input type="checkbox" data-prop="thousandsSep" ${item.thousandsSep ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>
        `
            : isTimer
              ? `
          <div class="toggle-row" style="margin-top:8px;">
            <span>Selalu Tampilkan Jam (JJ:MM:DD)</span>
            <label class="switch">
              <input type="checkbox" data-prop="showHours" ${item.showHours ? 'checked' : ''} />
              <span class="slider"></span>
            </label>
          </div>
        `
              : ''
        }
      </div>

      <!-- KEYBOARD HOTKEYS (PC) -->
      <div class="section-card">
        <div class="section-title">⌨️ Hotkey Keyboard (PC)</div>
        <p style="color:var(--muted); font-size:12px; margin-bottom:10px;">
          Klik kotak lalu tekan tombol keyboard (contoh: <strong>F1</strong>, <strong>Alt+1</strong>, <strong>Numpad+</strong>). Aktif saat halaman kontrol terbuka di PC.
        </p>
        <div class="form-grid">
          ${
            isCounter
              ? `
            ${hotkeyFieldHtml('inc', 'Tambah (+)')}
            ${hotkeyFieldHtml('dec', 'Kurang (−)')}
            ${hotkeyFieldHtml('reset', 'Reset Angka')}
            ${hotkeyFieldHtml('toggle', 'Tampil / Sembunyikan')}
          `
              : isTimer
                ? `
            ${hotkeyFieldHtml('startPause', 'Mulai / Jeda Timer')}
            ${hotkeyFieldHtml('reset', 'Reset Timer')}
            ${hotkeyFieldHtml('toggle', 'Tampil / Sembunyikan')}
          `
                : `
            ${hotkeyFieldHtml('toggle', 'Tampil / Sembunyikan')}
          `
          }
        </div>
      </div>

      <!-- FONT & TYPOGRAPHY -->
      <div class="section-card">
        <div class="section-title">🔤 Font & Tipografi</div>
        <div class="form-grid">
          <div class="field">
            <label>Pilih Font (Google Fonts)</label>
            <select data-style="fontFamily">${fontOptions}</select>
          </div>
          <div class="field">
            <label>Font Google Kustom (Opsional)</label>
            <input type="text" data-style="customFont" placeholder="cth: Lobster, Pacifico..." value="${escapeAttr(s.customFont || '')}" />
          </div>
          <div class="field">
            <label>Ukuran Font <span data-val-for="fontSize">${s.fontSize}px</span></label>
            <input type="range" min="16" max="240" data-style="fontSize" data-num="1" value="${s.fontSize}" />
          </div>
          <div class="field">
            <label>Ketebalan (Weight)</label>
            <select data-style="fontWeight" data-num="1">
              <option value="400" ${s.fontWeight == 400 ? 'selected' : ''}>Regular (400)</option>
              <option value="600" ${s.fontWeight == 600 ? 'selected' : ''}>SemiBold (600)</option>
              <option value="700" ${s.fontWeight == 700 ? 'selected' : ''}>Bold (700)</option>
              <option value="800" ${s.fontWeight == 800 ? 'selected' : ''}>ExtraBold (800)</option>
              <option value="900" ${s.fontWeight == 900 ? 'selected' : ''}>Black (900)</option>
            </select>
          </div>
          <div class="field">
            <label>Jarak Huruf <span data-val-for="letterSpacing">${s.letterSpacing}px</span></label>
            <input type="range" min="-4" max="24" step="0.5" data-style="letterSpacing" data-num="1" value="${s.letterSpacing}" />
          </div>
          <div class="field">
            <label>Rotasi <span data-val-for="rotation">${item.rotation || 0}°</span></label>
            <input type="range" min="-45" max="45" data-prop="rotation" data-num="1" value="${item.rotation || 0}" />
          </div>
        </div>
        <div class="toggle-row" style="margin-top:6px;">
          <span>Huruf Miring (Italic)</span>
          <label class="switch">
            <input type="checkbox" data-style="italic" ${s.italic ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="toggle-row">
          <span>HURUF BESAR SEMUA (Uppercase)</span>
          <label class="switch">
            <input type="checkbox" data-style="uppercase" ${s.uppercase ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
      </div>

      <!-- COLOR & GRADIENT -->
      <div class="section-card">
        <div class="section-title">🎨 Warna & Gradasi</div>
        <div class="form-grid">
          <div class="field">
            <label>Tipe Warna</label>
            <select data-style="fillType">
              <option value="solid" ${s.fillType === 'solid' ? 'selected' : ''}>Warna Solid</option>
              <option value="gradient" ${s.fillType === 'gradient' ? 'selected' : ''}>Gradasi 2 Warna</option>
            </select>
          </div>
          <div class="field">
            <label>Opasitas <span data-val-for="opacity">${s.opacity}%</span></label>
            <input type="range" min="10" max="100" data-style="opacity" data-num="1" value="${s.opacity}" />
          </div>
          <div class="field" id="solidColorField" style="${s.fillType === 'gradient' ? 'display:none' : ''}">
            <label>Warna Teks</label>
            <input type="color" data-style="color" value="${s.color || '#ffffff'}" />
          </div>
          <div class="field grad-field" style="${s.fillType !== 'gradient' ? 'display:none' : ''}">
            <label>Gradasi Awal</label>
            <input type="color" data-style="gradientStart" value="${s.gradientStart || '#38bdf8'}" />
          </div>
          <div class="field grad-field" style="${s.fillType !== 'gradient' ? 'display:none' : ''}">
            <label>Gradasi Akhir</label>
            <input type="color" data-style="gradientEnd" value="${s.gradientEnd || '#a855f7'}" />
          </div>
          <div class="field grad-field" style="${s.fillType !== 'gradient' ? 'display:none' : ''}">
            <label>Sudut Gradasi <span data-val-for="gradientAngle">${s.gradientAngle}°</span></label>
            <input type="range" min="0" max="360" data-style="gradientAngle" data-num="1" value="${s.gradientAngle ?? 135}" />
          </div>
        </div>
      </div>

      <!-- STROKE / OUTLINE -->
      <div class="section-card">
        <div class="section-title">
          <span>✏️ Garis Tepi (Stroke / Outline)</span>
          <label class="switch">
            <input type="checkbox" data-style="strokeEnabled" ${s.strokeEnabled ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="form-grid">
          <div class="field">
            <label>Ketebalan Stroke <span data-val-for="strokeWidth">${s.strokeWidth}px</span></label>
            <input type="range" min="0" max="24" data-style="strokeWidth" data-num="1" value="${s.strokeWidth}" />
          </div>
          <div class="field">
            <label>Warna Stroke</label>
            <input type="color" data-style="strokeColor" value="${s.strokeColor || '#000000'}" />
          </div>
        </div>
      </div>

      <!-- SHADOW & NEON GLOW -->
      <div class="section-card">
        <div class="section-title">
          <span>🌑 Bayangan (Shadow)</span>
          <label class="switch">
            <input type="checkbox" data-style="shadowEnabled" ${s.shadowEnabled ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="form-grid">
          <div class="field">
            <label>Warna Shadow</label>
            <input type="color" data-style="shadowColor" value="${s.shadowColor || '#000000'}" />
          </div>
          <div class="field">
            <label>Opasitas Shadow <span data-val-for="shadowOpacity">${s.shadowOpacity}%</span></label>
            <input type="range" min="0" max="100" data-style="shadowOpacity" data-num="1" value="${s.shadowOpacity}" />
          </div>
          <div class="field">
            <label>Geser X <span data-val-for="shadowX">${s.shadowX}px</span></label>
            <input type="range" min="-30" max="30" data-style="shadowX" data-num="1" value="${s.shadowX}" />
          </div>
          <div class="field">
            <label>Geser Y <span data-val-for="shadowY">${s.shadowY}px</span></label>
            <input type="range" min="-30" max="30" data-style="shadowY" data-num="1" value="${s.shadowY}" />
          </div>
          <div class="field">
            <label>Blur Shadow <span data-val-for="shadowBlur">${s.shadowBlur}px</span></label>
            <input type="range" min="0" max="48" data-style="shadowBlur" data-num="1" value="${s.shadowBlur}" />
          </div>
        </div>

        <hr style="border:none; border-top:1px solid var(--border); margin:14px 0;" />

        <div class="section-title" style="margin-bottom:8px;">
          <span>💡 Efek Neon Glow</span>
          <label class="switch">
            <input type="checkbox" data-style="glowEnabled" ${s.glowEnabled ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="form-grid">
          <div class="field">
            <label>Warna Glow</label>
            <input type="color" data-style="glowColor" value="${s.glowColor || '#38bdf8'}" />
          </div>
          <div class="field">
            <label>Intensitas Glow <span data-val-for="glowBlur">${s.glowBlur}px</span></label>
            <input type="range" min="4" max="60" data-style="glowBlur" data-num="1" value="${s.glowBlur}" />
          </div>
        </div>
      </div>

      <!-- BACKGROUND BOX -->
      <div class="section-card">
        <div class="section-title">
          <span>📦 Kotak Background (Badge)</span>
          <label class="switch">
            <input type="checkbox" data-style="bgEnabled" ${s.bgEnabled ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>
        <div class="form-grid">
          <div class="field">
            <label>Warna Kotak</label>
            <input type="color" data-style="bgColor" value="${s.bgColor || '#0f172a'}" />
          </div>
          <div class="field">
            <label>Opasitas Kotak <span data-val-for="bgOpacity">${s.bgOpacity}%</span></label>
            <input type="range" min="0" max="100" data-style="bgOpacity" data-num="1" value="${s.bgOpacity}" />
          </div>
          <div class="field">
            <label>Sudut Membulat <span data-val-for="bgRadius">${s.bgRadius}px</span></label>
            <input type="range" min="0" max="60" data-style="bgRadius" data-num="1" value="${s.bgRadius}" />
          </div>
          <div class="field">
            <label>Padding Horizontal <span data-val-for="bgPaddingX">${s.bgPaddingX}px</span></label>
            <input type="range" min="4" max="80" data-style="bgPaddingX" data-num="1" value="${s.bgPaddingX}" />
          </div>
          <div class="field">
            <label>Padding Vertikal <span data-val-for="bgPaddingY">${s.bgPaddingY}px</span></label>
            <input type="range" min="4" max="50" data-style="bgPaddingY" data-num="1" value="${s.bgPaddingY}" />
          </div>
          <div class="field">
            <label>Tebal Border <span data-val-for="bgBorderWidth">${s.bgBorderWidth}px</span></label>
            <input type="range" min="0" max="10" data-style="bgBorderWidth" data-num="1" value="${s.bgBorderWidth}" />
          </div>
          <div class="field">
            <label>Warna Border</label>
            <input type="color" data-style="bgBorderColor" value="${s.bgBorderColor || '#38bdf8'}" />
          </div>
          <div class="field">
            <label>Efek Kaca (Blur) <span data-val-for="bgBlur">${s.bgBlur}px</span></label>
            <input type="range" min="0" max="24" data-style="bgBlur" data-num="1" value="${s.bgBlur}" />
          </div>
        </div>
      </div>
    `;

    bindStyleEditorEvents(item.id);
    updateMiniPreview();
  }

  function bindStyleEditorEvents(itemId) {
    styleEditorContainer.querySelectorAll('[data-prop], [data-style]').forEach((input) => {
      const evtName = input.type === 'checkbox' || input.tagName === 'SELECT' ? 'change' : 'input';
      input.addEventListener(evtName, () => {
        let val;
        if (input.type === 'checkbox') {
          val = input.checked;
        } else if (input.dataset.num) {
          val = Number(input.value);
        } else {
          val = input.value;
        }

        if (input.dataset.prop) {
          const key = input.dataset.prop;
          const lbl = styleEditorContainer.querySelector(`[data-val-for="${key}"]`);
          if (lbl) lbl.textContent = key === 'rotation' ? `${val}°` : String(val);
          if (key === 'soundUp' || key === 'soundDown' || key === 'soundOnFinish') {
            ObsShared.playSound(val, appState.audio?.volume ?? 80);
          }
          queuePatch(itemId, { [key]: val }, 90);
        } else if (input.dataset.style) {
          const key = input.dataset.style;
          const lbl = styleEditorContainer.querySelector(`[data-val-for="${key}"]`);
          if (lbl) {
            const unit = key.includes('Opacity') || key === 'opacity' ? '%' : key.includes('Angle') ? '°' : 'px';
            lbl.textContent = `${val}${unit}`;
          }
          if (key === 'fillType') {
            const isGrad = val === 'gradient';
            const solidF = document.getElementById('solidColorField');
            if (solidF) solidF.style.display = isGrad ? 'none' : '';
            styleEditorContainer.querySelectorAll('.grad-field').forEach((f) => {
              f.style.display = isGrad ? '' : 'none';
            });
          }
          queuePatch(itemId, { style: { [key]: val } }, 70);
        }
      });
    });

    // Timer duration (seconds) input
    const durInput = document.getElementById('timerDurSecInput');
    if (durInput) {
      durInput.addEventListener('change', () => {
        const sec = Math.max(1, Number(durInput.value) || 60);
        queuePatch(itemId, { durationMs: sec * 1000 }, 80);
      });
    }

    // Hotkey recorder inputs
    styleEditorContainer.querySelectorAll('.hotkey-input').forEach((inp) => {
      inp.addEventListener('click', () => {
        styleEditorContainer.querySelectorAll('.hotkey-input').forEach((i) => i.classList.remove('recording'));
        inp.classList.add('recording');
        inp.value = 'Tekan tombol...';
        recordingHotkeyTarget = { itemId, keyName: inp.dataset.hkKey, inputEl: inp };
      });
    });
    styleEditorContainer.querySelectorAll('[data-hk-clear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const keyName = btn.dataset.hkClear;
        const inp = styleEditorContainer.querySelector(`.hotkey-input[data-hk-key="${keyName}"]`);
        if (inp) {
          inp.value = '';
          inp.classList.remove('recording');
        }
        recordingHotkeyTarget = null;
        queuePatch(itemId, { hotkeys: { [keyName]: '' } }, 30);
        showToast('Hotkey dihapus');
      });
    });

    // Save preset button
    const btnSave = document.getElementById('btnSavePreset');
    if (btnSave) {
      btnSave.addEventListener('click', async () => {
        const item = getSelectedItem();
        if (!item) return;
        const name = prompt('Beri nama preset gaya ini:', 'Gaya Saya');
        if (!name || !name.trim()) return;
        try {
          await ObsStore.addPreset(name.trim(), item.style);
          showToast('PRESET BERHASIL DISIMPAN!');
          renderStyleTab(true);
        } catch (e) {
          showToast(e.message);
        }
      });
    }

    // Apply or delete preset
    styleEditorContainer.querySelectorAll('.preset-chip').forEach((chip) => {
      chip.addEventListener('click', async (e) => {
        const delBtn = e.target.closest('[data-del-preset]');
        if (delBtn) {
          e.stopPropagation();
          const pid = delBtn.dataset.delPreset;
          if (confirm('Hapus preset ini?')) {
            await ObsStore.deletePreset(pid).catch((err) => showToast(err.message));
            showToast('PRESET DIHAPUS');
            renderStyleTab(true);
          }
          return;
        }
        const preset = appState.presets.find((p) => p.id === chip.dataset.presetId);
        if (!preset) return;
        await ObsStore.patchItem(itemId, { style: preset.style }).catch((err) => showToast(err.message));
        showToast(`PRESET "${preset.name}" DITERAPKAN!`);
        renderStyleTab(true);
      });
    });
  }

  // ======================== TAB 4: SETUP (OBS & HP + CLOUD ROOM) ========================
  async function loadNetworkInfo() {
    try {
      networkInfo = await ObsStore.getNetworkInfo();
      const previewLink = document.getElementById('previewObsLink');
      if (previewLink && networkInfo && networkInfo.obsUrl) {
        previewLink.href = networkInfo.obsUrl;
      }
      renderSetupTab();
    } catch {
      // ignore
    }
  }

  function renderSetupTab() {
    const obsInput = document.getElementById('obsUrlInput');
    const mobInput = document.getElementById('mobileUrlInput');
    const qrBox = document.getElementById('qrBox');
    const resHint = document.getElementById('obsResHint');
    const perItemUrls = document.getElementById('perItemUrls');
    const modeBadge = document.getElementById('modeBadge');
    const roomInput = document.getElementById('roomIdInput');
    const pinSection = document.getElementById('pinSection');
    const pinStatusLabel = document.getElementById('pinStatusLabel');

    const isCloud = ObsStore.getMode() === 'firebase';
    if (modeBadge) {
      modeBadge.textContent = isCloud ? 'CLOUD FIREBASE' : 'SERVER LOKAL';
      modeBadge.className = `pill-tag ${isCloud ? 'pill-mint' : 'pill-slate'}`;
    }
    if (roomInput && document.activeElement !== roomInput) {
      roomInput.value = ObsStore.getRoomId();
    }
    if (pinSection) {
      pinSection.style.opacity = isCloud ? '1' : '0.45';
    }
    if (pinStatusLabel) {
      pinStatusLabel.textContent = !isCloud ? 'KHUSUS CLOUD' : ObsStore.hasPin() ? 'AKTIF 🔒' : 'NONAKTIF';
    }

    resHint.textContent = `${appState.canvas.width} × ${appState.canvas.height}`;

    // Sync global audio UI
    const audio = appState.audio || { enabled: true, volume: 80, playInController: false };
    const aEn = document.getElementById('audioEnabledToggle');
    const aCtrl = document.getElementById('audioControllerToggle');
    const aVol = document.getElementById('audioVolumeRange');
    const aLbl = document.getElementById('audioVolumeLabel');
    if (aEn) aEn.checked = Boolean(audio.enabled);
    if (aCtrl) aCtrl.checked = Boolean(audio.playInController);
    if (aVol) aVol.value = String(audio.volume ?? 80);
    if (aLbl) aLbl.textContent = `${audio.volume ?? 80}%`;

    if (networkInfo) {
      obsInput.value = networkInfo.obsUrl;
      mobInput.value = networkInfo.mobileUrl;
      const svg = MiniQR.toSvg(networkInfo.mobileUrl, 210);
      qrBox.innerHTML = svg
        ? `${svg}<div class="mono-label muted-meta">SCAN DENGAN KAMERA HP ANDA</div>`
        : `<div class="mono-label muted-meta">BUKA ${escapeHtml(networkInfo.mobileUrl)} DI HP</div>`;
    }

    // Individual item OBS links
    if (!appState.items.length) {
      perItemUrls.innerHTML = `<div class="mono-label muted-meta">BELUM ADA ITEM.</div>`;
    } else {
      perItemUrls.innerHTML = appState.items
        .map((it) => {
          const u = ObsStore.getSingleItemOverlayUrl(it.id, networkInfo);
          return `
            <div>
              <div class="mono-label" style="margin-bottom:5px;">${escapeHtml(it.name)}</div>
              <div class="url-box" style="margin-top:0;">
                <input type="text" readonly value="${escapeAttr(u)}" />
                <button class="btn btn-secondary btn-sm" data-copy="${escapeAttr(u)}">SALIN</button>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  document.getElementById('btnSwitchRoom').addEventListener('click', () => {
    const val = document.getElementById('roomIdInput').value;
    try {
      ObsStore.switchRoom(val);
    } catch (e) {
      showToast(e.message);
    }
  });

  document.getElementById('btnSavePin').addEventListener('click', async () => {
    const val = document.getElementById('pinSetInput').value;
    try {
      await ObsStore.setRoomPin(val);
      document.getElementById('pinSetInput').value = '';
      showToast(val.trim() ? 'PIN ROOM BERHASIL DIPASANG!' : 'PIN ROOM DIHAPUS!');
      renderSetupTab();
    } catch (e) {
      showToast(e.message);
    }
  });

  document.getElementById('btnUnlockPin').addEventListener('click', async () => {
    const inp = document.getElementById('pinUnlockInput');
    const errEl = document.getElementById('pinErrorMsg');
    const ok = await ObsStore.unlockWithPin(inp.value);
    if (ok) {
      inp.value = '';
      errEl.style.display = 'none';
      document.getElementById('pinLockModal').style.display = 'none';
      showToast('ROOM BERHASIL DIBUKA!');
    } else {
      errEl.style.display = 'block';
    }
  });

  document.getElementById('pinUnlockInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('btnUnlockPin').click();
  });

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('Link disalin!'));
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Link disalin!');
    }
  }

  document.getElementById('btnCopyObs').addEventListener('click', () => {
    copyText(document.getElementById('obsUrlInput').value);
  });
  document.getElementById('btnCopyMobile').addEventListener('click', () => {
    copyText(document.getElementById('mobileUrlInput').value);
  });
  document.getElementById('perItemUrls').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-copy]');
    if (btn) copyText(btn.dataset.copy);
  });

  document.querySelectorAll('[data-canvas-preset]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const [width, height] = btn.dataset.canvasPreset.split(',').map(Number);
      await ObsStore.patchCanvas({ width, height }).catch((e) => showToast(e.message));
      showToast(`KANVAS DIUBAH KE ${width} × ${height}`);
    });
  });

  // ======================== AUDIO & HOTKEY HELPERS ========================
  function playControllerSfx(name) {
    if (appState.audio && appState.audio.enabled && appState.audio.playInController) {
      ObsShared.playSound(name, appState.audio.volume ?? 80);
    }
  }

  function parseDurationInput(str) {
    if (/^\d+(\.\d+)?$/.test(str)) {
      return Math.round(Number(str) * 60000);
    }
    const parts = str.split(':').map((p) => Number(p));
    if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
    if (parts.length === 2) return (parts[0] * 60 + parts[1]) * 1000;
    if (parts.length === 3) return (parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000;
    return null;
  }

  function formatKeyCombo(e) {
    const ignored = new Set(['Control', 'Shift', 'Alt', 'Meta']);
    if (ignored.has(e.key)) return null;
    const parts = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    let keyName = e.code && e.code.startsWith('Numpad') ? e.code : e.key;
    if (keyName === ' ') keyName = 'Space';
    if (keyName.length === 1) keyName = keyName.toUpperCase();
    parts.push(keyName);
    return parts.join('+');
  }

  // Global Audio Controls in Setup Tab
  document.getElementById('audioEnabledToggle').addEventListener('change', (e) => {
    ObsStore.patchAudio({ enabled: e.target.checked }).catch(() => {});
  });
  document.getElementById('audioControllerToggle').addEventListener('change', (e) => {
    ObsStore.patchAudio({ playInController: e.target.checked }).catch(() => {});
  });
  let audioVolTimer = null;
  document.getElementById('audioVolumeRange').addEventListener('input', (e) => {
    const v = Number(e.target.value);
    document.getElementById('audioVolumeLabel').textContent = `${v}%`;
    clearTimeout(audioVolTimer);
    audioVolTimer = setTimeout(() => {
      ObsStore.patchAudio({ volume: v }).catch(() => {});
    }, 100);
  });
  document.querySelectorAll('[data-test-sfx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vol = Number(document.getElementById('audioVolumeRange').value) || 80;
      ObsShared.playSound(btn.dataset.testSfx, vol);
    });
  });

  // Global Keyboard Hotkeys listener (PC)
  window.addEventListener('keydown', async (e) => {
    if (recordingHotkeyTarget) {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        recordingHotkeyTarget.inputEl.classList.remove('recording');
        const curItem = appState.items.find((i) => i.id === recordingHotkeyTarget.itemId);
        recordingHotkeyTarget.inputEl.value = (curItem && curItem.hotkeys && curItem.hotkeys[recordingHotkeyTarget.keyName]) || '';
        recordingHotkeyTarget = null;
        return;
      }
      const combo = formatKeyCombo(e);
      if (!combo) return;
      const { itemId, keyName, inputEl } = recordingHotkeyTarget;
      recordingHotkeyTarget = null;
      inputEl.classList.remove('recording');
      inputEl.value = combo;
      queuePatch(itemId, { hotkeys: { [keyName]: combo } }, 30);
      showToast(`Hotkey disimpan: ${combo}`);
      return;
    }

    // Ignore when typing in form fields
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const combo = formatKeyCombo(e);
    if (!combo) return;

    for (const item of appState.items) {
      const hk = item.hotkeys || {};
      if (item.type === 'counter') {
        if (hk.inc === combo) {
          e.preventDefault();
          const step = Number(item.step) || 1;
          await ObsStore.stepCounter(item.id, { delta: step }).catch((err) => showToast(err.message));
          playControllerSfx(item.soundUp);
          showToast(`⌨️ ${combo} → ${item.name} +${step}`);
          return;
        }
        if (hk.dec === combo) {
          e.preventDefault();
          const step = Number(item.step) || 1;
          await ObsStore.stepCounter(item.id, { delta: -step }).catch((err) => showToast(err.message));
          playControllerSfx(item.soundDown);
          showToast(`⌨️ ${combo} → ${item.name} −${step}`);
          return;
        }
        if (hk.reset === combo) {
          e.preventDefault();
          await ObsStore.stepCounter(item.id, { reset: true }).catch((err) => showToast(err.message));
          showToast(`⌨️ ${combo} → RESET ${item.name}`);
          return;
        }
      } else if (item.type === 'timer') {
        if (hk.startPause === combo) {
          e.preventDefault();
          await ObsStore.controlTimer(item.id, { action: 'toggle' }).catch((err) => showToast(err.message));
          showToast(`⌨️ ${combo} → ${item.name} ${item.running ? 'DIJEDA' : 'DIMULAI'}`);
          return;
        }
        if (hk.reset === combo) {
          e.preventDefault();
          await ObsStore.controlTimer(item.id, { action: 'reset' }).catch((err) => showToast(err.message));
          showToast(`⌨️ ${combo} → RESET ${item.name}`);
          return;
        }
      }
      if (hk.toggle === combo) {
        e.preventDefault();
        await ObsStore.patchItem(item.id, { visible: !item.visible }).catch((err) => showToast(err.message));
        showToast(`⌨️ ${combo} → ${item.name} ${item.visible ? 'DISEMBUNYIKAN' : 'DITAMPILKAN'}`);
        return;
      }
    }
  });

  // Live timer readout ticker for Remote & Canvas tabs
  setInterval(() => {
    for (const item of appState.items) {
      if (item.type !== 'timer' || !item.running) continue;
      const formatted = ObsShared.formatTimerValue(item, clockOffset);
      const readout = document.querySelector(`[data-timer-readout="${CSS.escape(item.id)}"]`);
      if (readout && readout.textContent !== formatted) {
        readout.textContent = formatted;
      }
      if (activeTab === 'canvas') {
        const el = canvasStage.querySelector(`.obs-item[data-id="${CSS.escape(item.id)}"]`);
        if (el) {
          const s = el.querySelector('.obs-text-stroke');
          const f = el.querySelector('.obs-text-fill');
          if (s) s.textContent = formatted;
          if (f) f.textContent = formatted;
        }
      }
    }
  }, 200);

  // ======================== REALTIME SYNC (CLOUD FIREBASE / LOCAL SSE) ========================
  function applyIncomingState(nextState, meta, offset) {
    appState = nextState;
    if (typeof offset === 'number') {
      clockOffset = offset;
    }
    ensureSelection();

    if (activeTab === 'remote') {
      renderRemoteTab();
    } else if (activeTab === 'canvas' && !isDragging) {
      renderCanvas();
    } else if (activeTab === 'style') {
      const rebuild = meta && (meta.type === 'preset_add' || meta.type === 'preset_delete' || meta.type === 'delete');
      renderStyleTab(Boolean(rebuild));
    } else if (activeTab === 'setup') {
      renderSetupTab();
    }
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  // Boot via ObsStore
  ObsStore.init({
    isOverlay: false,
    onState: (st, meta, offset) => applyIncomingState(st, meta, offset),
    onConnection: (connected, activeMode) => {
      statusDot.classList.toggle('offline', !connected);
      if (statusLabel) {
        statusLabel.textContent = connected
          ? activeMode === 'firebase'
            ? 'CLOUD LIVE'
            : 'LOCAL LIVE'
          : 'OFFLINE';
      }
    },
    onPinState: ({ locked }) => {
      const modal = document.getElementById('pinLockModal');
      const roomLbl = document.getElementById('pinModalRoomName');
      if (roomLbl) roomLbl.textContent = ObsStore.getRoomId();
      if (modal) modal.style.display = locked ? 'flex' : 'none';
      if (activeTab === 'setup') renderSetupTab();
    },
  });
  loadNetworkInfo();
})();
