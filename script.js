/**
 * ═══════════════════════════════════════════════════════════
 *  LUMINA — MOOD JOURNAL  |  script.js
 *  Author: Senior Frontend Dev  (Lumina v1.0)
 * ═══════════════════════════════════════════════════════════
 *
 *  Sections:
 *   1.  Constants & Config
 *   2.  State
 *   3.  LocalStorage helpers
 *   4.  Navigation / View switching
 *   5.  Dashboard
 *   6.  Journal (entry creation)
 *   7.  History (entry list, search, filter, delete)
 *   8.  Analytics (canvas charts)
 *   9.  Calendar
 *  10.  Export
 *  11.  Achievements / Badges
 *  12.  Dark-mode toggle
 *  13.  Quotes
 *  14.  Utilities
 *  15.  Init
 * ═══════════════════════════════════════════════════════════
 */

/* ─────────────────────────────────────────
   1.  CONSTANTS & CONFIG
───────────────────────────────────────── */

/** All six moods with emoji, colour, and score (for trend line) */
const MOODS = {
  happy:   { emoji: '😄', label: 'Happy',   color: '#f9d26e', score: 5 },
  excited: { emoji: '🤩', label: 'Excited', color: '#ff9b57', score: 5 },
  calm:    { emoji: '😌', label: 'Calm',    color: '#7dd3b0', score: 4 },
  neutral: { emoji: '😐', label: 'Neutral', color: '#c4c4c4', score: 3 },
  sad:     { emoji: '😔', label: 'Sad',     color: '#90b8f8', score: 2 },
  stressed:{ emoji: '😫', label: 'Stressed',color: '#e87979', score: 1 },
};

/** Calendar background colours per mood */
const MOOD_CAL_BG = {
  happy:   'rgba(249,210,110,0.3)',
  excited: 'rgba(255,155,87,0.3)',
  calm:    'rgba(125,211,176,0.3)',
  neutral: 'rgba(196,196,196,0.3)',
  sad:     'rgba(144,184,248,0.3)',
  stressed:'rgba(232,121,121,0.3)',
};

/** Day-of-week labels */
const DAY_LABELS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

/** Inspirational quotes pool */
const QUOTES = [
  "Every day is a fresh start.",
  "Your feelings are valid.",
  "Small steps lead to big change.",
  "Be gentle with yourself today.",
  "Peace begins with a single breath.",
  "You are stronger than you think.",
  "Progress, not perfection.",
  "Acknowledge, accept, move forward.",
  "Gratitude shifts everything.",
  "Today's mood is not forever.",
  "Rest is also progress.",
  "Check in with yourself often.",
];

/** Achievement badge definitions */
const BADGES = [
  { id: 'first_entry',  icon: '🌱', name: 'First Entry',   desc: 'Write your very first entry',       check: (e) => e.length >= 1 },
  { id: 'week_streak',  icon: '🔥', name: '7-Day Streak',  desc: '7 consecutive days journalling',    check: (e, streak) => streak >= 7 },
  { id: 'ten_entries',  icon: '📖', name: '10 Entries',    desc: 'Log 10 mood entries',                check: (e) => e.length >= 10 },
  { id: 'mood_variety', icon: '🌈', name: 'Mood Spectrum', desc: 'Use all 6 moods',                   check: (e) => new Set(e.map(x=>x.mood)).size >= 6 },
  { id: 'long_note',    icon: '✍️', name: 'Deep Thoughts', desc: 'Write a note over 200 characters', check: (e) => e.some(x=>x.note && x.note.length > 200) },
  { id: 'month_club',   icon: '🗓️', name: 'Month Club',   desc: 'Journal for 30 days total',         check: (e) => e.length >= 30 },
];

/* ─────────────────────────────────────────
   2.  STATE
───────────────────────────────────────── */
let state = {
  entries: [],       // Array of entry objects
  selectedMood: '',  // Currently selected mood key in journal form
  currentView: 'dashboard',
  calendarDate: new Date(), // Month shown in calendar
  pendingDeleteId: null,    // ID of entry awaiting confirm-delete
  darkMode: false,
};

/* ─────────────────────────────────────────
   3.  LOCALSTORAGE HELPERS
───────────────────────────────────────── */

/** Load entries array from localStorage */
function loadEntries() {
  try {
    const raw = localStorage.getItem('lumina_entries');
    state.entries = raw ? JSON.parse(raw) : [];
  } catch {
    state.entries = [];
  }
}

/** Persist entries array to localStorage */
function saveEntries() {
  localStorage.setItem('lumina_entries', JSON.stringify(state.entries));
}

/** Load dark-mode preference */
function loadTheme() {
  state.darkMode = localStorage.getItem('lumina_dark') === 'true';
  applyTheme();
}

/** Persist dark-mode preference */
function saveTheme() {
  localStorage.setItem('lumina_dark', state.darkMode);
}

/* ─────────────────────────────────────────
   4.  NAVIGATION / VIEW SWITCHING
───────────────────────────────────────── */

/** View titles shown in the topbar */
const VIEW_TITLES = {
  dashboard: 'Dashboard',
  journal:   'Journal',
  history:   'History',
  analytics: 'Analytics',
  calendar:  'Calendar',
};

/**
 * Switch to a named view, update nav buttons, re-render the view.
 * @param {string} viewName
 */
function switchView(viewName) {
  state.currentView = viewName;

  // Update section visibility
  document.querySelectorAll('.view').forEach(el => {
    el.classList.toggle('active', el.id === `view-${viewName}`);
  });

  // Sidebar nav buttons
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  // Mobile nav buttons
  document.querySelectorAll('.mob-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  // Topbar title
  document.getElementById('topbarTitle').textContent = VIEW_TITLES[viewName] || '';

  // Render the requested view
  if (viewName === 'dashboard')  renderDashboard();
  if (viewName === 'history')    renderHistory();
  if (viewName === 'analytics')  renderAnalytics();
  if (viewName === 'calendar')   renderCalendar();
}

// Wire up sidebar nav buttons
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

// Wire up mobile nav buttons
document.querySelectorAll('.mob-btn').forEach(btn => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

/* ─────────────────────────────────────────
   5.  DASHBOARD
───────────────────────────────────────── */

/** Render all dashboard sections */
function renderDashboard() {
  renderStatCards();
  renderWeeklyStrip();
  renderRecentList();
  renderBadges();
}

/** Update the four stat cards */
function renderStatCards() {
  const entries = state.entries;

  // Total entries
  document.getElementById('statTotal').textContent = entries.length;

  // Most frequent mood
  const topMood = getMostFrequentMood(entries);
  if (topMood) {
    document.getElementById('statTopMoodIcon').textContent = MOODS[topMood].emoji;
    document.getElementById('statTopMood').textContent = MOODS[topMood].label;
  } else {
    document.getElementById('statTopMoodIcon').textContent = '—';
    document.getElementById('statTopMood').textContent = 'None';
  }

  // Streak
  const streak = calcStreak(entries);
  document.getElementById('statStreak').textContent = `${streak} day${streak !== 1 ? 's' : ''}`;

  // This week
  const weekCount = getThisWeekEntries(entries).length;
  document.getElementById('statWeek').textContent = `${weekCount} entr${weekCount !== 1 ? 'ies' : 'y'}`;
}

/**
 * Render the 7-day weekly mood strip (Sun → today).
 * Each slot shows the LAST mood logged that day.
 */
function renderWeeklyStrip() {
  const strip = document.getElementById('weeklyStrip');
  strip.innerHTML = '';

  const today = new Date();
  const days   = [];

  // Build last 7 days (oldest → newest)
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d);
  }

  days.forEach(day => {
    const dateStr = toDateStr(day); // 'YYYY-MM-DD'
    // Find entries logged on this day
    const dayEntries = state.entries.filter(e => e.date.startsWith(dateStr));
    // Take the latest one
    const last = dayEntries[dayEntries.length - 1];

    const el = document.createElement('div');
    el.className = 'week-day';

    const isToday = dateStr === toDateStr(today);

    el.innerHTML = `
      <span class="wd-label" style="${isToday ? 'color:var(--accent);font-weight:700;' : ''}">
        ${DAY_LABELS[day.getDay()]}
      </span>
      ${last
        ? `<span class="wd-emoji">${MOODS[last.mood].emoji}</span>`
        : `<span class="wd-empty">·</span>`
      }
    `;
    strip.appendChild(el);
  });
}

/** Render the 5 most recent entries in the dashboard panel */
function renderRecentList() {
  const container = document.getElementById('recentList');
  container.innerHTML = '';

  const recent = [...state.entries].reverse().slice(0, 5);

  if (recent.length === 0) {
    container.innerHTML = `<p style="color:var(--text3);font-size:0.85rem;text-align:center;padding:1rem 0;">No entries yet.</p>`;
    return;
  }

  recent.forEach(entry => {
    const el = document.createElement('div');
    el.className = 'recent-item';
    el.innerHTML = `
      <span class="recent-emoji">${MOODS[entry.mood].emoji}</span>
      <div class="recent-info">
        <div class="recent-mood">${MOODS[entry.mood].label}</div>
        <div class="recent-date">${formatDateTime(entry.date)}</div>
        ${entry.note ? `<div class="recent-note">${escapeHtml(entry.note)}</div>` : ''}
      </div>
    `;
    // Click recent → jump to history
    el.addEventListener('click', () => switchView('history'));
    container.appendChild(el);
  });
}

/** Render achievement badges */
function renderBadges() {
  const grid = document.getElementById('badgeGrid');
  grid.innerHTML = '';

  const streak = calcStreak(state.entries);

  BADGES.forEach(badge => {
    const earned = badge.check(state.entries, streak);
    const el = document.createElement('div');
    el.className = `badge ${earned ? 'earned' : ''}`;
    el.title = badge.desc;
    el.innerHTML = `
      <span class="badge-icon ${earned ? '' : 'badge-locked'}">${badge.icon}</span>
      <span class="badge-name">${badge.name}</span>
    `;
    el.classList.add('pop');
    grid.appendChild(el);
  });
}

/* ─────────────────────────────────────────
   6.  JOURNAL — ENTRY CREATION
───────────────────────────────────────── */

/** Wire up mood card click (select / deselect) */
document.querySelectorAll('.mood-card').forEach(card => {
  card.addEventListener('click', () => {
    // Deselect previous
    document.querySelectorAll('.mood-card').forEach(c => c.classList.remove('selected'));

    // Select this one
    card.classList.add('selected');
    state.selectedMood = card.dataset.mood;

    // Update indicator bar
    const mood = MOODS[state.selectedMood];
    document.getElementById('selectedMoodDisplay').textContent =
      `${mood.emoji}  You're feeling ${mood.label} today`;
  });
});

// Character counter for the note textarea
const noteInput = document.getElementById('noteInput');
const charCount = document.getElementById('charCount');

noteInput.addEventListener('input', () => {
  charCount.textContent = noteInput.value.length;
});

/** Save button — create a new entry and persist */
document.getElementById('saveBtn').addEventListener('click', () => {
  if (!state.selectedMood) {
    showToast('Please select a mood first 😊');
    return;
  }

  const note = noteInput.value.trim();

  // Build new entry object
  const entry = {
    id:   Date.now().toString(),
    mood: state.selectedMood,
    note: note,
    date: new Date().toISOString(),   // Full ISO string for sorting/display
  };

  // Append and persist
  state.entries.push(entry);
  saveEntries();

  // Reset form
  document.querySelectorAll('.mood-card').forEach(c => c.classList.remove('selected'));
  noteInput.value = '';
  charCount.textContent = '0';
  state.selectedMood = '';
  document.getElementById('selectedMoodDisplay').textContent = 'Select a mood above ↑';

  showToast('Entry saved ✦');
});

/* ─────────────────────────────────────────
   7.  HISTORY
───────────────────────────────────────── */

// Keep track of active filters
let filterState = { search: '', mood: '', date: '' };

// Wire up filter inputs
document.getElementById('searchInput').addEventListener('input', (e) => {
  filterState.search = e.target.value.toLowerCase();
  renderHistory();
});

document.getElementById('filterMood').addEventListener('change', (e) => {
  filterState.mood = e.target.value;
  renderHistory();
});

document.getElementById('filterDate').addEventListener('change', (e) => {
  filterState.date = e.target.value; // 'YYYY-MM-DD' or ''
  renderHistory();
});

document.getElementById('clearFilters').addEventListener('click', () => {
  filterState = { search: '', mood: '', date: '' };
  document.getElementById('searchInput').value = '';
  document.getElementById('filterMood').value = '';
  document.getElementById('filterDate').value = '';
  renderHistory();
});

/**
 * Render the history entry list, applying active filters.
 * Entries are shown newest-first.
 */
function renderHistory() {
  const list  = document.getElementById('entryList');
  const empty = document.getElementById('historyEmpty');
  list.innerHTML = '';

  // Filter entries
  let filtered = [...state.entries].reverse().filter(entry => {
    const noteText = (entry.note || '').toLowerCase();
    const moodLabel = MOODS[entry.mood].label.toLowerCase();

    // Text search matches note or mood label
    if (filterState.search && !noteText.includes(filterState.search) && !moodLabel.includes(filterState.search)) return false;

    // Mood filter
    if (filterState.mood && entry.mood !== filterState.mood) return false;

    // Date filter
    if (filterState.date && !entry.date.startsWith(filterState.date)) return false;

    return true;
  });

  if (filtered.length === 0) {
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';

  filtered.forEach((entry, idx) => {
    const card = document.createElement('div');
    card.className = 'entry-card';
    card.style.animationDelay = `${idx * 0.04}s`;

    const mood = MOODS[entry.mood];

    card.innerHTML = `
      <div class="entry-mood-blob" data-mood="${entry.mood}">${mood.emoji}</div>
      <div class="entry-body">
        <div class="entry-head">
          <span class="entry-mood-label">${mood.label}</span>
          <span class="entry-datetime">${formatDateTime(entry.date)}</span>
        </div>
        <p class="entry-note ${entry.note ? '' : 'empty'}">
          ${entry.note ? escapeHtml(entry.note) : 'No notes for this entry.'}
        </p>
      </div>
      <button class="delete-btn" data-id="${entry.id}" title="Delete entry">✕</button>
    `;

    // Delete button
    card.querySelector('.delete-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      openDeleteModal(entry.id);
    });

    list.appendChild(card);
  });
}

/* ─ Delete modal ─ */
const modalOverlay = document.getElementById('modalOverlay');
const modalConfirm = document.getElementById('modalConfirm');
const modalCancel  = document.getElementById('modalCancel');

function openDeleteModal(entryId) {
  state.pendingDeleteId = entryId;
  modalOverlay.style.display = 'flex';
}

function closeDeleteModal() {
  state.pendingDeleteId = null;
  modalOverlay.style.display = 'none';
}

modalCancel.addEventListener('click', closeDeleteModal);

modalConfirm.addEventListener('click', () => {
  if (state.pendingDeleteId) {
    // Remove the entry with matching id
    state.entries = state.entries.filter(e => e.id !== state.pendingDeleteId);
    saveEntries();
    closeDeleteModal();
    renderHistory();
    showToast('Entry deleted');
  }
});

// Close modal if overlay clicked
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeDeleteModal();
});

/* ─────────────────────────────────────────
   8.  ANALYTICS (canvas charts)
───────────────────────────────────────── */

/**
 * Main analytics render entry point.
 * Draws three charts and the per-mood stat cards.
 */
function renderAnalytics() {
  renderDonut();
  renderBarChart();
  renderLineChart();
  renderMoodStatCards();
}

/* ─ Donut chart: mood distribution ─ */
function renderDonut() {
  const canvas = document.getElementById('donutCanvas');
  const ctx    = canvas.getContext('2d');
  const legend = document.getElementById('donutLegend');
  legend.innerHTML = '';

  // Count per mood
  const counts = {};
  Object.keys(MOODS).forEach(m => counts[m] = 0);
  state.entries.forEach(e => counts[e.mood]++);

  const total = state.entries.length;
  const cx = 110, cy = 110, r = 80, hole = 50;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (total === 0) {
    // Draw empty grey ring
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.arc(cx, cy, hole, 0, Math.PI * 2, true);
    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--border').trim() || '#e0d6c8';
    ctx.fill();

    ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text3').trim() || '#aaa';
    ctx.font = '13px DM Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No data', cx, cy + 5);
    return;
  }

  let startAngle = -Math.PI / 2;

  Object.entries(MOODS).forEach(([key, mood]) => {
    const count = counts[key];
    if (count === 0) return;

    const slice = (count / total) * Math.PI * 2;

    // Draw segment
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, startAngle + slice);
    ctx.arc(cx, cy, hole, startAngle + slice, startAngle, true);
    ctx.closePath();
    ctx.fillStyle = mood.color;
    ctx.fill();

    // Legend item
    const item = document.createElement('div');
    item.className = 'legend-item';
    const pct = Math.round((count / total) * 100);
    item.innerHTML = `
      <div class="legend-dot" style="background:${mood.color}"></div>
      <span>${mood.emoji} ${mood.label} — ${pct}%</span>
    `;
    legend.appendChild(item);

    startAngle += slice;
  });

  // Centre label
  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text').trim() || '#2c2417';
  ctx.font = `bold 22px Playfair Display, serif`;
  ctx.textAlign = 'center';
  ctx.fillText(total, cx, cy + 4);
  ctx.font = '11px DM Sans, sans-serif';
  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text3').trim() || '#b0a090';
  ctx.fillText('entries', cx, cy + 20);
}

/* ─ Bar chart: last 7 days entry counts ─ */
function renderBarChart() {
  const canvas = document.getElementById('barCanvas');
  const ctx    = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const today  = new Date();
  const days   = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d);
  }

  // Count entries per day
  const counts = days.map(d => {
    const ds = toDateStr(d);
    return state.entries.filter(e => e.date.startsWith(ds)).length;
  });

  const max = Math.max(...counts, 1);
  const W = canvas.width, H = canvas.height;
  const padL = 30, padB = 28, padT = 12, padR = 10;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const barW = chartW / 7 * 0.5;
  const step  = chartW / 7;

  const accent = '#c97d4e';
  const gridColor = 'rgba(180,160,130,0.18)';
  const textColor = getComputedStyle(document.body).getPropertyValue('--text2').trim() || '#7a6e5f';

  // Grid lines (4 lines)
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;
  for (let g = 0; g <= 4; g++) {
    const y = padT + chartH - (g / 4) * chartH;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();

    if (g > 0) {
      ctx.fillStyle = textColor;
      ctx.font = '9px DM Sans, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(Math.round((g / 4) * max), padL - 4, y + 3);
    }
  }

  // Bars
  counts.forEach((count, i) => {
    const x   = padL + i * step + step / 2 - barW / 2;
    const barH = count === 0 ? 0 : Math.max(4, (count / max) * chartH);
    const y   = padT + chartH - barH;

    // Gradient fill
    const grad = ctx.createLinearGradient(0, y, 0, padT + chartH);
    grad.addColorStop(0, accent);
    grad.addColorStop(1, 'rgba(201,125,78,0.3)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW, barH, 4);
    ctx.fill();

    // Day label
    ctx.fillStyle = textColor;
    ctx.font = '9px DM Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(DAY_LABELS[days[i].getDay()], padL + i * step + step / 2, H - 6);

    // Count above bar
    if (count > 0) {
      ctx.fillStyle = accent;
      ctx.font = 'bold 10px DM Sans, sans-serif';
      ctx.fillText(count, padL + i * step + step / 2, y - 4);
    }
  });
}

/* ─ Line chart: mood score trend over last 30 days ─ */
function renderLineChart() {
  const canvas = document.getElementById('lineCanvas');
  canvas.width = canvas.offsetWidth || 800;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const W = canvas.width, H = canvas.height;
  const padL = 36, padR = 16, padT = 16, padB = 28;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;

  const today = new Date();
  const days  = [];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d);
  }

  // Average mood score per day (null if no entries)
  const scores = days.map(d => {
    const ds = toDateStr(d);
    const dayEntries = state.entries.filter(e => e.date.startsWith(ds));
    if (dayEntries.length === 0) return null;
    const avg = dayEntries.reduce((sum, e) => sum + MOODS[e.mood].score, 0) / dayEntries.length;
    return avg;
  });

  const accent = '#c97d4e';
  const gridColor = 'rgba(180,160,130,0.15)';
  const textColor = getComputedStyle(document.body).getPropertyValue('--text3').trim() || '#b0a090';

  // Grid & Y labels (score 1–5)
  for (let s = 1; s <= 5; s++) {
    const y = padT + chartH - ((s - 1) / 4) * chartH;
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(W - padR, y);
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '9px DM Sans, sans-serif';
    ctx.textAlign = 'right';
    const moodAtScore = Object.values(MOODS).find(m => m.score === s);
    ctx.fillText(moodAtScore ? moodAtScore.emoji : s, padL - 4, y + 4);
  }

  // Build point list for non-null days
  const points = [];

  scores.forEach((score, i) => {
    if (score === null) return;
    const x = padL + (i / 29) * chartW;
    const y = padT + chartH - ((score - 1) / 4) * chartH;
    points.push({ x, y, score, day: days[i] });
  });

  if (points.length === 0) {
    ctx.fillStyle = textColor;
    ctx.font = '13px DM Sans, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('No data for the last 30 days', W / 2, H / 2);
    return;
  }

  // Filled area under the line
  const grad = ctx.createLinearGradient(0, padT, 0, H - padB);
  grad.addColorStop(0, 'rgba(201,125,78,0.22)');
  grad.addColorStop(1, 'rgba(201,125,78,0)');

  ctx.beginPath();
  ctx.moveTo(points[0].x, padT + chartH);
  points.forEach(p => ctx.lineTo(p.x, p.y));
  ctx.lineTo(points[points.length - 1].x, padT + chartH);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Line
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    // Smooth curve between points
    const prev = points[i - 1];
    const curr = points[i];
    const mx = (prev.x + curr.x) / 2;
    ctx.bezierCurveTo(mx, prev.y, mx, curr.y, curr.x, curr.y);
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Dots
  points.forEach(p => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // X axis labels (every 5 days)
  ctx.fillStyle = textColor;
  ctx.font = '9px DM Sans, sans-serif';
  ctx.textAlign = 'center';
  days.forEach((d, i) => {
    if (i % 5 === 0) {
      const x = padL + (i / 29) * chartW;
      ctx.fillText(`${d.getDate()}/${d.getMonth() + 1}`, x, H - 4);
    }
  });
}

/** Render per-mood total count cards */
function renderMoodStatCards() {
  const grid = document.getElementById('moodStatGrid');
  grid.innerHTML = '';

  Object.entries(MOODS).forEach(([key, mood]) => {
    const count = state.entries.filter(e => e.mood === key).length;
    const card  = document.createElement('div');
    card.className = 'mood-stat-card pop';
    card.innerHTML = `
      <div class="msc-emoji">${mood.emoji}</div>
      <div class="msc-count">${count}</div>
      <div class="msc-label">${mood.label}</div>
    `;
    grid.appendChild(card);
  });
}

/* ─────────────────────────────────────────
   9.  CALENDAR
───────────────────────────────────────── */

// Nav buttons
document.getElementById('calPrev').addEventListener('click', () => {
  state.calendarDate.setMonth(state.calendarDate.getMonth() - 1);
  renderCalendar();
});

document.getElementById('calNext').addEventListener('click', () => {
  state.calendarDate.setMonth(state.calendarDate.getMonth() + 1);
  renderCalendar();
});

/**
 * Render the full calendar grid for the current calendarDate month.
 * Cells with entries show the dominant mood emoji and are highlighted.
 */
function renderCalendar() {
  const title = document.getElementById('calMonthTitle');
  const grid  = document.getElementById('calGrid');
  grid.innerHTML = '';

  const d     = state.calendarDate;
  const year  = d.getFullYear();
  const month = d.getMonth();

  title.textContent = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Day-of-week headers
  DAY_LABELS.forEach(label => {
    const lh = document.createElement('div');
    lh.className = 'cal-day-label';
    lh.textContent = label;
    grid.appendChild(lh);
  });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Blank cells before the 1st
  for (let i = 0; i < firstDay; i++) {
    const blank = document.createElement('div');
    blank.className = 'cal-day empty';
    grid.appendChild(blank);
  }

  const todayStr = toDateStr(new Date());

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;

    // All entries on this day
    const dayEntries = state.entries.filter(e => e.date.startsWith(dateStr));
    // Dominant (most frequent) mood
    const dominantMood = getDominantMood(dayEntries);

    const cell = document.createElement('div');
    cell.className = `cal-day${dayEntries.length > 0 ? ' has-entry' : ''}${dateStr === todayStr ? ' today' : ''}`;

    if (dominantMood) {
      cell.style.setProperty('--mood-bg', MOOD_CAL_BG[dominantMood]);
    }

    cell.innerHTML = `
      <span class="cd-num">${day}</span>
      ${dominantMood ? `<span class="cd-emoji">${MOODS[dominantMood].emoji}</span>` : ''}
    `;

    if (dayEntries.length > 0) {
      cell.title = `${dayEntries.length} entr${dayEntries.length > 1 ? 'ies' : 'y'} — ${MOODS[dominantMood].label}`;
      cell.addEventListener('click', () => {
        filterState = { search: '', mood: '', date: dateStr };
        document.getElementById('searchInput').value = '';
        document.getElementById('filterMood').value = '';
        document.getElementById('filterDate').value = dateStr;
        switchView('history');
      });
    }

    grid.appendChild(cell);
  }
}

/* ─────────────────────────────────────────
   10. EXPORT
───────────────────────────────────────── */

/**
 * Export all journal entries as a formatted .txt file.
 * Triggers a browser download.
 */
document.getElementById('exportBtn').addEventListener('click', () => {
  if (state.entries.length === 0) {
    showToast('No entries to export yet');
    return;
  }

  const lines = [
    '✦ LUMINA — MOOD JOURNAL EXPORT',
    `Exported: ${new Date().toLocaleString()}`,
    `Total Entries: ${state.entries.length}`,
    '─'.repeat(50),
    '',
  ];

  [...state.entries].reverse().forEach(entry => {
    const mood = MOODS[entry.mood];
    lines.push(`Date:  ${formatDateTime(entry.date)}`);
    lines.push(`Mood:  ${mood.emoji} ${mood.label}`);
    if (entry.note) {
      lines.push(`Note:  ${entry.note}`);
    }
    lines.push('─'.repeat(30));
    lines.push('');
  });

  const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `lumina-journal-${toDateStr(new Date())}.txt`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Journal exported ✦');
});

/* ─────────────────────────────────────────
   11. ACHIEVEMENTS / BADGES
   (Badge check is called inside renderBadges)
───────────────────────────────────────── */

/* ─────────────────────────────────────────
   12. DARK MODE TOGGLE
───────────────────────────────────────── */

document.getElementById('themeToggle').addEventListener('click', () => {
  state.darkMode = !state.darkMode;
  applyTheme();
  saveTheme();
  // Redraw canvas charts with new colours if on analytics
  if (state.currentView === 'analytics') renderAnalytics();
});

/** Apply dark/light theme to the document */
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.darkMode ? 'dark' : 'light');

  const icon  = document.querySelector('.theme-icon');
  const label = document.querySelector('.theme-label');
  if (icon)  icon.textContent  = state.darkMode ? '☀' : '☽';
  if (label) label.textContent = state.darkMode ? 'Light Mode' : 'Dark Mode';
}

/* ─────────────────────────────────────────
   13. QUOTES
───────────────────────────────────────── */

/** Pick a quote that rotates each day */
function setDailyQuote() {
  const dayOfYear = Math.floor(
    (new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000
  );
  const quote = QUOTES[dayOfYear % QUOTES.length];
  document.getElementById('quoteText').textContent = `"${quote}"`;
}

/* ─────────────────────────────────────────
   14. UTILITIES
───────────────────────────────────────── */

/**
 * Convert a Date to 'YYYY-MM-DD' string.
 * @param {Date} d
 * @returns {string}
 */
function toDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

/**
 * Format an ISO date string into a human-friendly form.
 * @param {string} iso
 * @returns {string}  e.g. "Jun 7, 2025 · 3:42 PM"
 */
function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).replace(',', ' ·');
}

/**
 * Display a brief notification toast message.
 * @param {string} msg
 */
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

/**
 * Escape special HTML characters to prevent XSS.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Return the key of the most frequently occurring mood.
 * @param {Array} entries
 * @returns {string|null}
 */
function getMostFrequentMood(entries) {
  if (entries.length === 0) return null;
  const counts = {};
  entries.forEach(e => counts[e.mood] = (counts[e.mood] || 0) + 1);
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * Return the dominant (most frequent) mood key from a list of entries.
 * Used for calendar cells.
 * @param {Array} entries
 * @returns {string|null}
 */
function getDominantMood(entries) {
  return getMostFrequentMood(entries);
}

/**
 * Return entries logged this calendar week (Mon–Sun).
 * @param {Array} entries
 * @returns {Array}
 */
function getThisWeekEntries(entries) {
  const now  = new Date();
  const day  = now.getDay(); // 0=Sun
  // Week starts on Monday
  const diff = (day === 0 ? -6 : 1 - day);
  const mon  = new Date(now);
  mon.setDate(now.getDate() + diff);
  mon.setHours(0, 0, 0, 0);

  return entries.filter(e => new Date(e.date) >= mon);
}

/**
 * Calculate the current consecutive-day journalling streak.
 * A streak means at least one entry on each of the last N consecutive days.
 * @param {Array} entries
 * @returns {number}
 */
function calcStreak(entries) {
  if (entries.length === 0) return 0;

  // Unique logged dates as 'YYYY-MM-DD'
  const loggedDates = new Set(entries.map(e => e.date.slice(0, 10)));

  let streak  = 0;
  const today = new Date();

  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (loggedDates.has(toDateStr(d))) {
      streak++;
    } else {
      break; // streak broken
    }
  }
  return streak;
}

/* ─────────────────────────────────────────
   15. INIT
───────────────────────────────────────── */

/** Bootstrap the application */
function init() {
  // Load persisted data
  loadEntries();
  loadTheme();

  // Topbar date
  document.getElementById('topbarDate').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });

  // Daily quote
  setDailyQuote();

  // Render initial dashboard view
  renderDashboard();

  console.log('%c✦ Lumina Mood Journal loaded', 'color:#c97d4e;font-weight:bold;font-size:14px;');
}

// Run when DOM is ready
document.addEventListener('DOMContentLoaded', init);
