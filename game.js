// =========================================================
// LOCALSTORAGE İLERLEME KAYDI (PERSISTENCE)
// =========================================================
const SAVE_KEY = 'shiftgrid_deepsea_save_v1';

function loadSavedProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (typeof data.unlockedLevelIndex === 'number') {
      unlockedLevelIndex = Math.max(0, Math.min(data.unlockedLevelIndex, levels.length));
    }
    if (typeof data.totalPearls === 'number') {
      totalPearls = Math.max(0, data.totalPearls);
    }
    if (typeof data.soundEnabled === 'boolean') {
      soundEnabled = data.soundEnabled;
      const btn = document.getElementById('sound-toggle-btn');
      if (btn) btn.innerText = soundEnabled ? '🔊' : '🔇';
    }
  } catch (e) {
    // Tarayıcı gizli modda veya depolama kısıtlıysa varsayılan değerlerle devam et
  }
}

function saveProgress() {
  try {
    const payload = {
      unlockedLevelIndex: unlockedLevelIndex,
      totalPearls: totalPearls,
      soundEnabled: soundEnabled
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch (e) {
    // Depolama hatası durumunda sessizce geç
  }
}

function resetAllProgress() {
  if (!confirm('Reset all unlocked levels and pearls back to Level 1?')) return;
  unlockedLevelIndex = 0;
  totalPearls = 0;
  saveProgress();
  playSFX('undo');
  renderHorizontalSagaMap();
}

// =========================================================
// WEB AUDIO API SENTETİK DENİZALTI SES MOTORU
// =========================================================
let audioCtx = null;
let soundEnabled = true;

function initAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) audioCtx = new AudioContext();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  const btn = document.getElementById('sound-toggle-btn');
  if (btn) btn.innerText = soundEnabled ? '🔊' : '🔇';
  saveProgress();
  if (soundEnabled) playSFX('tap');
}

function playSFX(type) {
  if (!soundEnabled) return;
  initAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;

  if (type === 'shift') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);

    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }
  else if (type === 'tap') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.07);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }
  else if (type === 'undo') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.13);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }
  else if (type === 'win') {
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      const startTime = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.18, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.42);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.45);
    });
  }
  else if (type === 'chomp') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.35);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }
  else if (type === 'pearl') {
    const notes = [880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      const startTime = now + idx * 0.08;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.16, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.26);
    });
  }
}

// =========================================================
// BÖLÜM VERİLERİ VE OYUN MANTIĞI
// =========================================================
const levels = [
  {
    name: "Sunlit Shallows",
    hint: "Drag any jellyfish horizontally or vertically to shift the grid.",
    maxMoves: 3,
    start: [
      [1, 0, 0, 0],
      [2, 2, 2, 2],
      [3, 3, 3, 3],
      [1, 1, 1, 1]
    ],
    target: [
      [0, 1, 0, 0],
      [2, 1, 2, 2],
      [3, 2, 3, 3],
      [1, 3, 1, 1]
    ]
  },
  {
    name: "Coral Canyon",
    hint: "Grid edges wrap around — shifting off one side brings them back on the other!",
    maxMoves: 3,
    start: [
      [0, 1, 1, 0],
      [2, 3, 3, 2],
      [2, 3, 3, 2],
      [0, 1, 1, 0]
    ],
    target: [
      [1, 1, 1, 0],
      [2, 3, 0, 2],
      [2, 3, 3, 2],
      [0, 1, 3, 0]
    ]
  },
  {
    name: "Pearl Lagoon",
    hint: "Focus on the center cluster first before aligning the outer tide.",
    maxMoves: 3,
    start: [
      [0, 0, 1, 1],
      [0, 2, 3, 1],
      [2, 2, 3, 3],
      [2, 0, 1, 3]
    ],
    target: [
      [0, 0, 2, 1],
      [1, 0, 3, 3],
      [2, 2, 1, 3],
      [0, 1, 3, 2]
    ]
  },
  {
    name: "Kelp Forest",
    hint: "Two horizontal shifts and one vertical shift will reunite this pod.",
    maxMoves: 3,
    start: [
      [1, 2, 1, 2],
      [3, 0, 3, 0],
      [1, 2, 1, 2],
      [3, 0, 3, 0]
    ],
    target: [
      [2, 0, 2, 1],
      [0, 1, 0, 3],
      [1, 3, 1, 2],
      [3, 2, 3, 0]
    ]
  },
  {
    name: "Biolume Trench",
    hint: "Deep currents cross here — align the outer rings carefully.",
    maxMoves: 4,
    start: [
      [3, 0, 1, 2],
      [2, 3, 0, 1],
      [1, 2, 3, 0],
      [0, 1, 2, 3]
    ],
    target: [
      [3, 1, 2, 3],
      [0, 3, 0, 1],
      [2, 2, 3, 0],
      [1, 0, 1, 2]
    ]
  },
  {
    name: "Sunken Arch",
    hint: "Watch how shifting columns breaks and rebuilds symmetry.",
    maxMoves: 4,
    start: [
      [0, 3, 3, 0],
      [1, 2, 2, 1],
      [1, 2, 2, 1],
      [0, 3, 3, 0]
    ],
    target: [
      [0, 3, 2, 0],
      [1, 2, 3, 1],
      [1, 2, 3, 1],
      [0, 2, 3, 0]
    ]
  },
  {
    name: "Crystal Cavern",
    hint: "Use wrap-around shifts to guide the corner jellyfish home.",
    maxMoves: 4,
    start: [
      [0, 1, 1, 2],
      [1, 1, 1, 1],
      [1, 1, 1, 1],
      [3, 1, 1, 0]
    ],
    target: [
      [1, 1, 2, 1],
      [1, 1, 1, 0],
      [0, 1, 1, 1],
      [1, 3, 1, 1]
    ]
  },
  {
    name: "Manta Ridge",
    hint: "Every shift counts — plan two steps ahead before swiping.",
    maxMoves: 4,
    start: [
      [0, 1, 2, 3],
      [0, 1, 2, 3],
      [3, 2, 1, 0],
      [3, 2, 1, 0]
    ],
    target: [
      [3, 3, 1, 2],
      [0, 0, 2, 0],
      [2, 1, 0, 0],
      [3, 1, 1, 2]
    ]
  },
  {
    name: "Abyssal Gate",
    hint: "Interlocking tides: untangle the middle rows to free the outer rings.",
    maxMoves: 5,
    start: [
      [2, 0, 2, 0],
      [1, 3, 1, 3],
      [3, 1, 3, 1],
      [0, 2, 0, 2]
    ],
    target: [
      [0, 0, 1, 0],
      [2, 1, 3, 1],
      [3, 3, 2, 3],
      [1, 2, 2, 2]
    ]
  },
  {
    name: "The Mother Reef",
    hint: "Grand Finale: guide the jellyfish into the Coral Home Sanctuary!",
    maxMoves: 5,
    start: [
      [0, 1, 2, 3],
      [1, 2, 3, 0],
      [2, 3, 0, 1],
      [3, 0, 1, 2]
    ],
    target: [
      [3, 1, 0, 2],
      [2, 0, 0, 1],
      [2, 3, 2, 1],
      [3, 3, 1, 0]
    ]
  }
];

const storySteps = [
  {
    text: "A sudden deep-sea current scattered the baby jellies... Guide them safely back home!",
    btn: "Continue →"
  },
  {
    text: "A hungry shark is closing in! Clear all 10 zones to keep them safely out of reach.",
    btn: "Continue →"
  },
  {
    text: "Swipe the jellies to align the ShiftGrid before you run out of shifts. Let's start!",
    btn: "Start Rescue →"
  }
];

const EXTRA_MOVES_COST = 50;
const EXTRA_MOVES_AMOUNT = 2;

let storyStepIndex = 0;
let unlockedLevelIndex = 0;
let currentLevelIndex = 0;
let totalPearls = 0;
let lastEarnedPearls = 0;
let grid = [];
let history = [];
let movesLeft = 0;
let gameOver = false;
let dragStart = null;

// Sayfa açıldığında kayıtlı ilerlemeyi yükle
loadSavedProgress();

function showScreen(screenId) {
  document.getElementById('intro-screen').style.display = 'none';
  document.getElementById('map-screen').style.display = 'none';
  document.getElementById('game-screen').style.display = 'none';
  document.getElementById(screenId).style.display = 'flex';
}

function hideModals() {
  document.getElementById('win-modal').style.display = 'none';
  document.getElementById('lose-modal').style.display = 'none';
}

function renderStoryStep() {
  const captionEl = document.getElementById('story-caption');
  const btnEl = document.getElementById('story-next-btn');

  captionEl.style.opacity = '0';
  captionEl.style.transform = 'translateY(6px)';

  setTimeout(() => {
    captionEl.innerText = storySteps[storyStepIndex].text;
    btnEl.innerText = storySteps[storyStepIndex].btn;
    captionEl.style.opacity = '1';
    captionEl.style.transform = 'translateY(0)';
  }, 150);

  for (let i = 0; i < storySteps.length; i++) {
    const dot = document.getElementById(`dot-${i}`);
    if (dot) {
      dot.classList.toggle('active', i === storyStepIndex);
    }
  }
}

function advanceStoryStep() {
  playSFX('tap');
  if (storyStepIndex < storySteps.length - 1) {
    storyStepIndex++;
    renderStoryStep();
  } else {
    openMap();
  }
}

function backToIntro() {
  playSFX('tap');
  hideModals();
  storyStepIndex = 0;
  renderStoryStep();
  showScreen('intro-screen');
}

function openMap() {
  playSFX('tap');
  hideModals();
  showScreen('map-screen');
  renderHorizontalSagaMap();
}

function createChasersOnPathHTML() {
  return `
    <div class="track-chasers" id="active-chasers">
      <svg class="track-shark-svg" viewBox="0 0 120 75">
        <path d="M 18 38 C 35 16, 78 16, 108 38 C 82 54, 42 54, 18 38 Z" fill="#3a6ea5" stroke="#90e0ef" stroke-width="2.5"/>
        <path d="M 52 21 L 44 4 L 68 20 Z" fill="#2c5682" stroke="#90e0ef" stroke-width="2"/>
        <path d="M 20 38 L 4 22 L 10 38 L 4 54 Z" fill="#2c5682" stroke="#90e0ef" stroke-width="2"/>
        <path d="M 65 44 C 80 46, 94 43, 104 38 C 92 36, 78 36, 65 44 Z" fill="#ffffff"/>
        <path d="M 74 41 L 77 45 L 80 41 L 83 45 L 86 41 L 89 44" fill="none" stroke="#061424" stroke-width="1.8"/>
        <circle cx="88" cy="30" r="3.5" fill="#ffffff"/>
        <circle cx="89" cy="30" r="2" fill="#061424"/>
      </svg>

      <svg class="track-jelly-svg" viewBox="0 0 100 100">
        <g stroke="#90f7ff" stroke-width="5" stroke-linecap="round" fill="none">
          <path d="M 30 58 Q 22 72 30 86" />
          <path d="M 43 60 Q 49 74 42 90" />
          <path d="M 57 60 Q 51 74 58 90" />
          <path d="M 70 58 Q 78 72 70 86" />
        </g>
        <path d="M 16 54 C 16 20, 84 20, 84 54 C 84 62, 72 64, 65 59 C 58 64, 42 64, 35 59 C 28 64, 16 62, 16 54 Z"
              fill="#00b4d8" stroke="#ffffff" stroke-width="2.5" />
        <ellipse cx="36" cy="33" rx="13" ry="6" transform="rotate(-22 36 33)" fill="#ffffff" opacity="0.6" />
        <circle cx="42" cy="46" r="4.2" fill="#061424" />
        <circle cx="62" cy="46" r="4.2" fill="#061424" />
        <circle cx="40.5" cy="44.5" r="1.5" fill="#ffffff" />
        <circle cx="60.5" cy="44.5" r="1.5" fill="#ffffff" />
      </svg>
    </div>
  `;
}

function renderHorizontalSagaMap() {
  const trackEl = document.getElementById('h-saga-track');
  trackEl.innerHTML = '';

  document.getElementById('rescued-count').innerText = unlockedLevelIndex;
  document.getElementById('total-pearls').innerText = totalPearls;

  // Sağ üstteki boş alana ilerleme varsa ufak bir Reset Save butonu yerleştir
  const mapHeader = document.querySelector('.map-header');
  if (mapHeader && mapHeader.lastElementChild) {
    if (unlockedLevelIndex > 0 || totalPearls > 0) {
      mapHeader.lastElementChild.style.width = 'auto';
      mapHeader.lastElementChild.innerHTML = `<button class="map-back-btn" style="font-size:12px; opacity:0.75; margin-right: 46px;" onclick="resetAllProgress()" title="Clear Saved Progress">↻ Reset Save</button>`;
    } else {
      mapHeader.lastElementChild.style.width = '78px';
      mapHeader.lastElementChild.innerHTML = '';
    }
  }

  const startRunway = document.createElement('div');
  startRunway.className = 'start-runway';

  if (unlockedLevelIndex === 0) {
    startRunway.innerHTML += createChasersOnPathHTML();
  }
  trackEl.appendChild(startRunway);

  for (let i = 0; i < levels.length; i++) {
    const segment = document.createElement('div');
    segment.className = 'h-node-segment';

    const nodeWrapper = document.createElement('div');
    nodeWrapper.className = 'h-node-wrapper';

    const node = document.createElement('div');
    if (i < unlockedLevelIndex) {
      node.className = 'level-node completed';
      node.innerHTML = `${i + 1}<div class="node-check-badge">✓</div>`;
      node.onclick = () => startLevel(i);
    } else if (i === unlockedLevelIndex) {
      node.className = 'level-node current';
      node.id = 'active-map-node';
      node.innerText = i + 1;
      node.onclick = () => startLevel(i);
    } else {
      node.className = 'level-node locked';
      node.innerHTML = `${i + 1}<div class="node-lock-badge">🔒</div>`;
    }

    const zoneTag = document.createElement('div');
    const posClass = i % 2 === 0 ? 'top' : 'bottom';
    const lockClass = i > unlockedLevelIndex ? 'locked-tag' : '';
    zoneTag.className = `h-zone-tag ${posClass} ${lockClass}`;
    zoneTag.innerText = levels[i].name;

    nodeWrapper.appendChild(node);
    nodeWrapper.appendChild(zoneTag);
    segment.appendChild(nodeWrapper);

    const bridge = document.createElement('div');
    bridge.className = 'h-bridge-space';
    if (unlockedLevelIndex === i + 1 && unlockedLevelIndex < levels.length) {
      bridge.innerHTML = createChasersOnPathHTML();
    }
    segment.appendChild(bridge);

    trackEl.appendChild(segment);
  }

  const homeEl = document.createElement('div');
  homeEl.className = 'h-coral-home';
  if (unlockedLevelIndex >= levels.length) {
    homeEl.innerHTML = `
      <div class="home-icon">🪼🪸</div>
      <div class="home-text">SAFE AT HOME!</div>
    `;
  } else {
    homeEl.innerHTML = `
      <div class="home-icon">🪸</div>
      <div class="home-text">CORAL HOME</div>
    `;
  }
  trackEl.appendChild(homeEl);

  const playBtn = document.getElementById('play-current-btn');
  if (unlockedLevelIndex >= levels.length) {
    playBtn.innerText = '🪸 Replay Level 10';
    playBtn.onclick = () => startLevel(levels.length - 1);
  } else {
    playBtn.innerText = `Play Level ${unlockedLevelIndex + 1}`;
    playBtn.onclick = () => startLevel(unlockedLevelIndex);
  }

  setTimeout(() => {
    const chasers = document.getElementById('active-chasers') || document.getElementById('active-map-node');
    if (chasers) {
      chasers.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, 60);
}

function playUnlockedLevel() {
  const targetIdx = Math.min(unlockedLevelIndex, levels.length - 1);
  startLevel(targetIdx);
}

function startLevel(index) {
  playSFX('tap');
  currentLevelIndex = index;
  hideModals();
  showScreen('game-screen');
  loadLevel(index);
}

function completeAndReturnToMap() {
  playSFX('pearl');
  totalPearls += lastEarnedPearls;
  if (currentLevelIndex === unlockedLevelIndex && unlockedLevelIndex < levels.length) {
    unlockedLevelIndex++;
  }
  saveProgress();
  openMap();
}

function buyExtraMoves() {
  if (totalPearls < EXTRA_MOVES_COST) return;

  playSFX('pearl');
  totalPearls -= EXTRA_MOVES_COST;
  movesLeft += EXTRA_MOVES_AMOUNT;
  gameOver = false;
  saveProgress();

  document.getElementById('game-pearls').innerText = totalPearls;
  hideModals();
  updateHUD();
  renderPlayArea({ type: 'pop' });
}

function retryFromLose() {
  playSFX('tap');
  hideModals();
  loadLevel(currentLevelIndex);
}

function returnToMapFromLose() {
  openMap();
}

function createJellyfishHTML(colorId) {
  const gradId = `jg-${colorId}-${Math.random().toString(36).substr(2, 5)}`;
  return `
    <svg class="jelly-svg" viewBox="0 0 100 100">
      <defs>
        <radialGradient id="${gradId}" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="var(--j-light)" stop-opacity="0.95"/>
          <stop offset="65%" stop-color="var(--j-main)" stop-opacity="0.88"/>
          <stop offset="100%" stop-color="var(--j-dark)" stop-opacity="0.95"/>
        </radialGradient>
      </defs>

      <g class="tentacles" stroke="var(--j-light)" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.85">
        <path d="M 30 58 Q 22 72 30 86" />
        <path d="M 43 60 Q 49 74 42 90" />
        <path d="M 57 60 Q 51 74 58 90" />
        <path d="M 70 58 Q 78 72 70 86" />
      </g>

      <path d="M 16 54 C 16 20, 84 20, 84 54 C 84 62, 72 64, 65 59 C 58 64, 42 64, 35 59 C 28 64, 16 62, 16 54 Z"
            fill="url(#${gradId})" stroke="var(--j-light)" stroke-width="2" />

      <ellipse cx="36" cy="33" rx="13" ry="6" transform="rotate(-22 36 33)" fill="#ffffff" opacity="0.55" />
      <circle cx="54" cy="27" r="3" fill="#ffffff" opacity="0.45" />

      <circle cx="40" cy="46" r="4.2" fill="#061424" />
      <circle cx="60" cy="46" r="4.2" fill="#061424" />
      <circle cx="38.5" cy="44.5" r="1.5" fill="#ffffff" />
      <circle cx="58.5" cy="44.5" r="1.5" fill="#ffffff" />
    </svg>
  `;
}

function loadLevel(index) {
  const lvl = levels[index];
  grid = lvl.start.map(row => [...row]);
  history = [];
  movesLeft = lvl.maxMoves;
  gameOver = false;
  dragStart = null;

  document.getElementById('level-num').innerText = index + 1;
  document.getElementById('level-chapter').innerText = `Zone ${index + 1} • ${lvl.name}`;
  document.getElementById('level-hint').innerText = lvl.hint;
  document.getElementById('game-pearls').innerText = totalPearls;

  updateHUD();
  renderPlayArea({ type: 'pop' });
  renderTargetGrid(lvl.target);
}

function updateHUD() {
  const movesEl = document.getElementById('moves-left');
  movesEl.innerText = movesLeft;
  if (movesLeft <= 1 && !gameOver) {
    movesEl.classList.add('danger');
  } else {
    movesEl.classList.remove('danger');
  }
  document.getElementById('undo-btn').disabled = history.length === 0 || gameOver;
}

function handlePointerDown(e, row, col) {
  if (gameOver || movesLeft <= 0) return;
  const point = e.touches ? e.touches[0] : e;
  dragStart = { x: point.clientX, y: point.clientY, row: row, col: col };
}

function handlePointerUp(e) {
  if (!dragStart) return;
  const point = e.changedTouches ? e.changedTouches[0] : e;
  const dx = point.clientX - dragStart.x;
  const dy = point.clientY - dragStart.y;
  const threshold = 24;

  const { row, col } = dragStart;
  dragStart = null;

  if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

  if (Math.abs(dx) > Math.abs(dy)) {
    shiftRow(row, dx > 0 ? 1 : -1);
  } else {
    shiftCol(col, dy > 0 ? 1 : -1);
  }
}

window.addEventListener('mouseup', handlePointerUp);
window.addEventListener('touchend', handlePointerUp);

function renderPlayArea(anim = null) {
  const area = document.getElementById('play-area');
  const size = grid.length;
  const totalTracks = size + 2;

  area.style.gridTemplateColumns = `34px repeat(${size}, 62px) 34px`;
  area.style.gridTemplateRows = `34px repeat(${size}, 62px) 34px`;
  area.innerHTML = '';

  for (let r = 0; r < totalTracks; r++) {
    for (let c = 0; c < totalTracks; c++) {
      const cell = document.createElement('div');

      if ((r === 0 || r === totalTracks - 1) && (c === 0 || c === totalTracks - 1)) {
        area.appendChild(cell);
        continue;
      }

      if (r === 0 && c >= 1 && c <= size) {
        cell.innerHTML = `<button class="arrow-btn" onclick="shiftCol(${c - 1}, -1)">▲</button>`;
      }
      else if (r === totalTracks - 1 && c >= 1 && c <= size) {
        cell.innerHTML = `<button class="arrow-btn" onclick="shiftCol(${c - 1}, 1)">▼</button>`;
      }
      else if (c === 0 && r >= 1 && r <= size) {
        cell.innerHTML = `<button class="arrow-btn" onclick="shiftRow(${r - 1}, -1)">◀</button>`;
      }
      else if (c === totalTracks - 1 && r >= 1 && r <= size) {
        cell.innerHTML = `<button class="arrow-btn" onclick="shiftRow(${r - 1}, 1)">▶</button>`;
      }
      else {
        const gr = r - 1;
        const gc = c - 1;
        const val = grid[gr][gc];
        let animClass = '';

        if (anim) {
          if (anim.type === 'pop') animClass = 'jelly-pop';
          else if (anim.type === 'row' && anim.index === gr) animClass = 'jelly-shift-h';
          else if (anim.type === 'col' && anim.index === gc) animClass = 'jelly-shift-v';
        }

        cell.className = `tile c${val} ${animClass}`;
        cell.innerHTML = createJellyfishHTML(val);

        cell.addEventListener('mousedown', (e) => handlePointerDown(e, gr, gc));
        cell.addEventListener('touchstart', (e) => handlePointerDown(e, gr, gc), { passive: true });
      }
      area.appendChild(cell);
    }
  }
}

function renderTargetGrid(target) {
  const tGrid = document.getElementById('target-grid');
  const size = target.length;
  tGrid.style.gridTemplateColumns = `repeat(${size}, 44px)`;
  tGrid.style.gridTemplateRows = `repeat(${size}, 44px)`;
  tGrid.innerHTML = '';

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const val = target[r][c];
      const tile = document.createElement('div');
      tile.className = `tile c${val} jelly-pop`;
      tile.innerHTML = createJellyfishHTML(val);
      tGrid.appendChild(tile);
    }
  }
}

function saveState() {
  history.push({
    grid: grid.map(row => [...row]),
    movesLeft: movesLeft
  });
}

function undoMove() {
  if (history.length === 0 || gameOver) return;
  playSFX('undo');
  const prev = history.pop();
  grid = prev.grid;
  movesLeft = prev.movesLeft;
  updateHUD();
  renderPlayArea({ type: 'pop' });
}

function shiftRow(rowIdx, dir) {
  if (gameOver || movesLeft <= 0) return;
  playSFX('shift');
  saveState();

  if (dir === 1) {
    const last = grid[rowIdx].pop();
    grid[rowIdx].unshift(last);
  } else {
    const first = grid[rowIdx].shift();
    grid[rowIdx].push(first);
  }
  afterMove({ type: 'row', index: rowIdx });
}

function shiftCol(colIdx, dir) {
  if (gameOver || movesLeft <= 0) return;
  playSFX('shift');
  saveState();
  const size = grid.length;

  if (dir === 1) {
    const last = grid[size - 1][colIdx];
    for (let r = size - 1; r > 0; r--) {
      grid[r][colIdx] = grid[r - 1][colIdx];
    }
    grid[0][colIdx] = last;
  } else {
    const first = grid[0][colIdx];
    for (let r = 0; r < size - 1; r++) {
      grid[r][colIdx] = grid[r + 1][colIdx];
    }
    grid[size - 1][colIdx] = first;
  }
  afterMove({ type: 'col', index: colIdx });
}

function afterMove(anim) {
  movesLeft--;
  updateHUD();
  renderPlayArea(anim);
  checkWinCondition();
}

function checkWinCondition() {
  const target = levels[currentLevelIndex].target;
  const size = grid.length;
  let isMatch = true;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] !== target[r][c]) {
        isMatch = false;
        break;
      }
    }
  }

  if (isMatch) {
    gameOver = true;
    updateHUD();
    lastEarnedPearls = 40 + (movesLeft * 15);
    document.getElementById('earned-pearls').innerText = lastEarnedPearls;

    if (currentLevelIndex === levels.length - 1) {
      document.getElementById('win-subtext').innerText = '🪸 You reached the Coral Home Sanctuary! Safe at last!';
    } else {
      document.getElementById('win-subtext').innerText = 'The baby jellyfish swam further ahead on the path!';
    }

    setTimeout(() => {
      playSFX('win');
      document.getElementById('win-modal').style.display = 'flex';
    }, 320);

  } else if (movesLeft === 0) {
    gameOver = true;
    updateHUD();

    const buyBtn = document.getElementById('buy-moves-btn');
    const balanceNote = document.getElementById('lose-pearl-note');
    if (totalPearls >= EXTRA_MOVES_COST) {
      buyBtn.disabled = false;
      balanceNote.innerText = `Your Balance: ${totalPearls} 🫧 (Ready to use!)`;
    } else {
      buyBtn.disabled = true;
      balanceNote.innerText = `Your Balance: ${totalPearls} 🫧 (Need ${EXTRA_MOVES_COST} 🫧)`;
    }

    setTimeout(() => {
      playSFX('chomp');
      document.getElementById('lose-modal').style.display = 'flex';
    }, 320);
  }
}

function resetLevel() {
  playSFX('undo');
  loadLevel(currentLevelIndex);
}