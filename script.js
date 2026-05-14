/* =============================================
   FIAH'S POMODORO — SCRIPT
   Vanilla JS · No dependencies
   ============================================= */

'use strict';

// ─── Motivational Quotes ───────────────────────────────────────
const QUOTES = [
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss" },
  { text: "Done is better than perfect.", author: "Sheryl Sandberg" },
  { text: "Deep work is the ability to focus without distraction.", author: "Cal Newport" },
  { text: "Small steps in the right direction can turn out to be the biggest step of your life.", author: "Anonymous" },
  { text: "Your future is created by what you do today, not tomorrow.", author: "Anonymous" },
  { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
  { text: "Energy flows where attention goes.", author: "James Redfield" },
  { text: "Almost everything will work again if you unplug it for a few minutes.", author: "Anne Lamott" },
  { text: "Clarity comes from action, not thought.", author: "Marie Forleo" },
  { text: "One task at a time is the superpower of this era.", author: "Anonymous" },
  { text: "The best time to plant a tree was twenty years ago. The second best time is now.", author: "Chinese Proverb" },
  { text: "Concentrate all your thoughts upon the work at hand.", author: "Alexander Graham Bell" },
  { text: "Rest is not idleness, and to lie sometimes on the grass is by no means a waste of time.", author: "John Lubbock" },
];

// ─── State ────────────────────────────────────────────────────
const state = {
  mode: 'focus',            // 'focus' | 'short-break' | 'long-break'
  isRunning: false,
  timeLeft: 0,              // seconds
  totalSeconds: 0,          // full duration for current session
  intervalId: null,

  // Settings
  durations: {
    focus: 25,
    'short-break': 5,
    'long-break': 15,
  },
  sessionsBeforeLong: 4,

  // Stats
  sessionsToday: 0,
  focusMinutesTotal: 0,
  currentDate: new Date().toDateString(),

  // Session tracking
  focusSessionCount: 0,     // completed focus sessions this cycle
  quoteIndex: 0,
};

// ─── DOM References ────────────────────────────────────────────
const els = {
  timerDisplay: document.getElementById('timer-display'),
  timerModeLabel: document.getElementById('timer-mode-label'),
  ringProgress: document.getElementById('ring-progress'),
  startPauseBtn: document.getElementById('start-pause-btn'),
  resetBtn: document.getElementById('reset-btn'),
  skipBtn: document.getElementById('skip-btn'),
  iconPlay: document.querySelector('.icon-play'),
  iconPause: document.querySelector('.icon-pause'),
  modeTabs: document.querySelectorAll('.mode-tab'),
  sessionDots: document.getElementById('session-dots'),
  statSessions: document.getElementById('stat-sessions'),
  statTime: document.getElementById('stat-time'),
  quoteText: document.getElementById('quote-text'),
  quoteAuthor: document.getElementById('quote-author'),
  quoteCard: document.getElementById('quote-card'),
  realtimeClock: document.getElementById('realtime-clock'),
  themeToggle: document.getElementById('theme-toggle'),
  themeIcon: document.querySelector('.theme-icon'),
  settingsBtn: document.getElementById('settings-btn'),
  settingsModal: document.getElementById('settings-modal'),
  closeSettings: document.getElementById('close-settings'),
  saveSettings: document.getElementById('save-settings'),
  focusDurationInput: document.getElementById('focus-duration'),
  shortBreakInput: document.getElementById('short-break-duration'),
  longBreakInput: document.getElementById('long-break-duration'),
  sessionsBeforeLongInput: document.getElementById('sessions-before-long'),
  timerCard: document.querySelector('.timer-card'),
  toast: document.getElementById('toast'),
  toastMsg: document.getElementById('toast-msg'),
  body: document.body,
  gradStop1: document.querySelector('.grad-stop-1'),
  gradStop2: document.querySelector('.grad-stop-2'),
};

// Ring circumference: 2π × 110 ≈ 691.15
const RING_CIRCUMFERENCE = 2 * Math.PI * 110;

// ─── Particle Canvas ──────────────────────────────────────────
const canvas = document.getElementById('particles-canvas');
const ctx = canvas.getContext('2d');
const particles = [];
const PARTICLE_COUNT = 40;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function createParticle() {
  return {
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.5 + 0.3,
    vx: (Math.random() - 0.5) * 0.25,
    vy: (Math.random() - 0.5) * 0.25,
    alpha: Math.random() * 0.4 + 0.05,
    alphaDir: Math.random() > 0.5 ? 1 : -1,
  };
}

function initParticles() {
  particles.length = 0;
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particles.push(createParticle());
  }
}

function getAccentColor() {
  const style = getComputedStyle(document.documentElement);
  const mode = state.mode;
  const map = {
    focus: '#e07a5f',
    'short-break': '#81b29a',
    'long-break': '#7b9cbe',
  };
  // Crude light/dark check
  const theme = document.documentElement.getAttribute('data-theme');
  return map[mode] || '#e07a5f';
}

let animFrame;
function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const color = getAccentColor();
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';

  particles.forEach(p => {
    // Move
    p.x += p.vx;
    p.y += p.vy;

    // Wrap edges
    if (p.x < 0) p.x = canvas.width;
    if (p.x > canvas.width) p.x = 0;
    if (p.y < 0) p.y = canvas.height;
    if (p.y > canvas.height) p.y = 0;

    // Pulse alpha
    p.alpha += p.alphaDir * 0.003;
    if (p.alpha > 0.45 || p.alpha < 0.03) p.alphaDir *= -1;

    // Draw
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = color + Math.round(p.alpha * 255).toString(16).padStart(2, '0');
    ctx.fill();
  });

  animFrame = requestAnimationFrame(animateParticles);
}

// ─── Timer Core ────────────────────────────────────────────────
function getTotalSeconds(mode) {
  return state.durations[mode] * 60;
}

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function updateDisplay() {
  els.timerDisplay.textContent = formatTime(state.timeLeft);
  updateProgressRing();
  document.title = `${formatTime(state.timeLeft)} · Flow`;
}

function updateProgressRing() {
  const progress = 1 - (state.timeLeft / state.totalSeconds);
  const offset = RING_CIRCUMFERENCE * (1 - progress);
  els.ringProgress.style.strokeDashoffset = offset;
}

function setMode(mode, autoStart = false) {
  state.mode = mode;
  state.isRunning = false;
  clearInterval(state.intervalId);
  state.totalSeconds = getTotalSeconds(mode);
  state.timeLeft = state.totalSeconds;

  // Update UI
  els.timerDisplay.textContent = formatTime(state.timeLeft);
  els.timerModeLabel.textContent = {
    focus: 'Focus',
    'short-break': 'Short Break',
    'long-break': 'Long Break',
  }[mode];

  // Tabs
  els.modeTabs.forEach(t => {
    t.classList.toggle('active', t.dataset.mode === mode);
  });

  // Body mode for CSS variable accent switching
  els.body.setAttribute('data-mode', mode);

  // Update SVG gradient stops inline (forces repaint)
  const gradMap = {
    focus: ['#e07a5f', '#f2b880'],
    'short-break': ['#81b29a', '#a8c5b5'],
    'long-break': ['#7b9cbe', '#a8bfd4'],
  };
  if (els.gradStop1 && els.gradStop2) {
    els.gradStop1.style.stopColor = gradMap[mode][0];
    els.gradStop2.style.stopColor = gradMap[mode][1];
  }

  // Reset ring
  els.ringProgress.style.strokeDashoffset = '0';
  els.ringProgress.style.transition = 'none';
  requestAnimationFrame(() => {
    els.ringProgress.style.transition = 'stroke-dashoffset 1s linear';
  });

  // Play/pause icon
  showPlayIcon();
  els.timerCard.classList.remove('ticking');

  if (autoStart) {
    setTimeout(startTimer, 300);
  }
}

function startTimer() {
  if (state.isRunning) return;
  state.isRunning = true;
  showPauseIcon();
  els.timerCard.classList.add('ticking');

  state.intervalId = setInterval(() => {
    state.timeLeft--;
    updateDisplay();

    if (state.timeLeft <= 0) {
      clearInterval(state.intervalId);
      onSessionComplete();
    }
  }, 1000);
}

function pauseTimer() {
  if (!state.isRunning) return;
  state.isRunning = false;
  clearInterval(state.intervalId);
  showPlayIcon();
  els.timerCard.classList.remove('ticking');
}

function resetTimer() {
  pauseTimer();
  state.timeLeft = state.totalSeconds;
  updateDisplay();
  els.ringProgress.style.strokeDashoffset = '0';
}

function skipSession() {
  pauseTimer();
  onSessionComplete(true); // true = skip, don't count
}

function onSessionComplete(skipped = false) {
  els.timerCard.classList.remove('ticking');
  state.isRunning = false;
  showPlayIcon();

  if (!skipped && state.mode === 'focus') {
    // Increment stats
    state.sessionsToday++;
    state.focusMinutesTotal += state.durations.focus;
    state.focusSessionCount++;
    updateStats();
    saveToStorage();
    showToast('🎯 Focus session complete! Take a break.');
    playNotificationSound('focus');
    updateSessionDots();
    rotateQuote();
  } else if (!skipped) {
    showToast('☕ Break over! Time to focus.');
    playNotificationSound('break');
    rotateQuote();
  }

  // Auto-switch mode
  let nextMode;
  if (state.mode === 'focus') {
    nextMode = (state.focusSessionCount % state.sessionsBeforeLong === 0)
      ? 'long-break'
      : 'short-break';
  } else {
    nextMode = 'focus';
  }

  setMode(nextMode, !skipped); // Auto-start next session if not manually skipped
}

// ─── Session Dots ──────────────────────────────────────────────
function updateSessionDots() {
  const container = els.sessionDots;
  container.innerHTML = '';
  const total = state.sessionsBeforeLong;

  for (let i = 0; i < total; i++) {
    const dot = document.createElement('span');
    dot.className = 'dot';
    const cyclePos = state.focusSessionCount % total;
    if (i < cyclePos) dot.classList.add('completed');
    if (i === cyclePos && state.mode === 'focus') dot.classList.add('active');
    container.appendChild(dot);
  }
}

// ─── Statistics ────────────────────────────────────────────────
function updateStats() {
  els.statSessions.textContent = state.sessionsToday;
  const h = Math.floor(state.focusMinutesTotal / 60);
  const m = state.focusMinutesTotal % 60;
  els.statTime.textContent = h > 0 ? `${h}h ${m}m` : `${m} min`;
}

// ─── Quotes ───────────────────────────────────────────────────
function rotateQuote() {
  state.quoteIndex = (state.quoteIndex + 1) % QUOTES.length;
  const q = QUOTES[state.quoteIndex];

  els.quoteCard.style.opacity = '0';
  els.quoteCard.style.transform = 'translateY(6px)';

  setTimeout(() => {
    els.quoteText.textContent = `"${q.text}"`;
    els.quoteAuthor.textContent = `— ${q.author}`;
    els.quoteCard.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    els.quoteCard.style.opacity = '1';
    els.quoteCard.style.transform = 'translateY(0)';
  }, 250);
}

function initQuote() {
  state.quoteIndex = Math.floor(Math.random() * QUOTES.length);
  const q = QUOTES[state.quoteIndex];
  els.quoteText.textContent = `"${q.text}"`;
  els.quoteAuthor.textContent = `— ${q.author}`;
}

// ─── Sound Notification ────────────────────────────────────────
function playNotificationSound(type) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ac = new AudioCtx();

    const playTone = (freq, startTime, duration, volume = 0.18) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(ac.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(volume, startTime + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    const now = ac.currentTime;

    if (type === 'focus') {
      // Three soft ascending tones — gentle completion chime
      playTone(523.25, now,        0.5);
      playTone(659.25, now + 0.3,  0.5);
      playTone(783.99, now + 0.6,  0.8);
    } else {
      // Two tones — break reminder
      playTone(783.99, now,        0.5);
      playTone(659.25, now + 0.35, 0.7);
    }
  } catch (e) {
    console.warn('Audio not available:', e);
  }
}

// ─── Toast ────────────────────────────────────────────────────
let toastTimer;
function showToast(msg) {
  clearTimeout(toastTimer);
  els.toastMsg.textContent = msg;
  els.toast.classList.add('show');
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 3200);
}

// ─── Play / Pause Icons ────────────────────────────────────────
function showPlayIcon() {
  els.iconPlay.classList.remove('hidden');
  els.iconPause.classList.add('hidden');
}

function showPauseIcon() {
  els.iconPlay.classList.add('hidden');
  els.iconPause.classList.remove('hidden');
}

// ─── Real-time Clock ───────────────────────────────────────────
function updateClock() {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0');
  const m = String(now.getMinutes()).padStart(2, '0');
  els.realtimeClock.textContent = `${h}:${m}`;

  // Daily stats reset check
  const today = now.toDateString();
  if (today !== state.currentDate) {
    state.currentDate = today;
    state.sessionsToday = 0;
    state.focusMinutesTotal = 0;
    updateStats();
    saveToStorage();
  }
}

// ─── localStorage ──────────────────────────────────────────────
function saveToStorage() {
  try {
    const data = {
      sessionsToday: state.sessionsToday,
      focusMinutesTotal: state.focusMinutesTotal,
      currentDate: state.currentDate,
      focusSessionCount: state.focusSessionCount,
      durations: state.durations,
      sessionsBeforeLong: state.sessionsBeforeLong,
      theme: document.documentElement.getAttribute('data-theme'),
    };
    localStorage.setItem('flow-pomodoro', JSON.stringify(data));
  } catch (e) {
    console.warn('localStorage unavailable');
  }
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem('flow-pomodoro');
    if (!raw) return;
    const data = JSON.parse(raw);

    // Only restore today's stats
    const today = new Date().toDateString();
    if (data.currentDate === today) {
      state.sessionsToday = data.sessionsToday || 0;
      state.focusMinutesTotal = data.focusMinutesTotal || 0;
      state.focusSessionCount = data.focusSessionCount || 0;
    }

    if (data.durations) state.durations = { ...state.durations, ...data.durations };
    if (data.sessionsBeforeLong) state.sessionsBeforeLong = data.sessionsBeforeLong;

    // Restore theme
    if (data.theme) {
      document.documentElement.setAttribute('data-theme', data.theme);
      updateThemeIcon(data.theme);
    }
  } catch (e) {
    console.warn('Failed to load storage:', e);
  }
}

// ─── Theme Toggle ──────────────────────────────────────────────
function updateThemeIcon(theme) {
  els.themeIcon.textContent = theme === 'light' ? '○' : '☽';
}

els.themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  updateThemeIcon(next);
  saveToStorage();
});

// ─── Settings Modal ────────────────────────────────────────────
els.settingsBtn.addEventListener('click', () => {
  // Populate current values
  els.focusDurationInput.value = state.durations.focus;
  els.shortBreakInput.value = state.durations['short-break'];
  els.longBreakInput.value = state.durations['long-break'];
  els.sessionsBeforeLongInput.value = state.sessionsBeforeLong;
  els.settingsModal.classList.add('open');
});

function closeSettings() {
  els.settingsModal.classList.remove('open');
}

els.closeSettings.addEventListener('click', closeSettings);
els.settingsModal.addEventListener('click', e => {
  if (e.target === els.settingsModal) closeSettings();
});

els.saveSettings.addEventListener('click', () => {
  const focusVal = parseInt(els.focusDurationInput.value, 10);
  const shortVal = parseInt(els.shortBreakInput.value, 10);
  const longVal = parseInt(els.longBreakInput.value, 10);
  const sessVal = parseInt(els.sessionsBeforeLongInput.value, 10);

  if (focusVal && shortVal && longVal && sessVal) {
    state.durations.focus = focusVal;
    state.durations['short-break'] = shortVal;
    state.durations['long-break'] = longVal;
    state.sessionsBeforeLong = sessVal;

    // Re-init current session with new duration
    pauseTimer();
    state.totalSeconds = getTotalSeconds(state.mode);
    state.timeLeft = state.totalSeconds;
    updateDisplay();
    updateSessionDots();
    saveToStorage();
    closeSettings();
    showToast('✓ Settings saved');
  }
});

// ─── Mode Tab Clicks ───────────────────────────────────────────
els.modeTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const mode = tab.dataset.mode;
    if (mode === state.mode) return;
    pauseTimer();
    setMode(mode);
  });
});

// ─── Control Buttons ───────────────────────────────────────────
els.startPauseBtn.addEventListener('click', () => {
  if (state.isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
});

els.resetBtn.addEventListener('click', () => {
  resetTimer();
  showToast('↺ Timer reset');
});

els.skipBtn.addEventListener('click', () => {
  skipSession();
});

// ─── Keyboard Shortcuts ────────────────────────────────────────
document.addEventListener('keydown', e => {
  // Ignore if typing in an input
  if (e.target.tagName === 'INPUT') return;

  switch (e.key) {
    case ' ':
    case 'Space':
      e.preventDefault();
      if (state.isRunning) {
        pauseTimer();
      } else {
        startTimer();
      }
      break;
    case 'r':
    case 'R':
      resetTimer();
      showToast('↺ Timer reset');
      break;
  }
});

// ─── Init ─────────────────────────────────────────────────────
function init() {
  loadFromStorage();
  setMode('focus');
  updateStats();
  initQuote();
  updateSessionDots();
  updateClock();

  // Clock updates every second
  setInterval(updateClock, 1000);

  // Particles
  resizeCanvas();
  initParticles();
  animateParticles();
  window.addEventListener('resize', () => {
    resizeCanvas();
    initParticles();
  });
}

init();
