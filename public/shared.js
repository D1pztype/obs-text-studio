(function (global) {
  const GOOGLE_FONTS = [
    { name: 'Montserrat', weights: '400;600;700;800;900' },
    { name: 'Bebas Neue', weights: '400' },
    { name: 'Poppins', weights: '400;600;700;800;900' },
    { name: 'Anton', weights: '400' },
    { name: 'Oswald', weights: '400;600;700' },
    { name: 'Bangers', weights: '400' },
    { name: 'Russo One', weights: '400' },
    { name: 'Orbitron', weights: '500;700;900' },
    { name: 'Press Start 2P', weights: '400' },
    { name: 'Inter', weights: '400;600;700;800;900' },
    { name: 'Rubik', weights: '400;600;700;800;900' },
    { name: 'Righteous', weights: '400' },
    { name: 'Teko', weights: '500;600;700' },
    { name: 'Black Ops One', weights: '400' },
    { name: 'Permanent Marker', weights: '400' },
    { name: 'Fredoka', weights: '500;600;700' },
    { name: 'Barlow Condensed', weights: '600;700;800' },
    { name: 'JetBrains Mono', weights: '500;700;800' },
    { name: 'Playfair Display', weights: '600;700;900' },
    { name: 'Chakra Petch', weights: '600;700' },
    { name: 'Titan One', weights: '400' },
    { name: 'Kanit', weights: '500;700;800;900' },
  ];

  const loadedFonts = new Set();

  function loadGoogleFont(fontName) {
    if (!fontName || typeof fontName !== 'string') return;
    const clean = fontName.trim();
    if (!clean || loadedFonts.has(clean)) return;
    // Skip generic system font keywords
    if (/^(sans-serif|serif|monospace|arial|impact|georgia|verdana|tahoma|segoe ui)$/i.test(clean)) {
      return;
    }
    loadedFonts.add(clean);
    const known = GOOGLE_FONTS.find((f) => f.name.toLowerCase() === clean.toLowerCase());
    const familyParam = known
      ? `${known.name.replace(/\s+/g, '+')}:wght@${known.weights}`
      : `${clean.replace(/\s+/g, '+')}:wght@400;600;700;800;900`;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${familyParam}&display=swap`;
    document.head.appendChild(link);
  }

  function hexToRgba(hex, opacityPercent = 100) {
    const clean = String(hex || '#000000').replace('#', '').trim();
    const alpha = Math.max(0, Math.min(1, Number(opacityPercent) / 100));
    if (clean.length === 3) {
      const r = parseInt(clean[0] + clean[0], 16);
      const g = parseInt(clean[1] + clean[1], 16);
      const b = parseInt(clean[2] + clean[2], 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    if (clean.length === 6) {
      const r = parseInt(clean.slice(0, 2), 16);
      const g = parseInt(clean.slice(2, 4), 16);
      const b = parseInt(clean.slice(4, 6), 16);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    return `rgba(0, 0, 0, ${alpha})`;
  }

  function formatCounterValue(item) {
    const num = Number(item.value);
    const safeNum = Number.isFinite(num) ? num : 0;
    const isNeg = safeNum < 0;
    const absNum = Math.abs(safeNum);
    let formatted;

    if (item.thousandsSep) {
      formatted = absNum.toLocaleString('id-ID');
    } else {
      formatted = String(absNum);
    }

    const pad = Math.max(0, Math.min(10, Number(item.padDigits) || 0));
    if (pad > 0 && Number.isInteger(absNum) && !item.thousandsSep) {
      formatted = formatted.padStart(pad, '0');
    }

    if (isNeg) formatted = '-' + formatted;
    return `${item.prefix || ''}${formatted}${item.suffix || ''}`;
  }

  const SOUND_OPTIONS = [
    { value: 'none', label: 'Tanpa Suara' },
    { value: 'coin', label: 'Coin / Ding (Skor Naik)' },
    { value: 'pop', label: 'Pop Halus' },
    { value: 'arcade', label: 'Arcade 8-Bit' },
    { value: 'down', label: 'Turun (Skor Kurang)' },
    { value: 'alarm', label: 'Alarm Timer (3x Beep)' },
    { value: 'whistle', label: 'Peluit Singkat' },
  ];

  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(ctx, freqStart, freqEnd, startOffset, duration, type, peakGain) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playSound(name, volumePercent = 80) {
    if (!name || name === 'none') return;
    const vol = Math.max(0, Math.min(1, Number(volumePercent) / 100));
    if (vol <= 0) return;
    const ctx = getAudioCtx();
    if (!ctx) return;

    const g = 0.28 * vol;
    if (name === 'coin') {
      playTone(ctx, 987.77, 987.77, 0, 0.09, 'sine', g);
      playTone(ctx, 1318.51, 1318.51, 0.08, 0.24, 'sine', g);
    } else if (name === 'pop') {
      playTone(ctx, 320, 680, 0, 0.09, 'sine', g * 1.1);
    } else if (name === 'arcade') {
      playTone(ctx, 523.25, 659.25, 0, 0.07, 'square', g * 0.45);
      playTone(ctx, 659.25, 1046.5, 0.06, 0.14, 'square', g * 0.45);
    } else if (name === 'down') {
      playTone(ctx, 440, 260, 0, 0.16, 'triangle', g * 0.9);
    } else if (name === 'alarm') {
      for (let i = 0; i < 3; i++) {
        playTone(ctx, 880, 880, i * 0.22, 0.14, 'square', g * 0.5);
      }
    } else if (name === 'whistle') {
      playTone(ctx, 1750, 2200, 0, 0.12, 'sine', g * 0.75);
      playTone(ctx, 2100, 1850, 0.13, 0.16, 'sine', g * 0.75);
    }
  }

  function getTimerMs(item, clockOffset = 0) {
    const base = Number(item.baseMs) || 0;
    if (!item.running || !item.startedAt) return Math.max(0, base);
    const nowServer = Date.now() + clockOffset;
    const elapsed = Math.max(0, nowServer - Number(item.startedAt));
    if (item.mode === 'countdown') {
      return Math.max(0, base - elapsed);
    }
    return base + elapsed;
  }

  function formatTimerValue(item, clockOffset = 0) {
    const ms = getTimerMs(item, clockOffset);
    if (item.mode === 'countdown' && ms <= 0 && item.finishText && item.finishText.trim()) {
      return `${item.prefix || ''}${item.finishText.trim()}${item.suffix || ''}`;
    }
    // For countdown, ceil seconds so 5:00 stays 05:00 until 4:59.999
    const totalSec = item.mode === 'countdown' ? Math.ceil(ms / 1000) : Math.floor(ms / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad2 = (n) => String(n).padStart(2, '0');
    const timeStr =
      item.showHours || hrs > 0
        ? `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`
        : `${pad2(mins)}:${pad2(secs)}`;
    return `${item.prefix || ''}${timeStr}${item.suffix || ''}`;
  }

  function getDisplayText(item, options = {}) {
    if (item.type === 'counter') {
      return formatCounterValue(item);
    }
    if (item.type === 'timer') {
      return formatTimerValue(item, options.clockOffset || 0);
    }
    return item.text ?? '';
  }

  function getActiveFont(style) {
    if (style.customFont && style.customFont.trim()) {
      return style.customFont.trim();
    }
    return style.fontFamily || 'Montserrat';
  }

  /**
   * Renders an item into a DOM node `.obs-item`.
   * Reused by both OBS overlay and the interactive controller canvas.
   */
  function renderItemElement(el, item, options = {}) {
    const s = item.style || {};
    const fontName = getActiveFont(s);
    loadGoogleFont(fontName);

    const textContent = getDisplayText(item, options);
    const isHidden = item.visible === false;

    el.dataset.id = item.id;
    el.dataset.type = item.type;
    el.classList.toggle('is-hidden', isHidden);

    if (!options.skipPosition) {
      el.style.left = `${item.x || 0}px`;
      el.style.top = `${item.y || 0}px`;
      el.style.zIndex = String(item.zIndex || 1);
      el.style.transform = `translate(-50%, -50%) rotate(${Number(item.rotation) || 0}deg)`;
    }

    // Build inner structure once
    let box = el.querySelector('.obs-box');
    if (!box) {
      el.innerHTML = `
        <div class="obs-box">
          <div class="obs-text-stack">
            <span class="obs-text-stroke" aria-hidden="true"></span>
            <span class="obs-text-fill"></span>
          </div>
        </div>
      `;
      box = el.querySelector('.obs-box');
    }

    const stack = box.querySelector('.obs-text-stack');
    const strokeSpan = box.querySelector('.obs-text-stroke');
    const fillSpan = box.querySelector('.obs-text-fill');

    // Box / badge styling
    box.style.opacity = String(Math.max(0, Math.min(1, (s.opacity ?? 100) / 100)));
    if (s.bgEnabled) {
      box.style.background = hexToRgba(s.bgColor || '#0f172a', s.bgOpacity ?? 70);
      box.style.padding = `${s.bgPaddingY ?? 14}px ${s.bgPaddingX ?? 28}px`;
      box.style.borderRadius = `${s.bgRadius ?? 18}px`;
      box.style.border =
        (s.bgBorderWidth || 0) > 0
          ? `${s.bgBorderWidth}px solid ${s.bgBorderColor || '#38bdf8'}`
          : 'none';
      box.style.backdropFilter = (s.bgBlur || 0) > 0 ? `blur(${s.bgBlur}px)` : 'none';
      box.style.webkitBackdropFilter = box.style.backdropFilter;
    } else {
      box.style.background = 'transparent';
      box.style.padding = '4px 8px';
      box.style.borderRadius = '0px';
      box.style.border = 'none';
      box.style.backdropFilter = 'none';
      box.style.webkitBackdropFilter = 'none';
    }

    // Typography shared on stack
    const fontFamilyCss = `'${fontName}', sans-serif`;
    stack.style.fontFamily = fontFamilyCss;
    stack.style.fontSize = `${s.fontSize || 72}px`;
    stack.style.fontWeight = String(s.fontWeight || 700);
    stack.style.fontStyle = s.italic ? 'italic' : 'normal';
    stack.style.textTransform = s.uppercase ? 'uppercase' : 'none';
    stack.style.letterSpacing = `${s.letterSpacing ?? 0}px`;
    stack.style.lineHeight = String(s.lineHeight ?? 1.15);
    stack.style.textAlign = s.textAlign || 'center';

    // Shadow & Glow via CSS filter (works cleanly with gradient + stroke!)
    const filters = [];
    if (s.shadowEnabled) {
      const shadowCol = hexToRgba(s.shadowColor || '#000000', s.shadowOpacity ?? 75);
      filters.push(`drop-shadow(${s.shadowX ?? 0}px ${s.shadowY ?? 6}px ${s.shadowBlur ?? 14}px ${shadowCol})`);
    }
    if (s.glowEnabled) {
      const glowBlur = Number(s.glowBlur) || 20;
      const glowCol = s.glowColor || '#38bdf8';
      filters.push(`drop-shadow(0 0 ${Math.round(glowBlur * 0.5)}px ${glowCol})`);
      filters.push(`drop-shadow(0 0 ${glowBlur}px ${glowCol})`);
    }
    stack.style.filter = filters.length ? filters.join(' ') : 'none';

    // Fill vs Stroke layering
    strokeSpan.textContent = textContent;
    fillSpan.textContent = textContent;

    const hasStroke = Boolean(s.strokeEnabled) && Number(s.strokeWidth) > 0;
    const isGradient = s.fillType === 'gradient';

    if (hasStroke) {
      strokeSpan.style.display = 'block';
      strokeSpan.style.webkitTextStroke = `${Number(s.strokeWidth) * 2}px ${s.strokeColor || '#000000'}`;
      strokeSpan.style.color = s.strokeColor || '#000000';
      strokeSpan.style.paintOrder = 'stroke fill';
      strokeSpan.style.strokeLinejoin = 'round';
    } else {
      strokeSpan.style.display = 'none';
    }

    if (isGradient) {
      fillSpan.style.background = `linear-gradient(${s.gradientAngle ?? 135}deg, ${s.gradientStart || '#38bdf8'}, ${s.gradientEnd || '#a855f7'})`;
      fillSpan.style.webkitBackgroundClip = 'text';
      fillSpan.style.backgroundClip = 'text';
      fillSpan.style.webkitTextFillColor = 'transparent';
      fillSpan.style.color = 'transparent';
    } else {
      fillSpan.style.background = 'none';
      fillSpan.style.webkitBackgroundClip = 'border-box';
      fillSpan.style.backgroundClip = 'border-box';
      fillSpan.style.webkitTextFillColor = s.color || '#ffffff';
      fillSpan.style.color = s.color || '#ffffff';
    }
  }

  function triggerAnimation(el, animName, direction = 'up') {
    if (!animName || animName === 'none') return;
    const box = el.querySelector('.obs-box');
    if (!box) return;
    const animClasses = [
      'anim-pop',
      'anim-bounce',
      'anim-slide-up',
      'anim-slide-down',
      'anim-shake',
      'anim-flip',
      'anim-glow-pulse',
    ];
    box.classList.remove(...animClasses);
    // Force reflow to restart CSS keyframe animation
    void box.offsetWidth;
    let cls = `anim-${animName}`;
    if (animName === 'slide-up' && direction === 'down') {
      cls = 'anim-slide-down';
    }
    box.classList.add(cls);
  }

  global.ObsShared = {
    GOOGLE_FONTS,
    SOUND_OPTIONS,
    loadGoogleFont,
    hexToRgba,
    playSound,
    formatCounterValue,
    getTimerMs,
    formatTimerValue,
    getDisplayText,
    getActiveFont,
    renderItemElement,
    triggerAnimation,
  };
})(window);
