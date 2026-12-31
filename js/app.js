// Main application controller for Skarp (client-side Stockfish 19 chess review)

import {
  ChessPos,
  parseFenBoard,
  applyUciToBoardMap,
  computeHangingAndThreats,
  splitPgnGames,
  PIECE_VALS,
  START_COUNTS
} from './pgn-chess.js';
import {
  analyzePgnWithStockfish,
  cancelActiveAnalysis
} from './stockfish-analyzer.js';
import {
  generateBuiltInCoachBundle,
  buildPvStepText,
  sanToSpoken,
  sqToSpoken
} from './coach-engine.js';
import {
  CoachVoiceEngine,
  COACH_VOICE_PRESETS,
  DEFAULT_VOICE_PRESET,
  prewarmBoardSfx,
  playBoardSfx,
  playGameOverSfx
} from './voice-engine.js';
import {
  UI_ICONS,
  CLASS_META,
  CLASS_ORDER,
  classSymbolHtml,
  PIECE_SVGS,
  CoachAvatarController
} from './icons-and-avatar.js';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const STORAGE_KEYS = {
  settings: 'sf19_review_settings_v3',
  history: 'sf19_review_history_v1',
  chessComUser: 'sf19_review_chesscom_user_v1',
  lichessUser: 'sf19_review_lichess_user_v1',
  customAvatar: 'sf19_review_custom_avatar_v1'
};

const VOICE_SPEEDS = [1.0, 1.1, 1.2, 1.3, 0.85];
const PV_AUTO_MS = 1350;
const GRAPH_W = 520;
const GRAPH_H = 58;

function safeGetStorage(key) {
  try { return localStorage.getItem(key) || ''; } catch (e) { return ''; }
}

// ---------- Persistent Settings ----------
function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    const parsed = raw ? JSON.parse(raw) : {};
    const spd = Number(parsed.voiceSpeed);
    const vol = Number(parsed.voiceVolume);
    const validVoice = COACH_VOICE_PRESETS.some(v => v.id === parsed.voicePreset) ? parsed.voicePreset : DEFAULT_VOICE_PRESET;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      depth: [14, 16, 18].includes(Number(parsed.depth)) ? Number(parsed.depth) : 16,
      voicePreset: validVoice,
      voiceSpeed: VOICE_SPEEDS.includes(spd) ? spd : 1.0,
      voiceVolume: Number.isFinite(vol) ? Math.max(25, Math.min(100, vol)) : 75,
      showBestArrow: parsed.showBestArrow !== undefined ? !!parsed.showBestArrow : true,
      showThreats: parsed.showThreats !== undefined ? !!parsed.showThreats : false,
      thinkFirst: parsed.thinkFirst !== undefined ? !!parsed.thinkFirst : false,
      soundOn: parsed.soundOn !== undefined ? !!parsed.soundOn : true
    };
  } catch (e) {
    return {
      theme: 'dark',
      depth: 16,
      voicePreset: DEFAULT_VOICE_PRESET,
      voiceSpeed: 1.0,
      voiceVolume: 75,
      showBestArrow: true,
      showThreats: false,
      thinkFirst: false,
      soundOn: true
    };
  }
}

function saveSettings(s) {
  try { localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(s)); } catch (e) {}
}

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveToHistory(review, coachBundle, userColor) {
  const list = loadHistory();
  const id = hashString(review.rawPgn + '|' + review.avg_depth);
  const entry = {
    id,
    savedAt: Date.now(),
    white: review.white.name,
    black: review.black.name,
    result: review.headers.Result,
    opening: review.opening.name,
    userColor,
    review,
    coachBundle
  };
  const filtered = list.filter(x => x.id !== id);
  filtered.unshift(entry);
  while (filtered.length > 8) filtered.pop();

  // Progressively trim oldest entries if localStorage quota is tight so the NEW review is always saved!
  while (filtered.length > 0) {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(filtered));
      return;
    } catch (e) {
      if (filtered.length === 1) return;
      filtered.pop();
    }
  }
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

// ---------- App State ----------
let settings = loadSettings();
let REVIEW_DATA = null;
let COACH_BUNDLE = { source: 'built-in', scripts: {} };
let USER_COLOR = 'w';
let DRILL_PLIES = [];
let MAX_MOVE_TIME = 10;
let CLOCKS_AT_PLY = [{ w: '', b: '' }];
let CAPTURES_AT_PLY = [];
let CACHED_GAME_CONTEXT = null;
let solvedDrills = new Set();

let currentPly = 0;
let flipped = false;
let showBestArrow = settings.showBestArrow;
let showThreats = settings.showThreats;
let thinkFirst = settings.thinkFirst;
let soundOn = settings.soundOn;
let voiceSpeed = settings.voiceSpeed;
let moveFilter = 'all';
let leftTab = 'summary';
let graphMode = 'eval';
let chartOpen = false;
let isAutoPlaying = false;
let playTimer = null;
let pvPreview = null;
let pvAutoRunning = false;
let pvAutoTimer = null;
let hoverPvIdx = null;
let activeMotifOverlay = null;
let retryState = null;
let retrySnapTimer = null;
let classCycleIdx = {};
let bucketCycleIdx = {};
let lastKingEndAnimatedPly = -1;
let userHighlights = new Set();
let userArrows = [];
let multiGameList = [];
let chessComAbort = null;
let lichessAbort = null;
let lastFocusedBeforeModal = null;

const boardCache = new Map();
const boardSlots = [];
let lastBoardSize = 0;
let lastBoardFlipped = null;
let lastThreatArrows = [];
let lastArrowsHtml = '';
let lastTopBarHtml = '';
let lastBotBarHtml = '';
let lastRenderedCoachPly = null;
let lastActiveMoveEl = null;
let lastActiveKmEl = null;
let kmChipsByPly = new Map();
let prefetchTimer = null;

// ---------- Avatar & Voice Controllers ----------
const avatarCtrl = new CoachAvatarController();
const voiceEngine = new CoachVoiceEngine({
  onSpeakingChange: (active) => {
    avatarCtrl.setSpeaking(active);
    document.getElementById('coachAvatarRing')?.classList.toggle('coach-speaking-ring', !!active);
    const testBtn = document.getElementById('btnTestVoice');
    if (testBtn) testBtn.textContent = active ? 'Speaking...' : 'Test Voice';
  },
  onMouthLevel: (lvl) => avatarCtrl.updateMouthLevel(lvl),
  onStatus: (st) => {
    const info = typeof st === 'string' ? { state: 'info', message: st } : (st || {});
    const pill = document.getElementById('voicePillBadge');
    if (pill) {
      if (info.state === 'loading') {
        pill.classList.remove('hidden');
        if (info.pct > 0) pill.textContent = `Voice ${info.pct}%`;
        else if (!pill.textContent || !pill.textContent.includes('%')) pill.textContent = 'Loading Voice...';
      } else if (info.state === 'ready') {
        pill.classList.add('hidden');
        prefetchNearbyVoiceLines();
      } else if (info.state === 'error') {
        pill.classList.add('hidden');
      }
    }
  }
});

function prefetchNearbyVoiceLines() {
  if (prefetchTimer) clearTimeout(prefetchTimer);
  // Wait 950ms idle before prefetching ONLY the immediate next line so rapid clicking never blocks the worker!
  prefetchTimer = setTimeout(() => {
    prefetchTimer = null;
    if (!REVIEW_DATA || !voiceEngine.enabled) return;
    const lines = [];
    if (pvPreview) {
      const move = getActiveMove();
      if (move && pvPreview.stepIndex + 1 < pvPreview.movesUci.length) {
        lines.push(buildPvStepText(move, pvPreview.stepIndex + 1, USER_COLOR));
      }
    } else if (currentPly + 1 <= REVIEW_DATA.moves.length) {
      const p = currentPly + 1;
      const t = (COACH_BUNDLE.scripts && COACH_BUNDLE.scripts[String(p)]) || REVIEW_DATA.moves[p - 1].note;
      if (t) lines.push(t);
    }
    voiceEngine.prefetchLines(lines);
  }, 950);
}

// ---------- Theme ----------
function applyTheme(theme) {
  document.documentElement.classList.toggle('light', theme === 'light');
  const btn = document.getElementById('btnToggleTheme');
  if (btn) {
    btn.innerHTML = theme === 'light'
      ? `${UI_ICONS.moon}<span>Dark Mode</span>`
      : `${UI_ICONS.sun}<span>Light Mode</span>`;
  }
}

// ---------- Board Helpers ----------
function getParsedBoard(fen) {
  if (boardCache.has(fen)) return { ...boardCache.get(fen) };
  const b = parseFenBoard(fen);
  boardCache.set(fen, b);
  return { ...b };
}

function getActiveMove() {
  return (REVIEW_DATA && currentPly > 0) ? REVIEW_DATA.moves[currentPly - 1] : null;
}

function getFenBeforePly(ply) {
  if (!REVIEW_DATA) return '';
  return ply <= 1 ? REVIEW_DATA.start_fen : REVIEW_DATA.moves[ply - 2].fen;
}

function getCurrentTurnColor() {
  if (retryState) return retryState.solved ? (retryState.moverColor === 'w' ? 'b' : 'w') : retryState.moverColor;
  if (pvPreview) return (((currentPly - 1) + pvPreview.stepIndex + 1) % 2 === 0) ? 'w' : 'b';
  return (currentPly % 2 === 0) ? 'w' : 'b';
}

function getMaterialInfo(board) {
  let sumW = 0, sumB = 0;
  for (const piece of Object.values(board)) {
    const t = piece[1];
    if (t === 'K') continue;
    if (piece[0] === 'w') sumW += PIECE_VALS[t];
    else sumB += PIECE_VALS[t];
  }

  // O(1) captured-piece lookup from precomputed CAPTURES_AT_PLY so pawn promotions never hide captures
  if (REVIEW_DATA && CAPTURES_AT_PLY.length) {
    const upto = (pvPreview || retryState) ? Math.max(0, currentPly - 1) : currentPly;
    const base = CAPTURES_AT_PLY[Math.min(upto, CAPTURES_AT_PLY.length - 1)] || CAPTURES_AT_PLY[0];
    const byW = { ...base.w };
    const byB = { ...base.b };

    // Include captures made inside Show Moves or a solved Retry Drill
    if (pvPreview && pvPreview.movesUci) {
      let prevB = getParsedBoard(getFenBeforePly(currentPly));
      for (let s = 0; s <= pvPreview.stepIndex && s < pvPreview.movesUci.length; s++) {
        const cap = findCapturedPieceOnMove(prevB, pvPreview.movesUci[s]);
        if (cap) {
          const t = cap.piece[1];
          if (cap.piece[0] === 'b') byW[t] = (byW[t] || 0) + 1;
          else byB[t] = (byB[t] || 0) + 1;
        }
        prevB = pvPreview.boards[s];
      }
    } else if (retryState && retryState.solved && retryState.bestUci) {
      const cap = findCapturedPieceOnMove(getParsedBoard(retryState.fenBefore), retryState.bestUci);
      if (cap) {
        const t = cap.piece[1];
        if (cap.piece[0] === 'b') byW[t] = (byW[t] || 0) + 1;
        else byB[t] = (byB[t] || 0) + 1;
      }
    }

    const capByWhite = [], capByBlack = [];
    for (const t of ['Q', 'R', 'B', 'N', 'P']) {
      for (let i = 0; i < byW[t]; i++) capByWhite.push('b' + t);
      for (let i = 0; i < byB[t]; i++) capByBlack.push('w' + t);
    }
    return { diff: sumW - sumB, capByWhite, capByBlack };
  }

  const curW = { Q: 0, R: 0, B: 0, N: 0, P: 0 };
  const curB = { Q: 0, R: 0, B: 0, N: 0, P: 0 };
  for (const piece of Object.values(board)) {
    const t = piece[1];
    if (t === 'K') continue;
    if (piece[0] === 'w') curW[t]++;
    else curB[t]++;
  }
  const capByWhite = [], capByBlack = [];
  for (const t of ['Q', 'R', 'B', 'N', 'P']) {
    for (let i = 0; i < Math.max(0, START_COUNTS[t] - curB[t]); i++) capByWhite.push('b' + t);
    for (let i = 0; i < Math.max(0, START_COUNTS[t] - curW[t]); i++) capByBlack.push('w' + t);
  }
  return { diff: sumW - sumB, capByWhite, capByBlack };
}

function renderCapturedTrayHtml(pieces, adv) {
  if (!pieces.length && adv <= 0) return '';
  let html = '<div class="cap-tray inline-flex items-center px-1.5 py-0.5 rounded-md min-w-0 max-w-full">';
  if (pieces.length) {
    html += '<span class="inline-flex items-center min-w-0 overflow-hidden">';
    let prevType = '';
    for (let i = 0; i < pieces.length; i++) {
      const code = pieces[i];
      const t = code[1];
      const overlapCls = i === 0 ? '' : (t === prevType ? '-ml-2.5' : '-ml-0.5');
      const toneCls = code[0] === 'b' ? 'cap-piece-b' : '';
      html += `<span class="cap-piece-icon ${toneCls} ${overlapCls}" title="Captured">${PIECE_SVGS[code] || ''}</span>`;
      prevType = t;
    }
    html += '</span>';
  }
  if (adv > 0) {
    html += `<span class="ml-1 text-[11px] font-extrabold text-[#81b64c] tabular-nums leading-none shrink-0">+${adv}</span>`;
  }
  html += '</div>';
  return html;
}

const EYE_ICON_SVG = '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 8s2.4-4.2 6.5-4.2S14.5 8 14.5 8s-2.4 4.2-6.5 4.2S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/></svg>';

function syncPerspectivePillUi() {
  const pill = document.getElementById('perspectivePill');
  if (!pill) return;
  if (!REVIEW_DATA) {
    pill.classList.add('hidden');
    return;
  }
  pill.classList.remove('hidden');
  if (USER_COLOR === 'w') {
    pill.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#81b64c]/15 text-[#81b64c] border border-[#81b64c]/45 transition cursor-pointer hover:brightness-110 shrink-0';
    pill.innerHTML = '<span class="w-2.5 h-2.5 rounded-[2px] bg-[#f4f4f2] border border-black/30 shrink-0"></span><span>You · White</span>';
  } else if (USER_COLOR === 'b') {
    pill.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#81b64c]/15 text-[#81b64c] border border-[#81b64c]/45 transition cursor-pointer hover:brightness-110 shrink-0';
    pill.innerHTML = '<span class="w-2.5 h-2.5 rounded-[2px] bg-[#1e1d1b] border border-white/45 shrink-0"></span><span>You · Black</span>';
  } else {
    pill.className = 'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#5c8bb0]/15 text-[#7cc4fa] border border-[#5c8bb0]/45 transition cursor-pointer hover:brightness-110 shrink-0';
    pill.innerHTML = `${EYE_ICON_SVG}<span>Spectating</span>`;
  }
}

function sqToCoords(sq) {
  const f = sq.charCodeAt(0) - 97;
  const r = parseInt(sq[1], 10) - 1;
  const col = flipped ? 7 - f : f;
  const row = flipped ? r : 7 - r;
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

function soundForSan(san) {
  if (!san) return 'move';
  if (san.endsWith('#') || san.includes('+')) return 'check';
  if (san.includes('=')) return 'promote';
  if (san === 'O-O' || san === 'O-O-O' || san === '0-0' || san === '0-0-0') return 'castle';
  if (san.includes('x')) return 'capture';
  return 'move';
}

function parseGameOutcome(review, userColor) {
  if (!review || !review.moves || !review.moves.length) {
    return { outcome: 'none', winnerColor: null, loserColor: null, loserPill: '', loserIcon: 'flag', badgeWinner: '', badgeLoser: '', score: '' };
  }
  const res = (review.headers?.Result || '*').trim();
  if (res === '*' || !res) {
    return { outcome: 'none', winnerColor: null, loserColor: null, loserPill: '', loserIcon: 'flag', badgeWinner: '', badgeLoser: '', score: '' };
  }

  const term = String(review.headers?.Termination || '');
  const lastSan = review.moves[review.moves.length - 1]?.s || '';
  const isMate = lastSan.endsWith('#') || /checkmate/i.test(term);
  const isResign = /resign/i.test(term);
  const isTimeout = /time/i.test(term);
  const isAbandoned = /abandon/i.test(term);
  const isStalemate = /stalemate/i.test(term);
  const isRepetition = /repetition/i.test(term);
  const isInsufficient = /insufficient/i.test(term);
  const isAgreement = /agreement/i.test(term);
  const isFifty = /50-move|fifty/i.test(term);

  const score = res === '1/2-1/2' ? '½–½' : res.replace('-', '–');

  if (res === '1/2-1/2') {
    let drawPill = 'Draw';
    let badge = 'DRAW';
    if (isStalemate) { drawPill = 'Stalemate'; badge = 'STALEMATE'; }
    else if (isRepetition) { drawPill = 'Repetition'; badge = 'REPETITION'; }
    else if (isInsufficient) { drawPill = 'Draw'; badge = 'DRAW'; }
    else if (isAgreement) { drawPill = 'Draw'; badge = 'DRAW'; }
    else if (isFifty) { drawPill = '50-Move'; badge = 'DRAW'; }
    return {
      outcome: 'draw', winnerColor: null, loserColor: null,
      loserPill: drawPill, loserIcon: 'draw', badgeWinner: badge, badgeLoser: badge, score
    };
  }

  const winnerColor = res === '1-0' ? 'w' : (res === '0-1' ? 'b' : null);
  if (!winnerColor) {
    return { outcome: 'none', winnerColor: null, loserColor: null, loserPill: '', loserIcon: 'flag', badgeWinner: '', badgeLoser: '', score: '' };
  }
  const loserColor = winnerColor === 'w' ? 'b' : 'w';
  const isStudy = (userColor !== 'w' && userColor !== 'b');
  const userWon = isStudy ? true : (winnerColor === userColor);

  let loserPill = 'Resign';
  let loserIcon = 'flag';
  let badgeWinner = 'WIN';
  let badgeLoser = score;

  if (isMate) {
    loserPill = 'Checkmate'; loserIcon = 'mate';
    badgeWinner = 'CHECKMATE'; badgeLoser = 'CHECKMATED';
  } else if (isResign) {
    loserPill = 'Resign'; loserIcon = 'flag';
    badgeWinner = 'WIN'; badgeLoser = 'RESIGNED';
  } else if (isTimeout) {
    loserPill = 'Timeout'; loserIcon = 'clock';
    badgeWinner = 'WIN'; badgeLoser = 'TIMEOUT';
  } else if (isAbandoned) {
    loserPill = 'Abandoned'; loserIcon = 'flag';
    badgeWinner = 'WIN'; badgeLoser = 'ABANDONED';
  } else {
    loserPill = 'Lost'; loserIcon = 'flag';
    badgeWinner = 'WIN'; badgeLoser = score;
  }

  return {
    outcome: userWon ? 'win' : 'loss',
    winnerColor,
    loserColor,
    loserPill,
    loserIcon,
    badgeWinner,
    badgeLoser,
    score
  };
}

const KING_END_ICONS = {
  crown: '<svg viewBox="0 0 24 24" class="w-[60%] h-[60%]" fill="currentColor"><path d="M4.2 16.6L2.8 7.8l5.3 3.9L12 5.2l3.9 6.5 5.3-3.9-1.4 8.8H4.2zm.8 2.4h14a1 1 0 0 1 0 2H5a1 1 0 0 1 0-2z"/></svg>',
  flag:  '<svg viewBox="0 0 24 24" class="w-[56%] h-[56%]" fill="currentColor"><path d="M6 3.5a1 1 0 0 1 1 1v1.2c2-.9 4-.8 5.8.2 1.7 1 3.4 1.1 5.2.1a.9.9 0 0 1 1.3.8v7.6a1 1 0 0 1-.5.9c-2 1-4.1 1-6.1-.1-1.7-.9-3.6-1-5.7-.1v5.4a1 1 0 1 1-2 0V4.5a1 1 0 0 1 1-1z"/></svg>',
  mate:  '<svg viewBox="0 0 24 24" class="w-[58%] h-[58%]" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="9.5" y1="4.5" x2="7.5" y2="19.5"/><line x1="16.5" y1="4.5" x2="14.5" y2="19.5"/><line x1="5" y1="9.5" x2="19.5" y2="9.5"/><line x1="4.5" y1="14.5" x2="19" y2="14.5"/></svg>',
  clock: '<svg viewBox="0 0 24 24" class="w-[56%] h-[56%]" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 7.5v4.8l3.2 2"/></svg>',
  draw:  '<svg viewBox="0 0 24 24" class="w-[64%] h-[64%]" fill="currentColor"><text x="12" y="16.6" text-anchor="middle" font-size="14" font-weight="900" font-family="system-ui, sans-serif">½</text></svg>'
};

const GLINT_SVG = '<svg viewBox="0 0 16 16" class="w-full h-full" fill="currentColor"><path d="M8 0.8L9.6 6.4 15.2 8 9.6 9.6 8 15.2 6.4 9.6 0.8 8 6.4 6.4Z"/></svg>';

function sqToGridPos(sq) {
  const f = sq.charCodeAt(0) - 97;
  const r = parseInt(sq[1], 10) - 1;
  return { col: flipped ? 7 - f : f, row: flipped ? r : 7 - r };
}

function panForSq(sq) {
  if (!sq || sq.length < 2) return 0;
  const { col } = sqToGridPos(sq);
  return ((col - 3.5) / 3.5) * 0.28;
}

function triggerGhostCaptureFx(capturedPiece, sq, fromSq = null) {
  const layer = document.getElementById('boardFxLayer');
  if (!layer || !capturedPiece || !sq || !PIECE_SVGS[capturedPiece]) return;
  const toPos = sqToGridPos(sq);
  const fromPos = fromSq ? sqToGridPos(fromSq) : null;
  const dirX = fromPos ? Math.sign(toPos.col - fromPos.col) : 0;
  const gx = dirX === 0 ? 0 : dirX * 6;
  const grot = dirX === 0 ? 0 : dirX * 5;
  const toneCls = capturedPiece[0] === 'b' ? 'ghost-piece-b' : 'ghost-piece-w';

  const wrap = document.createElement('div');
  wrap.className = 'absolute pointer-events-none';
  wrap.style.left = `${toPos.col * 12.5}%`;
  wrap.style.top = `${toPos.row * 12.5}%`;
  wrap.style.width = '12.5%';
  wrap.style.height = '12.5%';
  wrap.style.setProperty('--gx', `${gx}%`);
  wrap.style.setProperty('--grot', `${grot}deg`);

  wrap.innerHTML = `
    <div class="ghost-capture-ring absolute inset-[16%] rounded-full"></div>
    <div class="ghost-spirit-layer ${toneCls} absolute inset-0">${PIECE_SVGS[capturedPiece]}</div>
  `;

  layer.appendChild(wrap);
  setTimeout(() => { wrap.remove(); }, 410);
}

function findCapturedPieceOnMove(boardBefore, uci) {
  if (!boardBefore || !uci || uci.length < 4) return null;
  const fromSq = uci.slice(0, 2);
  const toSq = uci.slice(2, 4);
  if (boardBefore[toSq]) {
    return { piece: boardBefore[toSq], sq: toSq };
  }
  // En passant capture: pawn moves diagonally onto an empty square
  const mover = boardBefore[fromSq];
  if (mover && mover[1] === 'P' && fromSq[0] !== toSq[0]) {
    const epSq = toSq[0] + fromSq[1];
    if (boardBefore[epSq]) return { piece: boardBefore[epSq], sq: epSq };
  }
  return null;
}

function clearKingPieceReactions() {
  for (let i = 0; i < boardSlots.length; i++) {
    const pw = boardSlots[i].pieceWrap;
    if (!pw) continue;
    pw.classList.remove(
      'king-piece-checkmated',
      'king-piece-checkmated-delayed',
      'king-piece-defeated',
      'king-piece-defeated-delayed',
      'king-piece-winner'
    );
  }
}

function applyKingPieceReactions(winSq, loseSq, isMate, shouldAnimate) {
  clearKingPieceReactions();
  if (!winSq && !loseSq) return;
  for (let i = 0; i < boardSlots.length; i++) {
    const slot = boardSlots[i];
    if (loseSq && slot.curSq === loseSq) {
      if (isMate) {
        if (shouldAnimate) {
          // Force a rest frame first so the delayed topple animates cleanly right as the crimson tile morphs away!
          slot.pieceWrap.classList.add('king-piece-checkmated-delayed');
          void slot.pieceWrap.offsetWidth;
        }
        slot.pieceWrap.classList.add('king-piece-checkmated');
      } else {
        if (shouldAnimate) {
          slot.pieceWrap.classList.add('king-piece-defeated-delayed');
          void slot.pieceWrap.offsetWidth;
        }
        slot.pieceWrap.classList.add('king-piece-defeated');
      }
    } else if (winSq && slot.curSq === winSq && shouldAnimate) {
      slot.pieceWrap.classList.add('king-piece-winner');
    }
  }
}

function renderKingEndEffects(board, animateReveal = false) {
  const layer = document.getElementById('kingEndLayer');
  if (!layer) return;

  const isEnd = !!(REVIEW_DATA && !pvPreview && !retryState && REVIEW_DATA.moves.length > 0 && currentPly === REVIEW_DATA.moves.length);
  const info = isEnd ? parseGameOutcome(REVIEW_DATA, USER_COLOR) : { outcome: 'none' };

  if (!isEnd || info.outcome === 'none') {
    layer.innerHTML = '';
    lastKingEndAnimatedPly = -1;
    clearKingPieceReactions();
    return;
  }

  let wKingSq = null, bKingSq = null;
  for (const [sq, pc] of Object.entries(board)) {
    if (pc === 'wK') wKingSq = sq;
    else if (pc === 'bK') bKingSq = sq;
  }

  const shouldAnimate = animateReveal && lastKingEndAnimatedPly !== currentPly;
  if (shouldAnimate) lastKingEndAnimatedPly = currentPly;

  const buildKingNode = (sq, { grad, solid, pillText, pillColor, iconKey, isWinner }) => {
    if (!sq) return '';
    const { col, row } = sqToGridPos(sq);
    const placeBelow = (row === 0);
    const pillPosStyle = placeBelow ? 'bottom: -24px;' : 'top: -24px;';
    const pillAnimCls = placeBelow ? 'king-end-pill-below' : 'king-end-pill-above';
    const caretHtml = placeBelow
      ? '<span class="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 rotate-45 bg-white border-l border-t border-black/10"></span>'
      : '<span class="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 rotate-45 bg-white border-r border-b border-black/10"></span>';
    const badgeCls = shouldAnimate ? 'king-corner-badge-delayed' : 'king-corner-badge-instant';
    const iconSvg = KING_END_ICONS[iconKey] || '';

    const winnerFx = (shouldAnimate && isWinner) ? `
      <div class="king-winner-halo-1 absolute inset-[-8%] rounded-xl border-2" style="border-color:rgba(145, 200, 88, 0.85);"></div>
      <div class="king-winner-halo-2 absolute inset-[-12%] rounded-xl border" style="border-color:rgba(247, 214, 96, 0.72);"></div>
      <span class="king-glint absolute -top-2 -left-2 w-2.5 h-2.5 text-[#f7d660]" style="animation-delay:140ms;">${GLINT_SVG}</span>
      <span class="king-glint absolute -top-1.5 -right-2.5 w-2 h-2 text-[#b8f07b]" style="animation-delay:240ms;">${GLINT_SVG}</span>
      <span class="king-glint absolute -bottom-2 -left-1.5 w-2 h-2 text-[#b8f07b]" style="animation-delay:310ms;">${GLINT_SVG}</span>
      <span class="king-glint absolute -bottom-1.5 -right-2 w-2.5 h-2.5 text-[#f7d660]" style="animation-delay:200ms;">${GLINT_SVG}</span>
    ` : '';

    return `
      <div class="absolute pointer-events-none" style="left:${col * 12.5}%;top:${row * 12.5}%;width:12.5%;height:12.5%;">
        ${isWinner ? '<div class="king-winner-ambient absolute inset-[-4%] rounded-lg"></div>' : ''}
        ${winnerFx}
        ${shouldAnimate ? `
          <div class="king-end-tile absolute inset-0 flex items-center justify-center text-white" style="background:${grad};">
            <div class="king-tile-sheen absolute inset-y-0 w-1/2 pointer-events-none"></div>
            <div class="relative z-10 w-full h-full flex items-center justify-center">${iconSvg}</div>
          </div>
          <div class="${pillAnimCls} absolute left-1/2 z-40 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/95 shadow-lg border border-black/10 text-[11px] font-black tracking-tight whitespace-nowrap leading-tight" style="${pillPosStyle}color:${pillColor};">
            ${caretHtml}
            <span class="relative z-10 w-3 h-3 inline-flex items-center justify-center shrink-0">${iconSvg}</span>
            <span class="relative z-10">${pillText}</span>
          </div>
        ` : ''}
        <div class="${badgeCls} absolute -top-1.5 -right-1.5 z-30 w-6 h-6 rounded-full flex items-center justify-center text-white border-2 border-white/95" style="background:${grad};background-color:${solid};">
          ${iconSvg}
        </div>
      </div>`;
  };

  let html = '';
  if (info.outcome === 'draw') {
    const drawCfg = {
      grad: 'linear-gradient(145deg, #87847e, #5f5d58)',
      solid: '#6e6c67',
      pillText: info.loserPill,
      pillColor: '#484642',
      iconKey: 'draw',
      isWinner: false
    };
    html += buildKingNode(wKingSq, drawCfg);
    html += buildKingNode(bKingSq, drawCfg);
    clearKingPieceReactions();
  } else {
    const winSq = info.winnerColor === 'w' ? wKingSq : bKingSq;
    const loseSq = info.loserColor === 'w' ? wKingSq : bKingSq;
    html += buildKingNode(winSq, {
      grad: 'linear-gradient(145deg, #92cb57, #6da239)',
      solid: '#81b64c',
      pillText: 'Winner',
      pillColor: '#528027',
      iconKey: 'crown',
      isWinner: true
    });
    html += buildKingNode(loseSq, {
      grad: 'linear-gradient(145deg, #e04642, #b32623)',
      solid: '#ca3431',
      pillText: info.loserPill,
      pillColor: '#b32623',
      iconKey: info.loserIcon,
      isWinner: false
    });
    applyKingPieceReactions(winSq, loseSq, info.loserIcon === 'mate', shouldAnimate);
  }

  layer.innerHTML = html;
}

function fitBoardSquare(force = false) {
  const wrap = document.getElementById('boardStageWrap');
  const box = document.getElementById('boardBox');
  const evalBar = document.getElementById('evalBarDesktop');
  if (!wrap || !box) return;
  const isSm = window.innerWidth >= 640;
  const isTwoCol = window.innerWidth >= 900;
  const evalW = isSm ? 40 : 0;
  const availW = Math.max(224, wrap.clientWidth - evalW);
  const availH = isTwoCol
    ? Math.max(224, wrap.clientHeight)
    : Math.max(280, Math.floor(window.innerHeight * 0.58));
  // Snap to exact multiple of 8px so every square is an exact integer pixel width (zero subpixel seams/jitter)
  const rawSize = Math.min(availW, availH, 640);
  const size = Math.max(224, Math.floor(rawSize / 8) * 8);
  // Ignore tiny <= 8px micro-fluctuations unless forced (actual window resize or boot)
  if (!force && lastBoardSize > 0 && Math.abs(size - lastBoardSize) <= 8) return;
  if (size === lastBoardSize) return;
  lastBoardSize = size;
  box.style.width = `${size}px`;
  box.style.height = `${size}px`;
  if (evalBar) evalBar.style.height = `${size}px`;
}

// ---------- Zero-Allocation Cached 64-Square Board Grid (created once, updated in-place even on Flip!) ----------
function initBoardGrid() {
  const grid = document.getElementById('boardGrid');
  if (!grid || boardSlots.length === 64) return;
  const frag = document.createDocumentFragment();
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const cell = document.createElement('div');
      cell.className = 'relative w-full h-full';

      const pieceWrap = document.createElement('div');
      pieceWrap.className = 'piece-slot absolute inset-0 pointer-events-none';
      cell.appendChild(pieceWrap);

      const badgeWrap = document.createElement('div');
      badgeWrap.className = 'badge-slot cls-badge hidden absolute top-0.5 right-0.5 z-30 w-5 h-5 rounded-full items-center justify-center border border-white/90 pointer-events-none';
      cell.appendChild(badgeWrap);

      let rankLbl = null;
      if (col === 0) {
        rankLbl = document.createElement('span');
        rankLbl.className = 'absolute top-0.5 left-1 text-[10px] font-bold pointer-events-none select-none';
        cell.appendChild(rankLbl);
      }
      let fileLbl = null;
      if (row === 7) {
        fileLbl = document.createElement('span');
        fileLbl.className = 'absolute bottom-0.5 right-1 text-[10px] font-bold pointer-events-none select-none';
        cell.appendChild(fileLbl);
      }

      boardSlots.push({
        row, col, cell, pieceWrap, badgeWrap, rankLbl, fileLbl,
        curSq: '', curCls: '', lastPiece: null, curBadgeKey: ''
      });
      frag.appendChild(cell);
    }
  }
  grid.innerHTML = '';
  grid.appendChild(frag);
}

function getDisplayedBoardState() {
  if (!REVIEW_DATA) {
    return { board: getParsedBoard(START_FEN), hlFrom: null, hlTo: null, checkKingSq: null, badgeSq: null, badgeCl: null };
  }
  const move = getActiveMove();
  if (retryState) {
    const baseBoard = getParsedBoard(retryState.fenBefore);
    if (retryState.solved) {
      return {
        board: applyUciToBoardMap(baseBoard, retryState.bestUci),
        hlFrom: retryState.bestUci.slice(0, 2),
        hlTo: retryState.bestUci.slice(2, 4),
        checkKingSq: null,
        badgeSq: retryState.bestUci.slice(2, 4),
        badgeCl: 'best'
      };
    }
    if (retryState.wrongPreviewUci) {
      return {
        board: applyUciToBoardMap(baseBoard, retryState.wrongPreviewUci),
        hlFrom: retryState.wrongPreviewUci.slice(0, 2),
        hlTo: retryState.wrongPreviewUci.slice(2, 4),
        checkKingSq: null,
        badgeSq: retryState.wrongPreviewUci.slice(2, 4),
        badgeCl: 'miss'
      };
    }
    return {
      board: baseBoard,
      hlFrom: retryState.hintLevel >= 1 ? retryState.bestUci.slice(0, 2) : null,
      hlTo: null,
      checkKingSq: null,
      badgeSq: null,
      badgeCl: null
    };
  }

  if (pvPreview) {
    const b = pvPreview.boards[pvPreview.stepIndex];
    const uci = pvPreview.movesUci[pvPreview.stepIndex];
    const san = pvPreview.movesSan[pvPreview.stepIndex] || '';
    let checkKingSq = null;
    if (san.includes('+') || san.includes('#')) {
      const movedNextTurn = getCurrentTurnColor();
      for (const [sq, pc] of Object.entries(b)) if (pc === movedNextTurn + 'K') checkKingSq = sq;
    }
    return { board: b, hlFrom: uci.slice(0, 2), hlTo: uci.slice(2, 4), checkKingSq, badgeSq: null, badgeCl: null };
  }

  if (!move) {
    return { board: getParsedBoard(REVIEW_DATA.start_fen), hlFrom: null, hlTo: null, checkKingSq: null, badgeSq: null, badgeCl: null };
  }
  const b = getParsedBoard(move.fen);
  let checkKingSq = null;
  if (move.s.includes('+') || move.s.includes('#')) {
    const opp = move.c === 'w' ? 'b' : 'w';
    for (const [sq, pc] of Object.entries(b)) if (pc === opp + 'K') checkKingSq = sq;
  }
  return { board: b, hlFrom: move.u.slice(0, 2), hlTo: move.u.slice(2, 4), checkKingSq, badgeSq: move.u.slice(2, 4), badgeCl: move.cl };
}

function renderArrows(threatArrowsCache = lastThreatArrows) {
  const layer = document.getElementById('arrowLayer');
  if (!layer) return;
  if (!REVIEW_DATA) { layer.innerHTML = ''; return; }
  const move = getActiveMove();
  const arrows = [];
  const pushArrow = (uci, color, head, width, opacity, dash = '') => {
    if (!uci || uci.length < 4) return;
    const from = sqToCoords(uci.slice(0, 2));
    const to = sqToCoords(uci.slice(2, 4));
    const dx = to.x - from.x, dy = to.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const trimEnd = 19, trimStart = 12;
    const x1 = from.x + (dx / len) * trimStart;
    const y1 = from.y + (dy / len) * trimStart;
    const x2 = to.x - (dx / len) * trimEnd;
    const y2 = to.y - (dy / len) * trimEnd;
    arrows.push(`<line class="arrow-fade" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" opacity="${opacity}" ${dash ? `stroke-dasharray="${dash}"` : ''} marker-end="url(#${head})" />`);
  };

  if (retryState && !retryState.solved) {
    // Stage 2 Hint ("Show Move") reveals the best-move destination arrow cleanly
    if (retryState.hintLevel >= 2 && retryState.bestUci) {
      pushArrow(retryState.bestUci, 'rgba(129, 182, 76, 0.94)', 'arrowHeadGreen', 15, 0.94);
    }
  } else if (pvPreview) {
    // Show upcoming continuation move arrow (blue, or gold for checkmate!)
    const nextIdx = pvPreview.stepIndex + 1;
    if (nextIdx < pvPreview.movesUci.length) {
      const nextUci = pvPreview.movesUci[nextIdx];
      const nextSan = pvPreview.movesSan[nextIdx] || '';
      const isMate = nextSan.endsWith('#');
      pushArrow(nextUci, isMate ? 'rgba(247, 198, 49, 0.96)' : 'rgba(92, 139, 176, 0.90)', isMate ? 'arrowHeadGold' : 'arrowHeadBlue', 15, 0.88);
    }
  } else if (move && hoverPvIdx !== null && move.pvu && move.pvu[hoverPvIdx]) {
    const san = (move.pv && move.pv[hoverPvIdx]) || '';
    const isMate = san.endsWith('#');
    const col = isMate ? 'rgba(247, 198, 49, 0.96)' : (hoverPvIdx % 2 === 0 ? 'rgba(129, 182, 76, 0.94)' : 'rgba(92, 139, 176, 0.92)');
    const head = isMate ? 'arrowHeadGold' : (hoverPvIdx % 2 === 0 ? 'arrowHeadGreen' : 'arrowHeadBlue');
    pushArrow(move.pvu[hoverPvIdx], col, head, 15, 0.95);
  } else if (move && showBestArrow && move.bu && move.cl !== 'book' && !move.s.endsWith('#')) {
    const playedBest = (move.bu === move.u);
    // Clean single green best-move arrow ONLY when a better move existed (zero clutter on best moves!)
    if (!playedBest) {
      pushArrow(move.bu, 'rgba(129, 182, 76, 0.92)', 'arrowHeadGreen', 15, 0.93);
    }
  }

  if (showThreats && !retryState && threatArrowsCache && threatArrowsCache.length) {
    threatArrowsCache.slice(0, 3).forEach(u => pushArrow(u, 'rgba(202, 52, 49, 0.82)', 'arrowHeadRed', 10, 0.82));
  }
  if (activeMotifOverlay && activeMotifOverlay.arrows && activeMotifOverlay.arrows.length && !(retryState && !retryState.solved)) {
    for (const ar of activeMotifOverlay.arrows) {
      if (ar.style === 'cyan') pushArrow(ar.uci, 'rgba(45, 212, 191, 0.96)', 'arrowHeadCyan', 14, 0.95);
      else if (ar.style === 'blue') pushArrow(ar.uci, 'rgba(59, 130, 246, 0.92)', 'arrowHeadBlue', 13, 0.92);
      else if (ar.style === 'danger') pushArrow(ar.uci, 'rgba(202, 52, 49, 0.92)', 'arrowHeadRed', 14, 0.92);
      else if (ar.style === 'gold') pushArrow(ar.uci, 'rgba(247, 198, 49, 0.96)', 'arrowHeadGold', 15, 0.95);
      else if (ar.style === 'best') pushArrow(ar.uci, 'rgba(129, 182, 76, 0.95)', 'arrowHeadGreen', 15, 0.95);
    }
  }
  if (userArrows.length) {
    userArrows.forEach(u => pushArrow(u, 'rgba(245, 158, 11, 0.88)', 'arrowHeadOrange', 13, 0.88));
  }
  const nextHtml = arrows.join('');
  if (nextHtml !== lastArrowsHtml) {
    lastArrowsHtml = nextHtml;
    layer.innerHTML = nextHtml;
  }
}

function renderBoard(animateLanding = false, { animateKingEnd = false, glideFromSq = null, isCapture = false } = {}) {
  initBoardGrid();
  const state = getDisplayedBoardState();
  const { board, hlFrom, hlTo, checkKingSq, badgeSq, badgeCl } = state;
  const move = getActiveMove();
  const isGameOverPos = !!(REVIEW_DATA && !pvPreview && !retryState && (
    (move && move.s.endsWith('#')) ||
    (REVIEW_DATA.moves.length > 0 && currentPly === REVIEW_DATA.moves.length && (REVIEW_DATA.headers?.Result || '*') !== '*')
  ));
  const threats = (REVIEW_DATA && showThreats && !isGameOverPos && !(retryState && !retryState.solved))
    ? computeHangingAndThreats(board, getCurrentTurnColor())
    : { hangingSquares: new Set(), threatArrows: [] };
  lastThreatArrows = threats.threatArrows;

  const flipChanged = (lastBoardFlipped !== flipped);
  lastBoardFlipped = flipped;
  const interactiveRetry = !!(retryState && !retryState.solved && !retryState.wrongPreviewUci);
  const retryLegalTargets = new Set();
  if (interactiveRetry && retryState.selectedSq && retryState.legalTargetsByFrom) {
    const tgts = retryState.legalTargetsByFrom.get(retryState.selectedSq);
    if (tgts) tgts.forEach(t => retryLegalTargets.add(t));
  }
  const wrongDestSq = (retryState && retryState.wrongPreviewUci) ? retryState.wrongPreviewUci.slice(2, 4) : null;
  const hintFromSq = (retryState && !retryState.solved && retryState.hintLevel >= 1 && retryState.bestUci)
    ? retryState.bestUci.slice(0, 2)
    : null;
  const motifOriginSqs = new Set();
  const motifTargetSqs = new Set();
  if (activeMotifOverlay && activeMotifOverlay.highlights && !(retryState && !retryState.solved)) {
    for (const h of activeMotifOverlay.highlights) {
      if (h.style === 'cyan') motifOriginSqs.add(h.sq);
      else if (h.style === 'target') motifTargetSqs.add(h.sq);
    }
  }

  let pendingAnim = null;

  for (let i = 0; i < 64; i++) {
    const slot = boardSlots[i];
    const fileIdx = flipped ? 7 - slot.col : slot.col;
    const rankNum = flipped ? slot.row + 1 : 8 - slot.row;
    const sq = String.fromCharCode(97 + fileIdx) + rankNum;
    const isLight = ((fileIdx + rankNum) % 2 === 1);

    if (flipChanged || slot.curSq !== sq) {
      slot.curSq = sq;
      slot.cell.dataset.sq = sq;
      const coordColor = isLight ? 'text-[#739552]' : 'text-[#ebecd0]';
      if (slot.rankLbl) {
        slot.rankLbl.textContent = String(rankNum);
        slot.rankLbl.className = `absolute top-0.5 left-1 text-[10px] font-bold pointer-events-none select-none ${coordColor}`;
      }
      if (slot.fileLbl) {
        slot.fileLbl.textContent = String.fromCharCode(97 + fileIdx);
        slot.fileLbl.className = `absolute bottom-0.5 right-1 text-[10px] font-bold pointer-events-none select-none ${coordColor}`;
      }
    }

    const isHl = (sq === hlFrom || sq === hlTo);
    const bgCls = isHl ? (isLight ? 'sq-hl-light' : 'sq-hl-dark') : (isLight ? 'sq-light' : 'sq-dark');
    let extra = '';
    if (sq === checkKingSq) extra += ' sq-check';
    if (wrongDestSq && sq === wrongDestSq) extra += ' sq-wrong-flash';
    else if (interactiveRetry && retryState.selectedSq === sq) extra += ' sq-sel';
    else if (hintFromSq && sq === hintFromSq) extra += ' sq-hint-from';
    else if (motifOriginSqs.has(sq)) extra += ' sq-motif-origin';
    else if (motifTargetSqs.has(sq)) extra += ' sq-motif-target';
    else if (threats.hangingSquares.has(sq)) extra += ' sq-hang';
    if (interactiveRetry && retryLegalTargets.has(sq)) {
      extra += board[sq] ? ' sq-legal-cap' : ' sq-legal-dot';
    }
    if (userHighlights.has(sq)) extra += ' sq-user-hl';
    if (interactiveRetry) extra += ' cursor-pointer sq-retry-cell';
    const nextCls = `relative w-full h-full ${bgCls}${extra}`;
    if (nextCls !== slot.curCls) {
      slot.curCls = nextCls;
      slot.cell.className = nextCls;
    }

    const pc = board[sq] || null;
    if (pc !== slot.lastPiece) {
      slot.pieceWrap.innerHTML = pc ? PIECE_SVGS[pc] : '';
      slot.lastPiece = pc;
    }

    if (wrongDestSq && sq === wrongDestSq && pc) {
      slot.pieceWrap.classList.remove('piece-land', 'piece-glide', 'piece-wrong-shake');
      slot.pieceWrap.style.transform = '';
      pendingAnim = { type: 'wrong', pieceWrap: slot.pieceWrap };
    } else if (animateLanding && sq === hlTo && pc) {
      const fromSq = glideFromSq || hlFrom;
      if (fromSq && fromSq !== sq) {
        const fromPos = sqToGridPos(fromSq);
        const toPos = sqToGridPos(sq);
        const dxPct = (fromPos.col - toPos.col) * 100;
        const dyPct = (fromPos.row - toPos.row) * 100;
        slot.pieceWrap.classList.remove('piece-land', 'piece-glide');
        slot.pieceWrap.style.transform = `translate3d(${dxPct}%, ${dyPct}%, 0)`;
        slot.pieceWrap.style.zIndex = '25';
        pendingAnim = { type: 'glide', pieceWrap: slot.pieceWrap };
      } else {
        slot.pieceWrap.classList.remove('piece-land', 'piece-glide');
        slot.pieceWrap.style.transform = '';
        pendingAnim = { type: 'land', pieceWrap: slot.pieceWrap };
      }
    } else {
      if (slot.pieceWrap.classList.contains('piece-land')) slot.pieceWrap.classList.remove('piece-land');
      if (slot.pieceWrap.classList.contains('piece-glide')) slot.pieceWrap.classList.remove('piece-glide');
      if (slot.pieceWrap.classList.contains('piece-wrong-shake')) slot.pieceWrap.classList.remove('piece-wrong-shake');
      if (slot.pieceWrap.style.transform) slot.pieceWrap.style.transform = '';
      if (slot.pieceWrap.style.zIndex) slot.pieceWrap.style.zIndex = '';
    }

    const badgeKey = (badgeSq === sq && badgeCl && CLASS_META[badgeCl]) ? badgeCl : '';
    if (badgeKey !== slot.curBadgeKey) {
      slot.curBadgeKey = badgeKey;
      if (badgeKey) {
        const cm = CLASS_META[badgeKey];
        slot.badgeWrap.style.background = cm.bg || cm.color;
        slot.badgeWrap.style.color = cm.text;
        slot.badgeWrap.innerHTML = classSymbolHtml(cm);
        slot.badgeWrap.classList.remove('hidden');
        slot.badgeWrap.classList.add('flex');
      } else {
        slot.badgeWrap.classList.add('hidden');
        slot.badgeWrap.classList.remove('flex');
      }
    }
  }

  // Trigger single piece transition AFTER all 64 DOM writes complete (eliminates interleaved layout thrashing!)
  if (pendingAnim) {
    const pw = pendingAnim.pieceWrap;
    void pw.offsetWidth;
    if (pendingAnim.type === 'glide') {
      pw.classList.add('piece-glide');
      pw.style.transform = 'translate3d(0, 0, 0)';
      setTimeout(() => { pw.style.zIndex = ''; }, 160);
    } else if (pendingAnim.type === 'wrong') {
      pw.classList.add('piece-wrong-shake');
    } else {
      pw.classList.add('piece-land');
    }
  }

  renderArrows(threats.threatArrows);
  renderPlayerBars(board);
  renderKingEndEffects(board, animateKingEnd);
}

function renderPlayerBars(board) {
  if (!REVIEW_DATA) {
    const emptyBar = (color) => `
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-4 h-4 rounded-sm shrink-0 border border-[var(--border)] ${color === 'w' ? 'bg-[#f4f4f2]' : 'bg-[#252422]'}"></span>
        <span class="text-xs font-bold text-[var(--muted-foreground)]">${color === 'w' ? 'White' : 'Black'}</span>
      </div>`;
    const topColor = flipped ? 'w' : 'b';
    const botColor = flipped ? 'b' : 'w';
    lastTopBarHtml = '';
    lastBotBarHtml = '';
    document.getElementById('topPlayerBar').innerHTML = emptyBar(topColor);
    document.getElementById('bottomPlayerBar').innerHTML = emptyBar(botColor);
    return;
  }
  const mat = getMaterialInfo(board);
  const clocks = CLOCKS_AT_PLY[currentPly] || CLOCKS_AT_PLY[0];
  const turn = getCurrentTurnColor();
  const isEndOfGame = (!pvPreview && !retryState && REVIEW_DATA.moves.length > 0 && currentPly === REVIEW_DATA.moves.length);
  const res = REVIEW_DATA.headers?.Result || '*';
  const outcomeInfo = isEndOfGame ? parseGameOutcome(REVIEW_DATA, USER_COLOR) : null;

  const buildBar = (color) => {
    const p = color === 'w' ? REVIEW_DATA.white : REVIEW_DATA.black;
    const isUser = color === USER_COLOR;
    const caps = color === 'w' ? mat.capByWhite : mat.capByBlack;
    const adv = color === 'w' ? mat.diff : -mat.diff;
    const clkRaw = clocks[color] || '';
    const clkShort = clkRaw ? clkRaw.replace(/^0:/, '') : '';
    const activeTurn = turn === color && !isEndOfGame;

    let resultBadge = '';
    if (isEndOfGame && res !== '*' && outcomeInfo && outcomeInfo.outcome !== 'none') {
      const sideWon = (color === 'w' && res === '1-0') || (color === 'b' && res === '0-1');
      const isDraw = res === '1/2-1/2';
      if (sideWon) {
        resultBadge = `<span class="px-1.5 py-0.5 rounded bg-[#81b64c] text-[#111] text-[10px] font-extrabold shrink-0">${outcomeInfo.badgeWinner}</span>`;
      } else if (isDraw) {
        resultBadge = `<span class="px-1.5 py-0.5 rounded bg-[var(--content)] text-[var(--muted-foreground)] text-[10px] font-bold shrink-0">${outcomeInfo.badgeWinner}</span>`;
      } else {
        resultBadge = `<span class="px-1.5 py-0.5 rounded bg-[var(--content)] text-[var(--muted-foreground)] text-[10px] font-bold shrink-0">${outcomeInfo.badgeLoser}</span>`;
      }
    }

    const roleBadge = isUser
      ? `<span class="px-1.5 py-0.5 rounded bg-[#81b64c]/20 text-[#81b64c] border border-[#81b64c]/45 text-[10px] font-extrabold leading-none shrink-0">YOU</span>`
      : (USER_COLOR === 'none'
        ? `<span class="hidden sm:inline-block px-1.5 py-0.5 rounded bg-[var(--content)] text-[var(--muted-foreground)] border border-[var(--border)] text-[10px] font-bold leading-none shrink-0">${color === 'w' ? 'WHITE' : 'BLACK'}</span>`
        : '');

    const capTrayHtml = renderCapturedTrayHtml(caps, adv);

    return `
      <div class="flex items-center gap-1.5 min-w-[104px] flex-1 overflow-hidden">
        <span class="w-3.5 h-3.5 rounded-sm shrink-0 border border-[var(--border)] ${color === 'w' ? 'bg-[#f4f4f2]' : 'bg-[#252422]'}"></span>
        <span class="text-xs font-bold truncate">${escapeHtml(p.name)}</span>
        ${roleBadge}
        ${p.elo && p.elo !== '—' ? `<span class="hidden sm:inline text-xs text-[var(--muted-foreground)] tabular-nums shrink-0">(${escapeHtml(p.elo)})</span>` : ''}
        ${resultBadge}
      </div>
      <div class="flex items-center gap-1.5 min-w-0 max-w-[54%] justify-end shrink-0">
        ${capTrayHtml}
        ${clkShort ? `<div class="px-1.5 sm:px-2 py-0.5 rounded font-mono text-[11px] sm:text-xs font-bold tabular-nums shrink-0 border ${activeTurn ? 'bg-[#81b64c]/20 text-[#81b64c] border-[#81b64c]/45' : 'bg-[var(--content)] text-[var(--muted-foreground)] border-[var(--border)]'}">${clkShort}</div>` : ''}
      </div>`;
  };

  const topColor = flipped ? 'w' : 'b';
  const botColor = flipped ? 'b' : 'w';
  const nextTop = buildBar(topColor);
  const nextBot = buildBar(botColor);
  if (nextTop !== lastTopBarHtml) {
    lastTopBarHtml = nextTop;
    document.getElementById('topPlayerBar').innerHTML = nextTop;
  }
  if (nextBot !== lastBotBarHtml) {
    lastBotBarHtml = nextBot;
    document.getElementById('bottomPlayerBar').innerHTML = nextBot;
  }
}

function formatCompactEval(evalStr) {
  if (!evalStr) return '0.0';
  if (evalStr.startsWith('#')) return '#';
  if (evalStr.includes('M')) return evalStr.replace(/^[+-]/, '');
  const n = Math.abs(parseFloat(evalStr));
  return Number.isNaN(n) ? evalStr.replace(/^[+-]/, '') : n.toFixed(1);
}

function renderEvalBar() {
  const move = REVIEW_DATA ? getActiveMove() : null;
  const wp = REVIEW_DATA ? (move ? move.wp : REVIEW_DATA.start_eval.win_pct_white) : 50;
  const ev = REVIEW_DATA ? (move ? move.ea : REVIEW_DATA.start_eval.str) : '+0.00';
  const isMateFinal = ev.startsWith('#');
  const pct = isMateFinal ? (ev === '#1-0' ? 100 : 0) : Math.max(4, Math.min(96, wp));
  const compact = formatCompactEval(ev);

  const fillDesk = document.getElementById('evalFillDesktop');
  const topTxt = document.getElementById('evalTopText');
  const botTxt = document.getElementById('evalBottomText');
  const fillMob = document.getElementById('evalFillMobile');
  const lblMob = document.getElementById('evalLabelMobile');

  const whiteOnBottom = !flipped;
  if (whiteOnBottom) {
    fillDesk.style.bottom = '0'; fillDesk.style.top = 'auto';
    fillDesk.style.height = `${pct}%`;
    topTxt.textContent = wp < 50 ? compact : '';
    botTxt.textContent = wp >= 50 ? compact : '';
    topTxt.style.color = '#f4f4f2';
    botTxt.style.color = '#1f1d1b';
  } else {
    fillDesk.style.top = '0'; fillDesk.style.bottom = 'auto';
    fillDesk.style.height = `${pct}%`;
    topTxt.textContent = wp >= 50 ? compact : '';
    botTxt.textContent = wp < 50 ? compact : '';
    topTxt.style.color = '#1f1d1b';
    botTxt.style.color = '#f4f4f2';
  }

  fillMob.style.width = `${pct}%`;
  lblMob.textContent = ev;
}

// ---------- Coach Card, Emotion, Voice & Show Moves ----------
function refreshAvatarEmotion(overrideChoice = null) {
  const prevWinPct = REVIEW_DATA
    ? (currentPly <= 1 ? REVIEW_DATA.start_eval.win_pct_white : REVIEW_DATA.moves[currentPly - 2]?.wp ?? 50)
    : 50;
  const choice = overrideChoice || avatarCtrl.chooseEmotion({
    move: getActiveMove(),
    prevWinPct,
    gameContext: CACHED_GAME_CONTEXT,
    userColor: USER_COLOR,
    retryState,
    pvPreview,
    currentPly,
    totalPlies: REVIEW_DATA ? REVIEW_DATA.moves.length : 0,
    result: REVIEW_DATA?.headers?.Result || '*'
  });
  avatarCtrl.apply(choice);
  return choice.key;
}

function getCurrentSpokenText() {
  if (!REVIEW_DATA) return '';
  const move = getActiveMove();
  // Never spoil the best move if Speak/R is pressed during an active Retry Drill!
  if (retryState) {
    if (retryState.lastSpoken || retryState.lastFeedback) return retryState.lastSpoken || retryState.lastFeedback;
    if (move && !retryState.solved) {
      return `Find ${move.c === 'w' ? 'White' : 'Black'}'s strongest move on the board.`;
    }
  }
  if (pvPreview && move) {
    return buildPvStepText(move, pvPreview.stepIndex, USER_COLOR);
  }
  return (COACH_BUNDLE.scripts && COACH_BUNDLE.scripts[String(currentPly)]) || (move ? move.note : '');
}

function speakCurrentContext(delayMs = 0, onDone = null) {
  const txt = getCurrentSpokenText();
  if (!txt) { if (onDone) onDone(); return; }
  voiceEngine.speak(txt, {
    delayMs,
    emotionKey: avatarCtrl.currentEmotionKey,
    onDone
  });
}

const TIP_ICON_SVG = '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0 text-[#f6c42d] mt-[1px]" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h4M6.8 14h2.4M8 2a4.2 4.2 0 0 0-2.5 7.6c.5.4.8 1 .8 1.6V12h3.4v-.8c0-.6.3-1.2.8-1.6A4.2 4.2 0 0 0 8 2z"/></svg>';

function clearMotifOverlay(shouldRender = false) {
  const had = !!activeMotifOverlay;
  activeMotifOverlay = null;
  document.querySelectorAll('#coachText .coach-tok-active').forEach(el => el.classList.remove('coach-tok-active'));
  const pill = document.getElementById('coachMotifPill');
  if (pill) pill.classList.remove('ring-2', 'ring-[#2dd4bf]');
  if (shouldRender && had) renderBoard(false);
}

function buildOverlayForToken(tokEl, move) {
  if (!tokEl || !move) return null;
  const kind = tokEl.dataset.tok || '';
  const uci = tokEl.dataset.uci || '';
  const sq = tokEl.dataset.sq || '';
  const insVis = move.insight && move.insight.visuals ? move.insight.visuals : null;

  if (kind === 'motif' || kind === 'refute') {
    if (insVis && (insVis.arrows?.length || insVis.highlights?.length)) {
      return { arrows: insVis.arrows || [], highlights: insVis.highlights || [] };
    }
    if (uci && uci.length >= 4) {
      return { arrows: [{ uci, style: 'danger' }], highlights: [{ sq: uci.slice(2, 4), style: 'target' }] };
    }
  } else if (kind === 'best') {
    const bu = uci || move.bu || '';
    if (bu && bu.length >= 4) {
      const arrows = [{ uci: bu, style: 'best' }];
      const highlights = [{ sq: bu.slice(2, 4), style: 'cyan' }];
      // If the best move itself creates a fork/pin/discovery (missed_fork etc.), include its target rays too!
      if (insVis && move.insight && ['missed_fork', 'missed_discovered', 'missed_pin'].includes(move.insight.motifKey)) {
        return { arrows: insVis.arrows || arrows, highlights: insVis.highlights || highlights };
      }
      return { arrows, highlights };
    }
  } else if (kind === 'sq' && sq) {
    return { arrows: [], highlights: [{ sq, style: 'target' }] };
  }
  return null;
}

function setCoachBubble({ html = null, text = null, tip = '', borderColor = '' } = {}) {
  const wrap = document.getElementById('coachBubbleWrap');
  const textEl = document.getElementById('coachText');
  const tipEl = document.getElementById('coachTip');
  if (wrap) wrap.style.borderColor = borderColor;
  if (textEl) {
    const nextKey = html !== null ? `h:${html}` : (text !== null ? `t:${text}` : '');
    if (nextKey && textEl.dataset.bubbleKey !== nextKey) {
      textEl.dataset.bubbleKey = nextKey;
      if (html !== null) textEl.innerHTML = html;
      else textEl.textContent = text;
      textEl.classList.remove('coach-text-in');
      void textEl.offsetWidth;
      textEl.classList.add('coach-text-in');
    }
  }
  if (tipEl) {
    if (tip) {
      const tipHtml = `${TIP_ICON_SVG}<span>${escapeHtml(tip)}</span>`;
      if (tipEl.innerHTML !== tipHtml) tipEl.innerHTML = tipHtml;
      tipEl.classList.remove('hidden');
    } else {
      tipEl.innerHTML = '';
      tipEl.classList.add('hidden');
    }
  }
}

function renderMotifPill(move, hidden = false) {
  const pill = document.getElementById('coachMotifPill');
  if (!pill) return;
  const ins = (!hidden && move && move.insight && move.insight.motifLabel) ? move.insight : null;
  if (!ins) {
    pill.classList.add('hidden');
    pill.textContent = '';
    return;
  }
  const hasVis = !!(ins.visuals && ((ins.visuals.arrows && ins.visuals.arrows.length) || (ins.visuals.highlights && ins.visuals.highlights.length)));
  const toneKey = ['good', 'warn', 'danger', 'info'].includes(ins.motifTone) ? ins.motifTone : 'info';

  pill.className = `inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold leading-none border transition whitespace-nowrap motif-pill-${toneKey} ${hasVis ? 'cursor-pointer hover:brightness-110' : 'cursor-default'}`;
  pill.innerHTML = hasVis
    ? `<span>${escapeHtml(ins.motifLabel)}</span><span class="opacity-75 text-[9px]">↗</span>`
    : `<span>${escapeHtml(ins.motifLabel)}</span>`;
  pill.title = hasVis ? 'Click to highlight this pattern on the board' : ins.motifLabel;
  if (activeMotifOverlay && activeMotifOverlay.locked && activeMotifOverlay.key === 'pill') {
    pill.classList.add('ring-2', 'ring-[#2dd4bf]');
  }
}

function syncPvControlsUi() {
  const move = getActiveMove();
  const btnPreview = document.getElementById('btnPreviewLine');
  const pvCtrl = document.getElementById('pvRightControls');
  const btnPrev = document.getElementById('btnPvPrevRight');
  const btnNext = document.getElementById('btnPvNextRight');
  const btnAuto = document.getElementById('btnPvAutoRight');
  const counter = document.getElementById('pvStepCounterRight');
  const lblEl = document.getElementById('bestLineLabel');
  const bestInline = document.getElementById('bestLineInline');
  const maskSpoiler = !!(retryState && !retryState.solved);

  if (!move || maskSpoiler) {
    if (pvCtrl) pvCtrl.classList.add('hidden');
    return;
  }

  const playedBest = (move.bu === move.u) || move.s.endsWith('#');
  const hasPvLine = !move.s.endsWith('#') && move.pv && move.pv.length > (playedBest ? 1 : 0) && move.cl !== 'book';

  if (pvPreview && hasPvLine) {
    btnPreview.classList.add('hidden');
    pvCtrl.classList.remove('hidden');
    const total = pvPreview.movesUci.length - pvPreview.minStep;
    const cur = (pvPreview.stepIndex - pvPreview.minStep) + 1;
    counter.textContent = `${cur}/${total}`;
    btnPrev.disabled = (pvPreview.stepIndex <= pvPreview.minStep);
    btnNext.disabled = (pvPreview.stepIndex >= pvPreview.movesUci.length - 1);
    btnAuto.classList.toggle('hidden', total <= 1);
    btnAuto.innerHTML = pvAutoRunning ? UI_ICONS.pause : 'Auto';
    btnAuto.title = pvAutoRunning ? 'Pause auto-play (Space)' : 'Voice-synced auto-play line (Space)';

    const stepTxt = buildPvStepText(move, pvPreview.stepIndex, USER_COLOR);
    if (stepTxt) setCoachBubble({ text: stepTxt, tip: '', borderColor: 'rgba(129, 182, 76, 0.65)' });
    renderMotifPill(move, true);

    lblEl.textContent = 'LINE';
    lblEl.className = 'px-1.5 py-0.5 rounded bg-[#81b64c] text-[#111] font-extrabold text-[10px] shrink-0 mr-0.5';
  } else {
    pvCtrl.classList.add('hidden');
    btnPreview.classList.toggle('hidden', !hasPvLine);
    if (retryState && retryState.solved && retryState.lastFeedback) {
      setCoachBubble({ text: retryState.lastFeedback, tip: '', borderColor: 'rgba(129, 182, 76, 0.65)' });
    } else {
      const vis = COACH_BUNDLE.visuals && COACH_BUNDLE.visuals[String(move.p)];
      if (vis && vis.html) {
        setCoachBubble({ html: vis.html, tip: vis.tip || '', borderColor: '' });
      } else {
        setCoachBubble({ text: (COACH_BUNDLE.scripts && COACH_BUNDLE.scripts[String(move.p)]) || move.note, tip: '', borderColor: '' });
      }
    }
    renderMotifPill(move, false);
    lblEl.textContent = playedBest ? 'Next:' : 'Best:';
    lblEl.className = 'font-semibold text-[#81b64c] shrink-0 mr-0.5';
  }

  document.querySelectorAll('#bestLineMoves .pv-token').forEach(tok => {
    const idx = parseInt(tok.dataset.pvIdx, 10);
    const active = !!(pvPreview && pvPreview.stepIndex === idx);
    tok.className = `pv-token px-1.5 py-0.5 rounded transition cursor-pointer ${
      active ? 'bg-[#81b64c] text-[#111] font-bold' : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--border)]/60'
    }`;
    if (active && bestInline) {
      const left = tok.offsetLeft - bestInline.offsetLeft;
      if (left < bestInline.scrollLeft || left + tok.offsetWidth > bestInline.scrollLeft + bestInline.clientWidth) {
        bestInline.scrollLeft = Math.max(0, left - 44);
      }
    }
  });
  refreshAvatarEmotion();
}

function renderCoachCard() {
  if (!REVIEW_DATA) return;
  const move = getActiveMove();
  const badge = document.getElementById('coachBadge');
  const title = document.getElementById('coachTitle');
  const meta = document.getElementById('coachMeta');
  const evalPill = document.getElementById('coachEvalPill');
  const bestInline = document.getElementById('bestLineInline');
  const bestMoves = document.getElementById('bestLineMoves');
  const btnPreview = document.getElementById('btnPreviewLine');
  const btnRetry = document.getElementById('btnRetry');
  const pvCtrl = document.getElementById('pvRightControls');

  if (!move) {
    lastRenderedCoachPly = 0;
    badge.style.background = CLASS_META.best.bg;
    badge.style.color = CLASS_META.best.text;
    badge.innerHTML = classSymbolHtml(CLASS_META.best);
    title.textContent = 'Match Overview · Press → to begin';
    meta.textContent = `${REVIEW_DATA.opening.eco} · ${REVIEW_DATA.opening.name}`;
    evalPill.textContent = REVIEW_DATA.start_eval.str;
    const ov = COACH_BUNDLE.visuals && COACH_BUNDLE.visuals['0'];
    setCoachBubble({
      html: ov && ov.html ? ov.html : escapeHtml((COACH_BUNDLE.scripts && COACH_BUNDLE.scripts['0']) || 'Welcome to the game review.'),
      tip: ov ? (ov.tip || '') : '',
      borderColor: ''
    });
    renderMotifPill(null, true);
    bestInline.classList.add('hidden');
    btnPreview.classList.add('hidden');
    pvCtrl.classList.add('hidden');
    btnRetry.classList.add('hidden');
    refreshAvatarEmotion();
    updateKeyMomentHighlight();
    return;
  }

  const cm = CLASS_META[move.cl] || CLASS_META.good;
  const moveStr = `${move.n}${move.c === 'w' ? '.' : '...'} ${move.s}`;
  badge.style.background = cm.bg || cm.color;
  badge.style.color = cm.text;
  badge.innerHTML = classSymbolHtml(cm);

  const article = ['inaccuracy', 'excellent'].includes(move.cl) ? 'an' : 'a';
  const nounSuffix = ['brilliant', 'great', 'best', 'excellent', 'good'].includes(move.cl) ? ' move' : '';
  title.textContent = move.s.endsWith('#')
    ? `${moveStr} · Checkmate!`
    : (move.cl === 'book' ? `${moveStr} · Book` : `${moveStr} is ${article} ${cm.label.toLowerCase()}${nounSuffix}`);
  const player = move.c === 'w' ? REVIEW_DATA.white.name : REVIEW_DATA.black.name;
  meta.textContent = `${player}${move.ts ? ` · ${move.ts}s` : ''}${move.d ? ` · SF 19 d${move.d}` : ''}`;
  evalPill.textContent = `${move.eb} → ${move.ea}`;

  const maskSpoiler = !!(retryState && !retryState.solved);
  if (maskSpoiler) {
    lastRenderedCoachPly = null;
    title.textContent = retryState.fromThinkFirst
      ? `Think First · Move ${move.n}`
      : `Retry Drill · Move ${move.n}`;
    evalPill.textContent = move.eb;
    setCoachBubble({
      text: retryState.lastFeedback
        || `Your turn! Find ${move.c === 'w' ? 'White' : 'Black'}'s strongest move on the board: click or drag a piece.`,
      tip: '',
      borderColor: (retryState.wrongCount || 0) >= 3 ? 'rgba(202, 52, 49, 0.55)' : 'rgba(27, 172, 166, 0.55)'
    });
    renderMotifPill(null, true);
    bestInline.classList.add('hidden');
    btnPreview.classList.add('hidden');
    pvCtrl.classList.add('hidden');
    btnRetry.classList.add('hidden');
    refreshAvatarEmotion();
    updateKeyMomentHighlight();
    return;
  }

  if (retryState && retryState.solved && retryState.lastFeedback) {
    setCoachBubble({ text: retryState.lastFeedback, tip: '', borderColor: 'rgba(129, 182, 76, 0.65)' });
  } else {
    const vis = COACH_BUNDLE.visuals && COACH_BUNDLE.visuals[String(move.p)];
    if (vis && vis.html) {
      setCoachBubble({ html: vis.html, tip: vis.tip || '', borderColor: '' });
    } else {
      setCoachBubble({ text: (COACH_BUNDLE.scripts && COACH_BUNDLE.scripts[String(move.p)]) || move.note, tip: '', borderColor: '' });
    }
  }
  renderMotifPill(move, false);

  const playedBest = (move.bu === move.u) || move.s.endsWith('#');
  const hasPvLine = !move.s.endsWith('#') && move.pv && move.pv.length > (playedBest ? 1 : 0) && move.cl !== 'book';
  const isRetryable = ['mistake', 'miss', 'blunder'].includes(move.cl);
  btnRetry.classList.toggle('hidden', !isRetryable);
  btnRetry.innerHTML = solvedDrills.has(move.p) ? `${UI_ICONS.check}<span>Retry</span>` : `${UI_ICONS.retry}<span>Retry</span>`;

  if (hasPvLine) {
    bestInline.classList.remove('hidden');
    if (lastRenderedCoachPly !== move.p) {
      const isWhite = (move.c === 'w');
      const startTok = playedBest ? 1 : 0;
      bestMoves.innerHTML = move.pv.map((san, idx) => {
        if (idx < startTok) return '';
        const curIsWhite = isWhite ? (idx % 2 === 0) : (idx % 2 === 1);
        const mNum = move.n + Math.floor(((isWhite ? 0 : 1) + idx) / 2);
        const prefix = curIsWhite ? `${mNum}. ` : (idx === startTok ? `${mNum}... ` : '');
        return `<button data-pv-idx="${idx}" title="Click to jump to this move · Hover to preview arrow" type="button" class="pv-token px-1.5 py-0.5 rounded transition cursor-pointer text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--border)]/60">${prefix}${san}</button>`;
      }).join('');
      lastRenderedCoachPly = move.p;
    }
  } else {
    bestInline.classList.add('hidden');
    lastRenderedCoachPly = move.p;
  }
  syncPvControlsUi();
  updateKeyMomentHighlight();
}

function updateKeyMomentHighlight() {
  if (lastActiveKmEl) {
    lastActiveKmEl.classList.remove('ring-2', 'ring-[var(--primary)]');
    lastActiveKmEl = null;
  }
  const ch = kmChipsByPly.get(currentPly);
  if (ch) {
    ch.classList.add('ring-2', 'ring-[var(--primary)]');
    lastActiveKmEl = ch;
    const bar = document.getElementById('keyMomentsBar');
    if (bar) {
      const left = ch.offsetLeft - bar.offsetLeft;
      if (left < bar.scrollLeft || left + ch.offsetWidth > bar.scrollLeft + bar.clientWidth) {
        bar.scrollLeft = Math.max(0, left - 48);
      }
    }
  }
}

// ---------- Dual Collapsible Graph ----------
const xOfPly = (ply) => REVIEW_DATA && REVIEW_DATA.moves.length ? (ply / REVIEW_DATA.moves.length) * GRAPH_W : 0;
const yOfWp = (wp) => GRAPH_H - (wp / 100) * GRAPH_H;

function setChartOpen(open) {
  chartOpen = !!open;
  document.getElementById('evalGraphCollapse')?.classList.toggle('chart-open', chartOpen);
  document.getElementById('chartChevron')?.classList.toggle('open', chartOpen);
  document.getElementById('coachCardWrap')?.classList.toggle('coach-compact', chartOpen);
  const readout = document.getElementById('graphHoverReadout');
  if (readout) readout.textContent = chartOpen ? 'Click or hover to scrub' : 'Click Charts to open';
  updateGraphModeButtons();
}

function updateGraphModeButtons() {
  const btnEval = document.getElementById('btnGraphEval');
  const btnTime = document.getElementById('btnGraphTime');
  if (!btnEval || !btnTime) return;
  btnEval.className = (chartOpen && graphMode === 'eval')
    ? 'px-1.5 py-0.5 rounded text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)] cursor-pointer transition'
    : 'px-1.5 py-0.5 rounded text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer transition';
  btnTime.className = (chartOpen && graphMode === 'time')
    ? 'px-1.5 py-0.5 rounded text-xs font-bold bg-[var(--primary)] text-[var(--primary-foreground)] cursor-pointer transition'
    : 'px-1.5 py-0.5 rounded text-xs font-bold text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer transition';
}

function buildGraphSvg() {
  const wrap = document.getElementById('evalGraphWrap');
  updateGraphModeButtons();
  if (!REVIEW_DATA) {
    if (wrap) {
      wrap.innerHTML = `
        <svg viewBox="0 0 ${GRAPH_W} ${GRAPH_H}" preserveAspectRatio="none" class="w-full h-[58px] block">
          <rect x="0" y="0" width="${GRAPH_W}" height="${GRAPH_H}" fill="#23211f" />
          <line x1="0" y1="${GRAPH_H / 2}" x2="${GRAPH_W}" y2="${GRAPH_H / 2}" stroke="#666" stroke-dasharray="3,3" stroke-width="0.9" opacity="0.7" />
        </svg>`;
    }
    return;
  }

  if (graphMode === 'eval') {
    const pts = [{ ply: 0, wp: REVIEW_DATA.start_eval.win_pct_white }];
    REVIEW_DATA.moves.forEach(m => pts.push({ ply: m.p, wp: m.wp, cl: m.cl }));
    const lineCoords = pts.map(p => `${xOfPly(p.ply).toFixed(1)},${yOfWp(p.wp).toFixed(1)}`).join(' ');
    const whiteArea = `0,${GRAPH_H} ${lineCoords} ${GRAPH_W},${GRAPH_H}`;
    const dots = REVIEW_DATA.moves
      .filter(m => ['blunder', 'miss', 'great', 'brilliant'].includes(m.cl))
      .map(m => `<circle cx="${xOfPly(m.p).toFixed(1)}" cy="${yOfWp(m.wp).toFixed(1)}" r="3.0" fill="${CLASS_META[m.cl].color}" stroke="#1c1b19" stroke-width="0.9" />`)
      .join('');

    wrap.innerHTML = `
      <svg id="evalGraphSvg" viewBox="0 0 ${GRAPH_W} ${GRAPH_H}" preserveAspectRatio="none" class="w-full h-[58px] block">
        <rect x="0" y="0" width="${GRAPH_W}" height="${GRAPH_H}" fill="#2b2927" />
        <polygon points="${whiteArea}" fill="#ecece8" />
        <line x1="0" y1="${GRAPH_H/2}" x2="${GRAPH_W}" y2="${GRAPH_H/2}" stroke="#888" stroke-dasharray="3,3" stroke-width="0.8" opacity="0.7" />
        <polyline points="${lineCoords}" fill="none" stroke="#81b64c" stroke-width="1.6" />
        ${dots}
        <line id="hoverGuide" x1="-10" y1="0" x2="-10" y2="${GRAPH_H}" stroke="#ffffff" stroke-width="1" opacity="0.45" />
        <line id="playheadLine" x1="0" y1="0" x2="0" y2="${GRAPH_H}" stroke="#f7c631" stroke-width="2" />
        <circle id="playheadDot" cx="0" cy="${GRAPH_H/2}" r="4.2" fill="#f7c631" stroke="#1a1918" stroke-width="1.2" />
      </svg>`;
  } else {
    const barW = Math.max(4, (GRAPH_W / Math.max(1, REVIEW_DATA.moves.length)) - 2.5);
    const mid = GRAPH_H / 2;
    const bars = REVIEW_DATA.moves.map(m => {
      const h = Math.max(2, ((m.ts || 0.2) / MAX_MOVE_TIME) * (mid - 4));
      const x = xOfPly(m.p) - barW / 2;
      const y = m.c === 'w' ? (mid - h) : mid;
      const fill = ['blunder', 'miss', 'mistake'].includes(m.cl) ? CLASS_META[m.cl].color : (m.c === 'w' ? '#ecece8' : '#7a7772');
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="1" fill="${fill}" opacity="0.92" />`;
    }).join('');

    wrap.innerHTML = `
      <svg id="evalGraphSvg" viewBox="0 0 ${GRAPH_W} ${GRAPH_H}" preserveAspectRatio="none" class="w-full h-[58px] block">
        <rect x="0" y="0" width="${GRAPH_W}" height="${GRAPH_H}" fill="#23211f" />
        <line x1="0" y1="${mid}" x2="${GRAPH_W}" y2="${mid}" stroke="#666" stroke-width="0.8" />
        ${bars}
        <line id="hoverGuide" x1="-10" y1="0" x2="-10" y2="${GRAPH_H}" stroke="#ffffff" stroke-width="1" opacity="0.45" />
        <line id="playheadLine" x1="0" y1="0" x2="0" y2="${GRAPH_H}" stroke="#f7c631" stroke-width="2" />
        <circle id="playheadDot" cx="0" cy="${mid}" r="3.5" fill="#f7c631" stroke="#1a1918" stroke-width="1.2" />
      </svg>`;
  }

  const svg = document.getElementById('evalGraphSvg');
  const guide = document.getElementById('hoverGuide');
  const readout = document.getElementById('graphHoverReadout');
  svg.style.touchAction = 'none';
  const plyFromEvent = (ev) => {
    const rect = svg.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
    return Math.round(frac * REVIEW_DATA.moves.length);
  };
  let lastHoverPly = -1;
  let scrubbing = false;
  const updateHoverUi = (p) => {
    if (p === lastHoverPly) return;
    lastHoverPly = p;
    guide.setAttribute('x1', xOfPly(p)); guide.setAttribute('x2', xOfPly(p));
    if (p === 0) readout.textContent = `Start (${REVIEW_DATA.start_eval.str})`;
    else {
      const m = REVIEW_DATA.moves[p - 1];
      readout.textContent = graphMode === 'eval'
        ? `${m.n}${m.c === 'w' ? '.' : '...'}${m.s} · ${m.ea} (${CLASS_META[m.cl].label})`
        : `${m.n}${m.c === 'w' ? '.' : '...'}${m.s} · ${m.ts ? `${m.ts}s` : 'no clock data'}`;
    }
  };
  svg.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 && ev.pointerType === 'mouse') return;
    scrubbing = true;
    try { svg.setPointerCapture(ev.pointerId); } catch (e) {}
    const p = plyFromEvent(ev);
    updateHoverUi(p);
    goToPly(p);
  });
  svg.addEventListener('pointermove', (ev) => {
    const p = plyFromEvent(ev);
    updateHoverUi(p);
    if (scrubbing && p !== currentPly) goToPly(p, true, false, false);
  });
  const endScrub = (ev) => {
    if (!scrubbing) return;
    scrubbing = false;
    try { svg.releasePointerCapture(ev.pointerId); } catch (e) {}
  };
  svg.addEventListener('pointerup', endScrub);
  svg.addEventListener('pointercancel', endScrub);
  svg.addEventListener('pointerleave', () => {
    if (scrubbing) return;
    lastHoverPly = -1;
    guide.setAttribute('x1', -10); guide.setAttribute('x2', -10);
    readout.textContent = chartOpen ? 'Click or hover to scrub' : 'Click Charts to open';
  });
  updateGraphPlayhead();
}

function updateGraphPlayhead() {
  if (!REVIEW_DATA) return;
  const line = document.getElementById('playheadLine');
  const dot = document.getElementById('playheadDot');
  if (!line || !dot) return;
  const cx = xOfPly(currentPly).toFixed(1);
  line.setAttribute('x1', cx); line.setAttribute('x2', cx);
  dot.setAttribute('cx', cx);
  if (graphMode === 'eval') {
    const wp = currentPly === 0 ? REVIEW_DATA.start_eval.win_pct_white : REVIEW_DATA.moves[currentPly - 1].wp;
    dot.setAttribute('cy', yOfWp(wp).toFixed(1));
  } else {
    const mid = GRAPH_H / 2;
    if (currentPly === 0) dot.setAttribute('cy', mid);
    else {
      const m = REVIEW_DATA.moves[currentPly - 1];
      const h = Math.max(2, ((m.ts || 0.2) / MAX_MOVE_TIME) * (mid - 4));
      dot.setAttribute('cy', (m.c === 'w' ? mid - h : mid + h).toFixed(1));
    }
  }
}

// ---------- Summary & Move List ----------
function updateDrillBadge() {
  const btn = document.getElementById('btnDrillMode');
  if (!btn) return;
  const done = solvedDrills.size, total = DRILL_PLIES.length;
  btn.innerHTML = `${UI_ICONS.drill}<span>${done}/${total}</span>`;
  btn.title = total > 0
    ? (USER_COLOR === 'none'
      ? `Practice solving all ${total} key mistake${total === 1 ? '' : 's'} & miss${total === 1 ? '' : 'es'} in this game`
      : `Practice fixing your ${total} mistake${total === 1 ? '' : 's'}/miss${total === 1 ? '' : 'es'}`)
    : 'Zero mistakes to drill in this game!';
  btn.className = (done === total && total > 0)
    ? 'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-bold bg-[#81b64c]/20 text-[#81b64c] border border-[#81b64c]/50 cursor-pointer tabular-nums'
    : 'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold bg-[#1baca6]/15 text-[#1baca6] border border-[#1baca6]/35 hover:bg-[#1baca6]/25 transition cursor-pointer tabular-nums';
}

function setLeftTab(tabName) {
  leftTab = tabName === 'insights' ? 'insights' : 'summary';
  document.querySelectorAll('.left-tab-btn').forEach(btn => {
    const active = btn.dataset.leftTab === leftTab;
    btn.className = active
      ? 'left-tab-btn inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] cursor-pointer transition'
      : 'left-tab-btn inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold bg-[var(--content)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer transition';
  });
  document.getElementById('panelSummary')?.classList.toggle('hidden', leftTab !== 'summary');
  document.getElementById('panelInsights')?.classList.toggle('hidden', leftTab !== 'insights');
  const dotEl = document.getElementById('insightsLeakDot');
  if (dotEl && REVIEW_DATA?.insights) {
    dotEl.classList.toggle('hidden', leftTab === 'insights' || REVIEW_DATA.insights.buckets.length === 0);
  }
}

function renderInsightsPanel() {
  const wrap = document.getElementById('panelInsights');
  const acplEl = document.getElementById('acplReadout');
  const dotEl = document.getElementById('insightsLeakDot');
  if (!wrap) return;

  if (!REVIEW_DATA || !REVIEW_DATA.insights) {
    if (acplEl) acplEl.textContent = '';
    if (dotEl) dotEl.classList.add('hidden');
    wrap.innerHTML = '<div class="text-xs text-[var(--muted-foreground)] py-8 text-center">Load a game to view ACPL, phase precision bars, error diagnosis, and personalized study focus.</div>';
    return;
  }

  const ins = REVIEW_DATA.insights;
  if (acplEl) {
    acplEl.textContent = `ACPL ${ins.wAcpl} / ${ins.bAcpl}`;
    acplEl.title = `Average Centipawn Loss: White ${ins.wAcpl} · Black ${ins.bAcpl} (lower is sharper)`;
  }
  if (dotEl) dotEl.classList.toggle('hidden', ins.buckets.length === 0);

  const phases = [
    { key: 'opening', label: 'Opening' },
    { key: 'middlegame', label: 'Middlegame' },
    { key: 'endgame', label: 'Endgame' }
  ];

  const phaseBarsHtml = phases.map(ph => {
    const wp = REVIEW_DATA.white.phases[ph.key];
    const bp = REVIEW_DATA.black.phases[ph.key];
    const wVal = (wp && wp.icon !== 'none' && Number.isFinite(wp.accuracy)) ? wp.accuracy : null;
    const bVal = (bp && bp.icon !== 'none' && Number.isFinite(bp.accuracy)) ? bp.accuracy : null;
    const barColor = (v) => v >= 85 ? '#81b64c' : (v >= 70 ? '#96c93d' : (v >= 55 ? '#f59933' : '#ca3431'));
    return `
      <div class="space-y-1">
        <div class="flex items-center justify-between text-[11px]">
          <span class="font-semibold text-[var(--foreground)]">${ph.label}</span>
          <span class="font-mono tabular-nums text-[var(--muted-foreground)]">${wVal !== null ? `${wVal.toFixed(0)}%` : '—'} · ${bVal !== null ? `${bVal.toFixed(0)}%` : '—'}</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <div class="phase-bar-track" title="White ${ph.label}: ${wVal !== null ? wVal.toFixed(1) + '%' : 'N/A'}">
            <div class="phase-bar-fill" style="width:${wVal !== null ? Math.max(4, Math.min(100, wVal)) : 0}%;background:${wVal !== null ? barColor(wVal) : 'transparent'}"></div>
          </div>
          <div class="phase-bar-track" title="Black ${ph.label}: ${bVal !== null ? bVal.toFixed(1) + '%' : 'N/A'}">
            <div class="phase-bar-fill" style="width:${bVal !== null ? Math.max(4, Math.min(100, bVal)) : 0}%;background:${bVal !== null ? barColor(bVal) : 'transparent'}"></div>
          </div>
        </div>
      </div>`;
  }).join('');

  const scopeLabel = USER_COLOR === 'w'
    ? `White (${REVIEW_DATA.white.name})`
    : (USER_COLOR === 'b' ? `Black (${REVIEW_DATA.black.name})` : 'Both Sides');

  const bucketsHtml = ins.buckets.length
    ? ins.buckets.map(b => `
        <button data-bucket="${b.key}" type="button" class="insight-bucket-btn w-full text-left px-2 py-1.5 rounded-md bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] transition cursor-pointer flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 text-xs font-bold text-[var(--foreground)]">
              <span class="w-2 h-2 rounded-full shrink-0" style="background:${b.color}"></span>
              <span class="truncate">${escapeHtml(b.label)}</span>
            </div>
            <div class="text-[10.5px] text-[var(--muted-foreground)] truncate">${escapeHtml(b.desc)}</div>
          </div>
          <span class="px-1.5 py-0.5 rounded text-[11px] font-extrabold tabular-nums shrink-0" style="background:${b.color}22;color:${b.color}">${b.plies.length}</span>
        </button>`).join('')
    : '<div class="px-2.5 py-2 rounded-md bg-[#81b64c]/12 border border-[#81b64c]/35 text-xs text-[#81b64c] font-semibold">Zero major error patterns detected in this match.</div>';

  const focusHtml = ins.focusTips.map((t, i) => `
    <div class="px-2 py-1.5 rounded-md bg-[var(--content)]/80 border border-[var(--border)]/80 space-y-0.5">
      <div class="text-[11px] font-bold text-[var(--foreground)]">${i + 1}. ${escapeHtml(t.title)}</div>
      <div class="text-[10.5px] leading-snug text-[var(--muted-foreground)]">${escapeHtml(t.body)}</div>
    </div>`).join('');

  const drillCtaHtml = DRILL_PLIES.length > 0
    ? `<button id="btnInsightsDrill" type="button" class="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-extrabold bg-[#1baca6] text-white hover:brightness-110 transition cursor-pointer shadow-sm">
        ${UI_ICONS.drill}<span>Drill Your Mistakes (${solvedDrills.size}/${DRILL_PLIES.length})</span>
      </button>`
    : '';

  wrap.innerHTML = `
    <div class="grid grid-cols-2 gap-1.5 text-center">
      <div class="px-2 py-1 rounded-md bg-[var(--content)] border border-[var(--border)]">
        <div class="text-[10px] font-semibold text-[var(--muted-foreground)] truncate">${escapeHtml(REVIEW_DATA.white.name)} ACPL</div>
        <div class="text-sm font-extrabold tabular-nums text-[var(--foreground)]">${ins.wAcpl}</div>
      </div>
      <div class="px-2 py-1 rounded-md bg-[var(--content)] border border-[var(--border)]">
        <div class="text-[10px] font-semibold text-[var(--muted-foreground)] truncate">${escapeHtml(REVIEW_DATA.black.name)} ACPL</div>
        <div class="text-sm font-extrabold tabular-nums text-[var(--foreground)]">${ins.bAcpl}</div>
      </div>
    </div>

    <div class="space-y-1.5 pt-1 border-t border-[var(--border)]">
      <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
        <span>Phase Precision</span>
        <span>White · Black</span>
      </div>
      ${phaseBarsHtml}
    </div>

    <div class="space-y-1 pt-1 border-t border-[var(--border)]">
      <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">
        <span>Error Diagnosis</span>
        <span class="truncate max-w-[120px]">${escapeHtml(scopeLabel)}</span>
      </div>
      <div class="space-y-1">${bucketsHtml}</div>
    </div>

    <div class="space-y-1 pt-1 border-t border-[var(--border)]">
      <div class="text-[10px] font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Study Focus</div>
      <div class="space-y-1">${focusHtml}</div>
      ${drillCtaHtml}
    </div>`;
}

function renderSummaryPanels() {
  if (!REVIEW_DATA) return;
  document.getElementById('openingSubtitle').textContent =
    `${REVIEW_DATA.opening.eco} ${REVIEW_DATA.opening.name} · ${REVIEW_DATA.white.name} vs ${REVIEW_DATA.black.name} (${REVIEW_DATA.headers.Result})`;
  syncPerspectivePillUi();

  document.getElementById('sumWhiteName').textContent = REVIEW_DATA.white.name;
  document.getElementById('sumBlackName').textContent = REVIEW_DATA.black.name;
  document.getElementById('sumWhiteYou').classList.toggle('hidden', USER_COLOR !== 'w');
  document.getElementById('sumBlackYou').classList.toggle('hidden', USER_COLOR !== 'b');
  document.getElementById('sumWhiteCard').style.borderColor = USER_COLOR === 'w' ? 'rgba(129,182,76,0.7)' : 'transparent';
  document.getElementById('sumBlackCard').style.borderColor = USER_COLOR === 'b' ? 'rgba(129,182,76,0.7)' : 'transparent';

  document.getElementById('accWhiteBox').textContent = REVIEW_DATA.white.accuracy.toFixed(1) + '%';
  document.getElementById('accBlackBox').textContent = REVIEW_DATA.black.accuracy.toFixed(1) + '%';
  document.getElementById('ratingWhiteBox').textContent = `(${REVIEW_DATA.white.game_rating})`;
  document.getElementById('ratingBlackBox').textContent = `(${REVIEW_DATA.black.game_rating})`;

  const phases = [
    { key: 'opening', label: 'Open' },
    { key: 'middlegame', label: 'Middle' },
    { key: 'endgame', label: 'End' }
  ];
  const dot = (p) => {
    if (!p || p.icon === 'none') return `<span class="text-xs text-[var(--muted-foreground)]">—</span>`;
    const cm = CLASS_META[p.icon];
    return `<span title="${p.label} (${p.accuracy}%)" class="cls-badge w-[18px] h-[18px] rounded-full inline-flex items-center justify-center shrink-0" style="background:${cm.bg || cm.color};color:${cm.text}">${classSymbolHtml(cm)}</span>`;
  };
  document.getElementById('phaseTable').innerHTML = phases.map(ph => `
    <div class="flex flex-col items-center py-1 px-1 rounded bg-[var(--content)] text-xs">
      <span class="text-[var(--muted-foreground)] leading-none mb-1">${ph.label}</span>
      <div class="flex items-center gap-1.5">
        ${dot(REVIEW_DATA.white.phases[ph.key])}
        <span class="text-[var(--muted-foreground)]/40">/</span>
        ${dot(REVIEW_DATA.black.phases[ph.key])}
      </div>
    </div>`).join('');

  document.getElementById('classBreakdown').innerHTML = CLASS_ORDER.map(cls => {
    const cm = CLASS_META[cls];
    const wc = REVIEW_DATA.white.counts[cls] || 0;
    const bc = REVIEW_DATA.black.counts[cls] || 0;
    const btn = (side, count) => count > 0
      ? `<button data-side="${side}" data-cls="${cls}" type="button" class="cls-jump px-1.5 rounded font-bold tabular-nums hover:bg-[var(--content)] cursor-pointer" style="color:${cm.color}">${count}</button>`
      : `<span class="text-[var(--muted-foreground)]/35 tabular-nums">0</span>`;
    return `<div class="grid grid-cols-[36px_1fr_36px] items-center text-xs leading-tight py-0.5">
      <div class="text-center">${btn('w', wc)}</div>
      <div class="w-[108px] mx-auto flex items-center gap-2">
        <span class="cls-badge w-[18px] h-[18px] rounded-full inline-flex items-center justify-center shrink-0" style="background:${cm.bg || cm.color};color:${cm.text}">${classSymbolHtml(cm)}</span>
        <span class="font-medium text-[var(--foreground)]">${cm.label}</span>
      </div>
      <div class="text-center">${btn('b', bc)}</div>
    </div>`;
  }).join('');

  const kmWrap = document.getElementById('keyMomentChips');
  kmWrap.innerHTML = REVIEW_DATA.key_moments.map(ply => {
    const m = REVIEW_DATA.moves[ply - 1];
    const cm = CLASS_META[m.cl];
    const lbl = `${m.n}${m.c === 'w' ? '.' : '...'}${m.s}`;
    return `<button data-ply="${ply}" type="button" class="km-chip inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold bg-[var(--content)] border border-[var(--border)] hover:border-[var(--primary)] transition cursor-pointer shrink-0">
      <span class="cls-badge w-4 h-4 rounded-full inline-flex items-center justify-center shrink-0" style="background:${cm.bg || cm.color};color:${cm.text}">${classSymbolHtml(cm)}</span>
      <span>${lbl}</span>
    </button>`;
  }).join('');
  kmChipsByPly.clear();
  lastActiveKmEl = null;
  kmWrap.querySelectorAll('.km-chip').forEach(el => {
    kmChipsByPly.set(parseInt(el.dataset.ply, 10), el);
  });

  updateDrillBadge();
  renderInsightsPanel();
  setLeftTab(leftTab);
}

function buildMovesList() {
  if (!REVIEW_DATA) return;
  const container = document.getElementById('movesList');
  const pairs = [];
  for (let i = 0; i < REVIEW_DATA.moves.length; i += 2) {
    pairs.push({ num: REVIEW_DATA.moves[i].n, w: REVIEW_DATA.moves[i], b: REVIEW_DATA.moves[i + 1] || null });
  }
  const keepMove = (m) => {
    if (!m) return false;
    if (moveFilter === 'all') return true;
    if (moveFilter === 'key') return REVIEW_DATA.key_moments.includes(m.p);
    if (moveFilter === 'errors') return ['inaccuracy', 'mistake', 'miss', 'blunder'].includes(m.cl);
    return true;
  };
  const filteredPairs = pairs.filter(pair => keepMove(pair.w) || keepMove(pair.b));

  const moveBtn = (m) => {
    if (!m) return '<div></div>';
    const cm = CLASS_META[m.cl] || CLASS_META.good;
    const timePct = m.ts ? Math.max(4, Math.min(100, Math.round((m.ts / MAX_MOVE_TIME) * 100))) : 0;
    return `<button id="mv-${m.p}" data-ply="${m.p}" type="button" class="mv-item relative overflow-hidden w-full flex items-center justify-between gap-1 px-1.5 py-1 rounded text-xs transition cursor-pointer hover:bg-[var(--content)]">
      <span class="flex items-center gap-1.5 min-w-0 z-10">
        <span class="cls-badge w-[17px] h-[17px] rounded-full inline-flex items-center justify-center shrink-0" style="background:${cm.bg || cm.color};color:${cm.text}">${classSymbolHtml(cm)}</span>
        <span class="truncate text-[var(--foreground)]">${m.s}</span>
      </span>
      <span class="font-mono text-xs text-[var(--muted-foreground)] tabular-nums shrink-0 z-10">${m.ea}</span>
      ${timePct ? `<span class="absolute bottom-0 left-0 h-[2px] opacity-40 pointer-events-none" style="width:${timePct}%;background:${cm.color}"></span>` : ''}
    </button>`;
  };

  container.innerHTML = filteredPairs.map(pair => `
    <div class="grid grid-cols-[24px_1fr_1fr] items-center gap-1">
      <span class="text-xs font-mono text-[var(--muted-foreground)] text-right tabular-nums">${pair.num}.</span>
      ${moveBtn(pair.w)}
      ${moveBtn(pair.b)}
    </div>`).join('');

  document.querySelectorAll('.move-filter').forEach(btn => {
    btn.className = btn.dataset.filter === moveFilter
      ? 'move-filter px-2 py-0.5 rounded text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] cursor-pointer'
      : 'move-filter px-2 py-0.5 rounded text-xs font-semibold bg-[var(--content)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer';
  });
  lastActiveMoveEl = null;
  updateActiveMoveRow();
}

function updateActiveMoveRow() {
  if (lastActiveMoveEl) {
    lastActiveMoveEl.classList.remove('bg-[var(--primary)]/20', 'ring-1', 'ring-[var(--primary)]', 'border-l-2', 'border-[#81b64c]', 'font-bold');
    lastActiveMoveEl.classList.add('hover:bg-[var(--content)]');
    lastActiveMoveEl = null;
  }
  const container = document.getElementById('movesList');
  const activeEl = document.getElementById(`mv-${currentPly}`);
  if (activeEl) {
    activeEl.classList.add('bg-[var(--primary)]/20', 'ring-1', 'ring-[var(--primary)]', 'border-l-2', 'border-[#81b64c]', 'font-bold');
    activeEl.classList.remove('hover:bg-[var(--content)]');
    lastActiveMoveEl = activeEl;
    const cTop = container.scrollTop, cBottom = cTop + container.clientHeight;
    const eTop = activeEl.offsetTop, eBottom = eTop + activeEl.offsetHeight;
    if (eTop < cTop) container.scrollTop = Math.max(0, eTop - 6);
    else if (eBottom > cBottom) container.scrollTop = eBottom - container.clientHeight + 6;
  }
}

// ---------- Navigation, Auto-Play & Show Moves ----------
function stopPlay() {
  isAutoPlaying = false;
  if (playTimer) { clearTimeout(playTimer); playTimer = null; }
  document.getElementById('btnPlay').innerHTML = `${UI_ICONS.play}<span>Play</span>`;
}

function stopPvAuto() {
  pvAutoRunning = false;
  if (pvAutoTimer) { clearTimeout(pvAutoTimer); pvAutoTimer = null; }
  syncPvControlsUi();
}

function scheduleNextPvAutoStep() {
  if (!pvAutoRunning || !pvPreview) { stopPvAuto(); return; }
  if (pvPreview.stepIndex >= pvPreview.movesUci.length - 1) { stopPvAuto(); return; }
  const prevBoard = pvPreview.boards[pvPreview.stepIndex];
  pvPreview.stepIndex += 1;
  const uci = pvPreview.movesUci[pvPreview.stepIndex];
  const san = pvPreview.movesSan[pvPreview.stepIndex];
  const cap = findCapturedPieceOnMove(prevBoard, uci);
  playBoardSfx(soundOn, { s: san }, soundForSan(san), { pan: panForSq(uci.slice(2, 4)) });
  syncPvControlsUi();
  renderBoard(true, { isCapture: !!cap });
  if (cap) triggerGhostCaptureFx(cap.piece, cap.sq, uci.slice(0, 2));
  if (voiceEngine.enabled) {
    speakCurrentContext(90, () => {
      if (pvAutoRunning && pvPreview) pvAutoTimer = setTimeout(scheduleNextPvAutoStep, 360);
    });
  } else {
    pvAutoTimer = setTimeout(scheduleNextPvAutoStep, PV_AUTO_MS);
  }
}

function startPvAuto() {
  stopPvAuto();
  if (!pvPreview) return;
  pvAutoRunning = true;
  if (pvPreview.stepIndex >= pvPreview.movesUci.length - 1) {
    pvPreview.stepIndex = pvPreview.minStep;
    playBoardSfx(soundOn, null, soundForSan(pvPreview.movesSan[pvPreview.stepIndex]));
    syncPvControlsUi();
    renderBoard(true);
    if (voiceEngine.enabled) {
      speakCurrentContext(90, () => {
        if (pvAutoRunning && pvPreview) pvAutoTimer = setTimeout(scheduleNextPvAutoStep, 360);
      });
    } else {
      pvAutoTimer = setTimeout(scheduleNextPvAutoStep, PV_AUTO_MS);
    }
  } else {
    syncPvControlsUi();
    scheduleNextPvAutoStep();
  }
}

function togglePvAuto() {
  if (!pvPreview) return;
  if (pvAutoRunning) { stopPvAuto(); voiceEngine.stop(); }
  else startPvAuto();
}

function exitPvPreview() {
  if (!pvPreview) return;
  stopPvAuto();
  voiceEngine.stop();
  pvPreview = null;
  hoverPvIdx = null;
  syncPvControlsUi();
  renderBoard(false);
}

function enterPvPreview(targetStepIdx = null) {
  const move = getActiveMove();
  if (!move || !move.pvu || move.pvu.length === 0) return;
  stopPlay();
  stopPvAuto();
  userHighlights.clear();
  userArrows = [];
  retryState = null;
  document.getElementById('retryBanner')?.classList.add('hidden');

  const playedBest = (move.bu === move.u) || move.s.endsWith('#');
  const minStep = playedBest ? 1 : 0;
  if (minStep >= move.pvu.length) return;
  const startStep = (targetStepIdx !== null && targetStepIdx >= minStep && targetStepIdx < move.pvu.length)
    ? targetStepIdx
    : minStep;

  let curBoard = getParsedBoard(getFenBeforePly(currentPly));
  const boards = [];
  for (let i = 0; i < move.pvu.length; i++) {
    curBoard = applyUciToBoardMap(curBoard, move.pvu[i]);
    boards.push(curBoard);
  }

  pvPreview = {
    stepIndex: startStep,
    minStep,
    movesUci: move.pvu,
    movesSan: move.pv,
    boards
  };
  hoverPvIdx = null;
  const prevBoard = startStep === 0 ? getParsedBoard(getFenBeforePly(currentPly)) : pvPreview.boards[startStep - 1];
  const startUci = pvPreview.movesUci[startStep];
  const startSan = pvPreview.movesSan[startStep];
  const cap = findCapturedPieceOnMove(prevBoard, startUci);
  playBoardSfx(soundOn, { s: startSan }, soundForSan(startSan), { pan: panForSq(startUci.slice(2, 4)) });
  syncPvControlsUi();
  renderBoard(true, { isCapture: !!cap });
  if (cap) triggerGhostCaptureFx(cap.piece, cap.sq, startUci.slice(0, 2));
  speakCurrentContext(90);
  prefetchNearbyVoiceLines();
}

function stepPv(delta) {
  if (!pvPreview) return;
  stopPvAuto();
  const next = pvPreview.stepIndex + delta;
  if (next < pvPreview.minStep || next >= pvPreview.movesUci.length) return;
  const prevBoard = delta > 0 ? pvPreview.boards[pvPreview.stepIndex] : null;
  const nextUci = pvPreview.movesUci[next];
  const nextSan = pvPreview.movesSan[next];
  const cap = delta > 0 ? findCapturedPieceOnMove(prevBoard, nextUci) : null;
  pvPreview.stepIndex = next;
  playBoardSfx(soundOn, { s: nextSan }, soundForSan(nextSan), { pan: panForSq(nextUci.slice(2, 4)) });
  syncPvControlsUi();
  renderBoard(delta > 0, { isCapture: !!cap });
  if (cap) triggerGhostCaptureFx(cap.piece, cap.sq, nextUci.slice(0, 2));
  speakCurrentContext(90);
  prefetchNearbyVoiceLines();
}

function scheduleNextAutoStep() {
  if (!isAutoPlaying || !REVIEW_DATA) return;
  if (currentPly >= REVIEW_DATA.moves.length) { stopPlay(); return; }
  const nextPly = currentPly + 1;
  const isFinal = (nextPly === REVIEW_DATA.moves.length);
  if (voiceEngine.enabled) {
    goToPly(nextPly, false, true, false);
    const delay = (isFinal && soundOn) ? 560 : 130;
    speakCurrentContext(delay, () => {
      if (isAutoPlaying) playTimer = setTimeout(scheduleNextAutoStep, 350);
    });
  } else {
    goToPly(nextPly, false, true, false);
    playTimer = setTimeout(scheduleNextAutoStep, 1150);
  }
}

function togglePlay() {
  if (!REVIEW_DATA) return;
  if (isAutoPlaying) {
    stopPlay();
    voiceEngine.stop();
    return;
  }
  stopPvAuto();
  clearRetrySnapTimer();
  pvPreview = null;
  hoverPvIdx = null;
  retryState = null;
  userHighlights.clear();
  userArrows = [];
  document.getElementById('retryBanner')?.classList.add('hidden');
  if (currentPly >= REVIEW_DATA.moves.length) goToPly(0, false, false, false, true);
  isAutoPlaying = true;
  document.getElementById('btnPlay').innerHTML = `${UI_ICONS.pause}<span>Pause</span>`;
  scheduleNextAutoStep();
}

function goToPly(ply, shouldStopPlay = true, playSfx = true, shouldSpeak = true, force = false) {
  if (!REVIEW_DATA) return;
  const clamped = Math.max(0, Math.min(REVIEW_DATA.moves.length, ply));
  const wasSpecial = !!(pvPreview || retryState);
  if (clamped === currentPly && !wasSpecial && !force) return;

  if (shouldStopPlay) stopPlay();
  const prevPly = currentPly;
  stopPvAuto();
  clearRetrySnapTimer();
  clearMotifOverlay(false);
  pvPreview = null;
  hoverPvIdx = null;
  retryState = null;
  userHighlights.clear();
  userArrows = [];
  document.getElementById('retryBanner')?.classList.add('hidden');
  voiceEngine.stop();

  currentPly = clamped;
  const steppedForward = (currentPly > prevPly && currentPly > 0);
  const activeMove = getActiveMove();

  // Think First (Active Recall): challenge user on unsolved mistakes BEFORE showing spoilers or engine arrows!
  if (
    thinkFirst &&
    steppedForward &&
    !isAutoPlaying &&
    shouldSpeak &&
    activeMove &&
    DRILL_PLIES.includes(currentPly) &&
    !solvedDrills.has(currentPly)
  ) {
    document.getElementById('plyCounter').textContent = `${currentPly} / ${REVIEW_DATA.moves.length}`;
    renderEvalBar();
    updateGraphPlayhead();
    updateActiveMoveRow();
    startRetry({ fromThinkFirst: true });
    return;
  }
  const capInfo = (playSfx && steppedForward && activeMove)
    ? findCapturedPieceOnMove(getParsedBoard(getFenBeforePly(currentPly)), activeMove.u)
    : null;

  const outcomeInfo = (currentPly === REVIEW_DATA.moves.length && currentPly > 0)
    ? parseGameOutcome(REVIEW_DATA, USER_COLOR)
    : { outcome: 'none' };
  const isEndingReveal = !!(currentPly === REVIEW_DATA.moves.length && steppedForward && outcomeInfo.outcome !== 'none');
  const triggerGameOverSfx = !!(playSfx && isEndingReveal);

  const fxLayer = document.getElementById('boardFxLayer');
  if (fxLayer && !capInfo) fxLayer.innerHTML = '';

  document.getElementById('plyCounter').textContent = `${currentPly} / ${REVIEW_DATA.moves.length}`;
  renderBoard(playSfx && steppedForward, { animateKingEnd: isEndingReveal, isCapture: !!capInfo });
  if (capInfo) triggerGhostCaptureFx(capInfo.piece, capInfo.sq, activeMove ? activeMove.u.slice(0, 2) : null);
  renderEvalBar();
  renderCoachCard();
  updateGraphPlayhead();
  updateActiveMoveRow();

  if (playSfx && currentPly > 0) {
    const destSq = activeMove && activeMove.u ? activeMove.u.slice(2, 4) : '';
    playBoardSfx(
      soundOn,
      steppedForward ? activeMove : null,
      steppedForward ? null : 'move',
      { pan: panForSq(destSq), piece: activeMove?.piece || null }
    );
    if (triggerGameOverSfx) playGameOverSfx(soundOn, outcomeInfo.outcome);
  }
  if (shouldSpeak) {
    const speakDelay = triggerGameOverSfx && soundOn ? 520 : (playSfx && currentPly > 0 ? 110 : 0);
    speakCurrentContext(speakDelay);
  }
  prefetchNearbyVoiceLines();
}

// ---------- Interactive Retry Mistake Drill (with Escalating Coach Mood) ----------
const RETRY_FAIL_STAGES = [
  {
    key: 'skeptical',
    label: 'Not Quite',
    line: 'Hmm, not quite. Take another look at the board, there is something sharper here.'
  },
  {
    key: 'wince',
    label: 'Getting Warm?',
    line: 'Oof, still not it. Slow down, look at checks, captures, and threats, or grab a Hint.'
  },
  {
    key: 'stern',
    label: 'Focus Up!',
    line: 'Come on now, you can definitely spot this! Pause for two seconds and really look at the position.'
  },
  {
    key: 'shocked',
    label: 'Seriously?!',
    line: 'Wait, seriously? Are we just clicking random squares now? The Hint button is sitting right there!'
  },
  {
    key: 'unhinged',
    label: 'Losing It!',
    line: 'Oh no, my brain is melting! Please, I am begging you, hit the Hint button before we both lose our minds!'
  },
  {
    key: 'soul_left',
    label: 'Soul Left',
    line: 'That is it. My soul has officially left the building. Just press Hint, I cannot watch anymore.'
  }
];

function clearRetrySnapTimer() {
  if (retrySnapTimer) {
    clearTimeout(retrySnapTimer);
    retrySnapTimer = null;
  }
}

function buildRetryLegalIndex(fen) {
  const pos = new ChessPos(fen);
  const legals = pos.legalMoves();
  const byUci4 = new Map();
  const targetsByFrom = new Map();
  for (const m of legals) {
    const fromSq = m.uci.slice(0, 2);
    const toSq = m.uci.slice(2, 4);
    const key4 = fromSq + toSq;
    // Prefer Queen promotion as default when clicking from->to on promotion
    if (!byUci4.has(key4) || m.promo === 'Q') {
      byUci4.set(key4, { move: m, san: pos.moveToSan(m, legals) });
    }
    if (!targetsByFrom.has(fromSq)) targetsByFrom.set(fromSq, new Set());
    targetsByFrom.get(fromSq).add(toSq);
    // Also allow King -> Rook square as legal castling target
    if (m.castle === 'K') targetsByFrom.get(fromSq).add(fromSq[1] === '1' ? 'h1' : 'h8');
    if (m.castle === 'Q') targetsByFrom.get(fromSq).add(fromSq[1] === '1' ? 'a1' : 'a8');
  }
  return { byUci4, targetsByFrom };
}

function syncRetryHintButtonUi() {
  const btn = document.getElementById('retryHint');
  if (!btn || !retryState) return;
  if (retryState.solved) {
    btn.classList.add('hidden');
    return;
  }
  btn.classList.remove('hidden');
  if (retryState.hintLevel >= 2) {
    btn.textContent = 'Arrow Shown';
    btn.disabled = true;
    btn.classList.add('opacity-60');
  } else if (retryState.hintLevel === 1) {
    btn.textContent = 'Show Move';
    btn.disabled = false;
    btn.classList.remove('opacity-60');
  } else {
    btn.textContent = 'Hint';
    btn.disabled = false;
    btn.classList.remove('opacity-60');
  }
}

function startRetry({ fromThinkFirst = false } = {}) {
  const move = getActiveMove();
  if (!move || !move.bu || move.bu.length < 4) return;
  stopPlay();
  exitPvPreview();
  clearRetrySnapTimer();
  clearMotifOverlay(false);
  userHighlights.clear();
  userArrows = [];
  voiceEngine.stop();
  const fenBefore = getFenBeforePly(move.p);
  const { byUci4, targetsByFrom } = buildRetryLegalIndex(fenBefore);
  retryState = {
    ply: move.p,
    fenBefore,
    moverColor: move.c,
    playedUci: move.u || '',
    playedSan: move.s || '',
    bestUci: move.bu,
    bestSan: move.bs,
    fromThinkFirst: !!fromThinkFirst,
    legalByUci4: byUci4,
    legalTargetsByFrom: targetsByFrom,
    selectedSq: null,
    hintLevel: 0,
    solved: false,
    wrongCount: 0,
    wrongPreviewUci: null,
    triedWrongMoves: new Set(),
    lastFeedback: ''
  };
  const banner = document.getElementById('retryBanner');
  banner.classList.remove('hidden');
  banner.style.borderColor = '#1baca6';
  banner.style.background = 'rgba(27, 172, 166, 0.16)';
  document.getElementById('retryBannerText').textContent = fromThinkFirst
    ? `Think First: Find ${move.c === 'w' ? 'White' : 'Black'}'s strongest move (or click Reveal)`
    : `Find ${move.c === 'w' ? 'White' : 'Black'}'s best move (click or drag piece)`;
  document.getElementById('retryNextDrill').classList.add('hidden');
  const exitBtn = document.getElementById('retryExit');
  if (exitBtn) exitBtn.textContent = 'Reveal';
  syncRetryHintButtonUi();
  renderCoachCard();
  renderBoard();
  if (fromThinkFirst && voiceEngine.enabled) {
    voiceEngine.speak(`Pause here. Can you spot ${move.c === 'w' ? 'White' : 'Black'}'s strongest move?`, { delayMs: 80, emotionKey: 'calculating' });
  }
}

function exitRetry() {
  if (!retryState) return;
  const wasThinkFirstUnsolved = !!(retryState.fromThinkFirst && !retryState.solved);
  clearRetrySnapTimer();
  retryState = null;
  voiceEngine.stop();
  document.getElementById('retryBanner')?.classList.add('hidden');
  renderCoachCard();
  renderBoard();
  if (wasThinkFirstUnsolved) speakCurrentContext(60);
}

function submitRetryAttempt(fromSq, toSq) {
  if (!retryState || retryState.solved || retryState.wrongPreviewUci || !fromSq || !toSq || fromSq === toSq) return;
  let attempt = fromSq + toSq;
  // Normalize Chess.com-style King -> Rook click/drag for castling
  const board = getParsedBoard(retryState.fenBefore);
  if (board[fromSq] === (retryState.moverColor + 'K')) {
    if (attempt === 'e1h1' && retryState.legalByUci4.has('e1g1')) attempt = 'e1g1';
    else if (attempt === 'e1a1' && retryState.legalByUci4.has('e1c1')) attempt = 'e1c1';
    else if (attempt === 'e8h8' && retryState.legalByUci4.has('e8g8')) attempt = 'e8g8';
    else if (attempt === 'e8a8' && retryState.legalByUci4.has('e8c8')) attempt = 'e8c8';
  }

  // Silently ignore illegal squares (never penalize the player or anger the Coach for misclicks!)
  const legalEntry = retryState.legalByUci4.get(attempt);
  if (!legalEntry) {
    retryState.selectedSq = null;
    renderBoard();
    return;
  }

  const best4 = (retryState.bestUci || '').slice(0, 4);
  const banner = document.getElementById('retryBanner');
  const bannerText = document.getElementById('retryBannerText');

  if (attempt === best4) {
    clearRetrySnapTimer();
    const misses = retryState.wrongCount || 0;
    retryState.solved = true;
    retryState.selectedSq = null;
    retryState.wrongPreviewUci = null;
    if (DRILL_PLIES.includes(currentPly)) solvedDrills.add(currentPly);
    updateDrillBadge();
    renderInsightsPanel();
    banner.style.borderColor = '#81b64c';
    banner.style.background = 'rgba(129, 182, 76, 0.16)';
    bannerText.textContent = `✓ Correct! ${retryState.bestSan} is Stockfish 19's best move!`;
    document.getElementById('retryNextDrill').classList.toggle('hidden', solvedDrills.size >= DRILL_PLIES.length);
    const exitBtn = document.getElementById('retryExit');
    if (exitBtn) exitBtn.textContent = 'Done';
    syncRetryHintButtonUi();

    const allCleared = DRILL_PLIES.length > 1 && solvedDrills.size >= DRILL_PLIES.length;
    retryState.allCleared = allCleared;
    const bestSpoken = sanToSpoken(retryState.bestSan);
    let solveLine = `Boom! First try! ${retryState.bestSan} is the exact Stockfish best move!`;
    let solveSpoken = `Boom! First try! ${bestSpoken} is the exact Stockfish best move!`;
    let solveEmo = 'brilliant';
    if (allCleared) {
      solveLine = `Clean sweep! ${retryState.bestSan} wraps up every single mistake drill in this match!`;
      solveSpoken = `Clean sweep! ${bestSpoken} wraps up every single mistake drill in this match!`;
      solveEmo = 'crowned';
    } else if (misses >= 5) {
      solveLine = `Wait, you actually found ${retryState.bestSan}?! Welcome back to life! Never doubted you for a second.`;
      solveSpoken = `Wait, you actually found ${bestSpoken}?! Welcome back to life! Never doubted you for a second.`;
      solveEmo = 'mindblown';
    } else if (misses >= 3) {
      solveLine = `Yes! Finally! ${retryState.bestSan} is the killer move. Knew you had it in you!`;
      solveSpoken = `Yes! Finally! ${bestSpoken} is the killer move. Knew you had it in you!`;
      solveEmo = 'amused';
    } else if (misses >= 1) {
      solveLine = `There it is! Nice adjustment with ${retryState.bestSan}, that is the exact best move.`;
      solveSpoken = `There it is! Nice adjustment with ${bestSpoken}, that is the exact best move.`;
      solveEmo = 'impressed';
    }
    retryState.lastFeedback = solveLine;
    retryState.lastSpoken = solveSpoken;

    const capInfo = findCapturedPieceOnMove(board, retryState.bestUci);
    playBoardSfx(soundOn, null, 'drill_success', { pan: panForSq(retryState.bestUci.slice(2, 4)) });
    renderCoachCard();
    renderBoard(true, { isCapture: !!capInfo });
    if (capInfo) triggerGhostCaptureFx(capInfo.piece, capInfo.sq, retryState.bestUci.slice(0, 2));
    voiceEngine.speak(solveSpoken, { delayMs: 90, emotionKey: solveEmo });
  } else {
    retryState.selectedSq = null;
    const triedSan = legalEntry.san;
    const triedSpoken = sanToSpoken(triedSan);
    const isGameMove = attempt === (retryState.playedUci || '').slice(0, 4);
    const alreadyTried = retryState.triedWrongMoves.has(attempt);
    retryState.triedWrongMoves.add(attempt);

    // Increment frustration on each distinct wrong legal guess (or still escalate gently on repeated game-move clicks)
    if (!alreadyTried || isGameMove) {
      retryState.wrongCount = (retryState.wrongCount || 0) + 1;
    }
    const misses = Math.max(1, retryState.wrongCount);
    const stageIdx = Math.min(RETRY_FAIL_STAGES.length - 1, misses - 1);
    const stage = RETRY_FAIL_STAGES[stageIdx];

    let line, spokenLine;
    if (isGameMove) {
      line = misses >= 4
        ? `Hey, ${triedSan} is literally the move that got us into trouble in the game! Try a different move or hit Hint!`
        : `Careful, ${triedSan} is the exact move played in the game! Look for something much stronger.`;
      spokenLine = misses >= 4
        ? `Hey, ${triedSpoken} is literally the move that got us into trouble in the game! Try a different move or hit Hint!`
        : `Careful, ${triedSpoken} is the exact move played in the game! Look for something much stronger.`;
    } else if (alreadyTried) {
      line = `We already checked ${triedSan} and it still does not work! Try a different idea or click Hint.`;
      spokenLine = `We already checked ${triedSpoken} and it still does not work! Try a different idea or click Hint.`;
    } else if (misses >= 7) {
      line = 'Still going, huh? I am just a ghost now. Click Hint whenever you are ready to rescue us.';
      spokenLine = line;
    } else {
      line = stage.line;
      spokenLine = stage.line;
    }
    retryState.lastFeedback = line;
    retryState.lastSpoken = spokenLine;
    retryState.wrongPreviewUci = legalEntry.move.uci;

    if (misses >= 4) {
      banner.style.borderColor = '#ca3431';
      banner.style.background = 'rgba(202, 52, 49, 0.16)';
    }
    bannerText.textContent = isGameMove
      ? `${triedSan} was played in the game! Try a better move.`
      : (misses >= 4
          ? `Not ${triedSan} (${misses} misses). Click ${retryState.hintLevel === 1 ? 'Show Move' : 'Hint'} to save the Coach!`
          : `Not ${triedSan}${misses > 1 ? ` (${misses} misses)` : ''}. Try again or click Hint!`);

    playBoardSfx(soundOn, null, 'wrong', { pan: panForSq(toSq) });
    renderCoachCard();
    renderBoard(false);
    voiceEngine.speak(spokenLine, { delayMs: 90, emotionKey: stage.key });

    // Brief tactile snapback: show the wrong move shaking in red for 420ms, then restore position cleanly
    clearRetrySnapTimer();
    const snapPly = retryState.ply;
    retrySnapTimer = setTimeout(() => {
      retrySnapTimer = null;
      if (retryState && !retryState.solved && retryState.ply === snapPly && retryState.wrongPreviewUci) {
        retryState.wrongPreviewUci = null;
        renderBoard(false);
      }
    }, 420);
  }
}

function handleBoardSquareClick(sq) {
  if (!retryState || retryState.solved) return;
  const board = getParsedBoard(retryState.fenBefore);
  const clickedPiece = board[sq];

  if (!retryState.selectedSq) {
    if (clickedPiece && clickedPiece[0] === retryState.moverColor) {
      retryState.selectedSq = sq;
      renderBoard();
    }
    return;
  }
  if (retryState.selectedSq === sq) {
    retryState.selectedSq = null;
    renderBoard();
    return;
  }
  // Allow King -> Rook castling click before switching selection to own piece
  const selPiece = board[retryState.selectedSq];
  const isKingToOwnRook = selPiece === (retryState.moverColor + 'K') && clickedPiece === (retryState.moverColor + 'R');
  if (clickedPiece && clickedPiece[0] === retryState.moverColor && !isKingToOwnRook) {
    retryState.selectedSq = sq;
    renderBoard();
    return;
  }

  submitRetryAttempt(retryState.selectedSq, sq);
}

function jumpToNextDrill() {
  if (!DRILL_PLIES.length) return;
  const remaining = DRILL_PLIES.filter(p => !solvedDrills.has(p));
  const pool = remaining.length ? remaining : DRILL_PLIES;
  const target = pool.find(p => p > currentPly) || pool[0];
  goToPly(target, true, false, false);
  startRetry();
}

function setNavDisabled(disabled) {
  for (const id of ['btnStart', 'btnPrev', 'btnPlay', 'btnNext', 'btnEnd', 'btnDrillMode', 'btnNextKey', 'btnCopyPgn']) {
    const el = document.getElementById(id);
    if (el) el.disabled = disabled;
  }
}

function renderEmptyState() {
  REVIEW_DATA = null;
  COACH_BUNDLE = { source: 'built-in', scripts: {} };
  DRILL_PLIES = [];
  CAPTURES_AT_PLY = [];
  CACHED_GAME_CONTEXT = null;
  lastTopBarHtml = '';
  lastBotBarHtml = '';
  lastArrowsHtml = '';
  kmChipsByPly.clear();
  lastActiveKmEl = null;
  solvedDrills = new Set();
  currentPly = 0;
  flipped = false;
  lastRenderedCoachPly = null;
  lastKingEndAnimatedPly = -1;
  const fxLayer = document.getElementById('boardFxLayer');
  if (fxLayer) fxLayer.innerHTML = '';

  document.title = 'Skarp · Chess Game Review';
  document.getElementById('openingSubtitle').textContent = '';
  syncPerspectivePillUi();
  document.getElementById('plyCounter').textContent = '0 / 0';
  setNavDisabled(true);

  renderBoard(false);
  renderEvalBar();
  buildGraphSvg();

  // Coach Card empty state
  const badge = document.getElementById('coachBadge');
  badge.style.background = CLASS_META.best.bg;
  badge.style.color = CLASS_META.best.text;
  badge.innerHTML = classSymbolHtml(CLASS_META.best);
  document.getElementById('coachTitle').textContent = 'Ready to Review';
  document.getElementById('coachMeta').textContent = 'Paste a PGN or import from Chess.com / Lichess';
  document.getElementById('coachEvalPill').textContent = '0.0';
  setCoachBubble({
    text: 'Load any chess game to run full Stockfish 19 analysis with tactical motif explanations, spoken GM coaching, interactive line previews, and mistake drills.',
    tip: '',
    borderColor: ''
  });
  renderMotifPill(null, true);
  clearMotifOverlay(false);
  document.getElementById('btnStartReviewInline').classList.remove('hidden');
  document.getElementById('btnSpeakNow').classList.add('hidden');
  document.getElementById('btnRetry').classList.add('hidden');
  document.getElementById('btnPreviewLine').classList.add('hidden');
  document.getElementById('pvRightControls').classList.add('hidden');
  document.getElementById('bestLineInline').classList.add('hidden');
  document.getElementById('keyMomentsBar').classList.add('hidden');
  avatarCtrl.apply({ key: 'calm', label: 'Ready' });

  // Summary Panel neutral state
  document.getElementById('sumWhiteName').textContent = 'White';
  document.getElementById('sumBlackName').textContent = 'Black';
  document.getElementById('sumWhiteYou').classList.add('hidden');
  document.getElementById('sumBlackYou').classList.add('hidden');
  document.getElementById('sumWhiteCard').style.borderColor = 'transparent';
  document.getElementById('sumBlackCard').style.borderColor = 'transparent';
  document.getElementById('accWhiteBox').textContent = '—';
  document.getElementById('accBlackBox').textContent = '—';
  document.getElementById('ratingWhiteBox').textContent = '';
  document.getElementById('ratingBlackBox').textContent = '';
  document.getElementById('phaseTable').innerHTML = ['Open', 'Middle', 'End'].map(lbl => `
    <div class="flex flex-col items-center py-1 px-1 rounded bg-[var(--content)] text-xs">
      <span class="text-[var(--muted-foreground)] leading-none mb-1">${lbl}</span>
      <div class="flex items-center gap-1.5 text-[var(--muted-foreground)]">
        <span>—</span><span class="opacity-40">/</span><span>—</span>
      </div>
    </div>`).join('');
  document.getElementById('classBreakdown').innerHTML = CLASS_ORDER.map(cls => {
    const cm = CLASS_META[cls];
    return `<div class="grid grid-cols-[36px_1fr_36px] items-center text-xs leading-tight py-0.5">
      <div class="text-center"><span class="text-[var(--muted-foreground)]/35 tabular-nums">0</span></div>
      <div class="w-[108px] mx-auto flex items-center gap-2">
        <span class="cls-badge w-[18px] h-[18px] rounded-full inline-flex items-center justify-center shrink-0" style="background:${cm.bg || cm.color};color:${cm.text}">${classSymbolHtml(cm)}</span>
        <span class="font-medium text-[var(--foreground)]">${cm.label}</span>
      </div>
      <div class="text-center"><span class="text-[var(--muted-foreground)]/35 tabular-nums">0</span></div>
    </div>`;
  }).join('');
  updateDrillBadge();
  renderInsightsPanel();
  setLeftTab('summary');

  // Move sheet empty prompt
  document.querySelectorAll('.move-filter').forEach(btn => {
    btn.className = btn.dataset.filter === moveFilter
      ? 'move-filter px-2 py-0.5 rounded text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] cursor-pointer'
      : 'move-filter px-2 py-0.5 rounded text-xs font-semibold bg-[var(--content)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer';
  });
  document.getElementById('movesList').innerHTML = `
    <div class="h-full flex flex-col items-center justify-center text-center px-4 py-8 gap-2.5">
      <div class="w-9 h-9 rounded-full bg-[var(--content)] border border-[var(--border)] flex items-center justify-center text-[var(--muted-foreground)]">
        <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
      </div>
      <div class="space-y-0.5">
        <div class="text-xs font-bold text-[var(--foreground)]">No game loaded</div>
        <div class="text-[11px] text-[var(--muted-foreground)]">Import a PGN, Chess.com, or Lichess match to begin</div>
      </div>
      <button id="btnEmptyLoadGame" type="button" class="px-3 py-1.5 rounded-md text-xs font-extrabold bg-[#81b64c] text-[#141413] hover:brightness-110 transition cursor-pointer shadow-sm">
        Load Game
      </button>
    </div>`;
  document.getElementById('btnEmptyLoadGame')?.addEventListener('click', () => openImportModal('pgn'));
}

// ---------- Load Review Into Cockpit ----------
function loadReview(review, coachBundle, userColor = 'w', startPly = 0) {
  stopPlay();
  stopPvAuto();
  clearRetrySnapTimer();
  pvPreview = null;
  hoverPvIdx = null;
  retryState = null;
  userHighlights.clear();
  userArrows = [];
  document.getElementById('retryBanner')?.classList.add('hidden');
  voiceEngine.stop();
  boardCache.clear();
  lastRenderedCoachPly = null;

  REVIEW_DATA = review;
  COACH_BUNDLE = (!coachBundle || coachBundle.source === 'built-in' || !coachBundle.visuals || !review.insights)
    ? generateBuiltInCoachBundle(review, userColor)
    : coachBundle;
  USER_COLOR = userColor;
  flipped = (USER_COLOR === 'b');
  solvedDrills = new Set();
  classCycleIdx = {};
  bucketCycleIdx = {};
  clearMotifOverlay(false);
  lastKingEndAnimatedPly = -1;
  const fxLayer = document.getElementById('boardFxLayer');
  if (fxLayer) fxLayer.innerHTML = '';

  setNavDisabled(false);
  document.getElementById('btnStartReviewInline').classList.add('hidden');
  document.getElementById('btnSpeakNow').classList.remove('hidden');
  document.getElementById('keyMomentsBar').classList.remove('hidden');

  DRILL_PLIES = REVIEW_DATA.moves
    .filter(m => (USER_COLOR === 'none' || m.c === USER_COLOR) && ['mistake', 'miss', 'blunder'].includes(m.cl))
    .map(m => m.p);

  MAX_MOVE_TIME = Math.max(5, ...REVIEW_DATA.moves.map(m => m.ts || 0));

  // Precompute clocks, cumulative captures, and game-level emotion context once per review (O(1) per ply!)
  CLOCKS_AT_PLY = [{ w: '', b: '' }];
  CAPTURES_AT_PLY = [{ w: { Q: 0, R: 0, B: 0, N: 0, P: 0 }, b: { Q: 0, R: 0, B: 0, N: 0, P: 0 } }];
  let cw = '', cb = '';
  const runW = { Q: 0, R: 0, B: 0, N: 0, P: 0 };
  const runB = { Q: 0, R: 0, B: 0, N: 0, P: 0 };
  const res = REVIEW_DATA.headers?.Result || '*';
  let minWinnerWp = 100;
  for (const m of REVIEW_DATA.moves) {
    if (m.c === 'w' && m.clk) cw = m.clk;
    if (m.c === 'b' && m.clk) cb = m.clk;
    CLOCKS_AT_PLY.push({ w: cw, b: cb });
    if (m.captured) {
      const t = m.captured.toUpperCase();
      if (m.c === 'w') runW[t] = (runW[t] || 0) + 1;
      else runB[t] = (runB[t] || 0) + 1;
    }
    CAPTURES_AT_PLY.push({ w: { ...runW }, b: { ...runB } });
    if (res === '1-0' || res === '0-1') {
      const wwp = res === '1-0' ? m.wp : (100 - m.wp);
      if (wwp < minWinnerWp) minWinnerWp = wwp;
    }
  }
  const totalBlunders = (REVIEW_DATA.white.counts.blunder || 0) + (REVIEW_DATA.black.counts.blunder || 0);
  CACHED_GAME_CONTEXT = {
    winnerAcc: res === '1-0' ? REVIEW_DATA.white.accuracy : (res === '0-1' ? REVIEW_DATA.black.accuracy : 0),
    totalBlunders,
    userBlunders: USER_COLOR === 'w'
      ? (REVIEW_DATA.white.counts.blunder || 0)
      : (USER_COLOR === 'b' ? (REVIEW_DATA.black.counts.blunder || 0) : totalBlunders),
    hadComeback: minWinnerWp <= 28
  };
  lastTopBarHtml = '';
  lastBotBarHtml = '';
  lastArrowsHtml = '';

  document.title = `Skarp · ${review.white.name} vs ${review.black.name}`;
  renderSummaryPanels();
  buildGraphSvg();
  buildMovesList();
  fitBoardSquare();
  goToPly(startPly, true, false, false, true);
}

// ---------- Run Stockfish 19 Analysis Pipeline ----------
function extractPgnPlayers(rawPgn) {
  const s = String(rawPgn || '');
  const wMatch = s.match(/\[White\s+"([^"]*)"\]/i);
  const bMatch = s.match(/\[Black\s+"([^"]*)"\]/i);
  return {
    white: wMatch ? wMatch[1].trim() : '',
    black: bMatch ? bMatch[1].trim() : ''
  };
}

function detectUserColorForPgn(rawPgn, explicitSide) {
  if (explicitSide === 'w' || explicitSide === 'b') return explicitSide;
  if (explicitSide === 'study' || explicitSide === 'none') return 'none';
  // Smart Auto: ONLY assign White/Black as YOU if the PGN matches your saved Chess.com or Lichess username.
  // Otherwise enter neutral Study Mode so tournament/other players' games are never falsely labeled "YOU"!
  const savedUsers = [
    safeGetStorage(STORAGE_KEYS.chessComUser).trim().toLowerCase(),
    safeGetStorage(STORAGE_KEYS.lichessUser).trim().toLowerCase()
  ].filter(Boolean);
  if (savedUsers.length) {
    const { white, black } = extractPgnPlayers(rawPgn);
    if (black && savedUsers.includes(black.toLowerCase())) return 'b';
    if (white && savedUsers.includes(white.toLowerCase())) return 'w';
  }
  return 'none';
}

function getSelectedPgnText() {
  const pgnArea = document.getElementById('pgnInput');
  const raw = pgnArea ? pgnArea.value : '';
  if (multiGameList.length > 1) {
    const sel = document.getElementById('multiGameSelect');
    const idx = sel ? parseInt(sel.value, 10) : 0;
    if (multiGameList[idx]) return multiGameList[idx].pgn;
  }
  return raw;
}

function syncMultiGamePicker() {
  const pgnArea = document.getElementById('pgnInput');
  const picker = document.getElementById('multiGamePicker');
  const sel = document.getElementById('multiGameSelect');
  if (!pgnArea || !picker || !sel) return;
  const games = splitPgnGames(pgnArea.value);
  multiGameList = games;
  if (games.length > 1) {
    const prevIdx = Math.min(games.length - 1, Math.max(0, parseInt(sel.value, 10) || 0));
    sel.innerHTML = games.map((g, i) =>
      `<option value="${i}">Game ${i + 1}: ${escapeHtml(g.white)} vs ${escapeHtml(g.black)} (${escapeHtml(g.result)})${g.date ? ` · ${escapeHtml(g.date)}` : ''}</option>`
    ).join('');
    sel.value = String(prevIdx);
    picker.classList.remove('hidden');
  } else {
    picker.classList.add('hidden');
    sel.innerHTML = '';
  }
}

function updatePerspectiveHint() {
  const hint = document.getElementById('perspectiveHint');
  const sideSel = document.getElementById('importSideSelect');
  if (!hint || !sideSel) return;

  const side = sideSel.value;
  const raw = getSelectedPgnText();
  const { white, black } = extractPgnPlayers(raw);
  const hasNames = !!(white || black);

  if (side === 'study') {
    hint.textContent = hasNames
      ? `Study Mode: objective review of ${white || 'White'} vs ${black || 'Black'} (drills for both sides).`
      : 'Study Mode: neutral commentary for studying tournament or other players\' games.';
  } else if (side === 'w') {
    hint.textContent = white
      ? `Reviewing as White (${white} marked as YOU).`
      : 'Reviewing from White\'s perspective.';
  } else if (side === 'b') {
    hint.textContent = black
      ? `Reviewing as Black (${black} marked as YOU, board flipped).`
      : 'Reviewing from Black\'s perspective (board flipped).';
  } else {
    // Smart Auto preview
    if (!raw.trim()) {
      hint.textContent = 'Auto matches your saved Chess.com/Lichess username, or uses Study Mode for other players\' games.';
      return;
    }
    const resolved = detectUserColorForPgn(raw, 'auto');
    if (resolved === 'w') {
      hint.textContent = `Auto detected: You are White (${white}).`;
    } else if (resolved === 'b') {
      hint.textContent = `Auto detected: You are Black (${black}, board will flip).`;
    } else {
      hint.textContent = hasNames
        ? `Auto detected: Study Mode (${white || 'White'} vs ${black || 'Black'}, neutral review).`
        : 'Auto detected: Study Mode (no saved player match, neutral review).';
    }
  }
}

async function runFullReviewFromPgn(rawPgn, { side = 'auto', depth = settings.depth || 16 } = {}) {
  if (!rawPgn || !rawPgn.trim()) {
    const errEl = document.getElementById('pgnErrorText');
    if (errEl) {
      errEl.textContent = 'Please paste a PGN or upload a .pgn file first.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  const overlay = document.getElementById('analyzeOverlay');
  const bar = document.getElementById('analyzeBar');
  const pctEl = document.getElementById('analyzePct');
  const lblEl = document.getElementById('analyzeLabel');
  const evEl = document.getElementById('analyzeEvalPreview');

  closeModals();
  overlay.classList.remove('hidden');
  bar.style.width = '2%';
  pctEl.textContent = '0%';
  lblEl.textContent = 'Booting Stockfish 19 WASM...';
  evEl.textContent = '';

  const userColor = detectUserColorForPgn(rawPgn, side);

  try {
    const review = await analyzePgnWithStockfish(rawPgn, {
      depth,
      onProgress: ({ done, total, label, lastEval }) => {
        const pct = Math.min(99, Math.round((done / Math.max(1, total)) * 100));
        bar.style.width = `${Math.max(3, pct)}%`;
        pctEl.textContent = `${pct}%`;
        if (label) lblEl.textContent = label;
        if (lastEval) evEl.textContent = lastEval;
      }
    });

    const coachBundle = generateBuiltInCoachBundle(review, userColor);
    saveToHistory(review, coachBundle, userColor);
    overlay.classList.add('hidden');
    loadReview(review, coachBundle, userColor, 0);
  } catch (err) {
    overlay.classList.add('hidden');
    if (!String(err.message || '').includes('cancelled')) {
      openImportModal('pgn');
      const errEl = document.getElementById('pgnErrorText');
      errEl.textContent = err.message || 'Analysis failed.';
      errEl.classList.remove('hidden');
    }
  }
}

// ---------- Chess.com Public API Lookup ----------
async function fetchChessComGames(username) {
  const user = username.trim().toLowerCase();
  const statusEl = document.getElementById('chessComStatus');
  const listEl = document.getElementById('chessComGamesList');
  const fetchBtn = document.getElementById('btnFetchChessCom');
  if (!user) {
    statusEl.textContent = 'Please enter a Chess.com username.';
    return;
  }
  if (chessComAbort) chessComAbort.abort();
  const controller = new AbortController();
  chessComAbort = controller;
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try { localStorage.setItem(STORAGE_KEYS.chessComUser, username.trim()); } catch (e) {}
  if (fetchBtn) { fetchBtn.disabled = true; fetchBtn.textContent = 'Fetching...'; }
  statusEl.textContent = `Fetching recent archives for ${username.trim()}...`;
  listEl.innerHTML = '';

  try {
    const archRes = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(user)}/games/archives`, { signal: controller.signal });
    if (!archRes.ok) throw new Error(`Could not find player "${username.trim()}" on Chess.com (HTTP ${archRes.status}).`);
    const archData = await archRes.json();
    const archives = archData.archives || [];
    if (!archives.length) throw new Error('No public games found for this player.');

    // Fetch up to the latest 2 monthly archives so games still show on the 1st of a new month!
    const recentArchives = archives.slice(-2).reverse();
    let games = [];
    for (const url of recentArchives) {
      const gamesRes = await fetch(url, { signal: controller.signal });
      if (!gamesRes.ok) continue;
      const gamesData = await gamesRes.json();
      const batch = (gamesData.games || []).filter(g => g.pgn).reverse();
      games = games.concat(batch);
      if (games.length >= 20) break;
    }
    if (chessComAbort !== controller) return;
    games = games.slice(0, 20);

    if (!games.length) {
      statusEl.textContent = 'No public PGN games found in the latest archives.';
      return;
    }

    statusEl.textContent = `Found ${games.length} recent game(s). Click any match to run Stockfish 19 review:`;
    listEl.innerHTML = games.map((g, i) => {
      const w = g.white?.username || 'White';
      const b = g.black?.username || 'Black';
      const wR = g.white?.rating || '';
      const bR = g.black?.rating || '';
      const isBlack = b.toLowerCase() === user;
      const myRes = isBlack ? g.black?.result : g.white?.result;
      const won = myRes === 'win';
      const badgeColor = won ? 'bg-[#81b64c]/20 text-[#81b64c]' : 'bg-[var(--content)] text-[var(--muted-foreground)]';
      const dt = g.end_time ? new Date(g.end_time * 1000).toLocaleDateString() : '';
      return `
        <button data-cc-idx="${i}" type="button" class="cc-game-btn w-full text-left px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[#81b64c] transition cursor-pointer flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-bold text-[var(--foreground)] truncate">${escapeHtml(w)} (${wR}) vs ${escapeHtml(b)} (${bR})</div>
            <div class="text-[11px] text-[var(--muted-foreground)]">${escapeHtml(g.time_class || 'chess')} · ${dt} · Playing ${isBlack ? 'Black' : 'White'}</div>
          </div>
          <span class="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase shrink-0 ${badgeColor}">${escapeHtml(myRes || '')}</span>
        </button>`;
    }).join('');

    listEl.querySelectorAll('.cc-game-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = games[parseInt(btn.dataset.ccIdx, 10)];
        if (!g || !g.pgn) return;
        const side = (g.black?.username || '').toLowerCase() === user ? 'b' : 'w';
        const depth = parseInt(document.getElementById('importDepthSelect').value, 10) || 16;
        runFullReviewFromPgn(g.pgn, { side, depth });
      });
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      if (chessComAbort === controller) statusEl.textContent = 'Request timed out. Please try again.';
      return;
    }
    statusEl.textContent = err.message || 'Failed to fetch games from Chess.com.';
  } finally {
    clearTimeout(timeoutId);
    if (chessComAbort === controller) {
      chessComAbort = null;
      if (fetchBtn) { fetchBtn.disabled = false; fetchBtn.textContent = 'Fetch Games'; }
    }
  }
}

// ---------- Lichess Public API Lookup ----------
async function fetchLichessGames(username) {
  const user = username.trim();
  const statusEl = document.getElementById('lichessStatus');
  const listEl = document.getElementById('lichessGamesList');
  const fetchBtn = document.getElementById('btnFetchLichess');
  if (!user) {
    statusEl.textContent = 'Please enter a Lichess username.';
    return;
  }
  if (lichessAbort) lichessAbort.abort();
  const controller = new AbortController();
  lichessAbort = controller;
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try { localStorage.setItem(STORAGE_KEYS.lichessUser, user); } catch (e) {}
  if (fetchBtn) { fetchBtn.disabled = true; fetchBtn.textContent = 'Fetching...'; }
  statusEl.textContent = `Fetching recent games for ${user}...`;
  listEl.innerHTML = '';

  try {
    const res = await fetch(
      `https://lichess.org/api/games/user/${encodeURIComponent(user)}?max=20&pgnInJson=true&clocks=true&opening=true`,
      { headers: { Accept: 'application/x-ndjson' }, signal: controller.signal }
    );
    if (!res.ok) throw new Error(`Could not find player "${user}" on Lichess (HTTP ${res.status}).`);
    const text = await res.text();
    if (lichessAbort !== controller) return;
    const games = text
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => { try { return JSON.parse(line); } catch (e) { return null; } })
      .filter(g => g && g.pgn);

    if (!games.length) {
      statusEl.textContent = 'No public games found for this player on Lichess.';
      return;
    }

    const userLower = user.toLowerCase();
    statusEl.textContent = `Found ${games.length} recent game(s). Click any match to run Stockfish 19 review:`;
    listEl.innerHTML = games.map((g, i) => {
      const w = g.players?.white?.user?.name || 'White';
      const b = g.players?.black?.user?.name || 'Black';
      const wR = g.players?.white?.rating || '';
      const bR = g.players?.black?.rating || '';
      const isBlack = b.toLowerCase() === userLower;
      const myColor = isBlack ? 'black' : 'white';
      const resLbl = !g.winner ? 'draw' : (g.winner === myColor ? 'win' : 'loss');
      const badgeColor = resLbl === 'win' ? 'bg-[#81b64c]/20 text-[#81b64c]' : 'bg-[var(--content)] text-[var(--muted-foreground)]';
      const dt = g.createdAt ? new Date(g.createdAt).toLocaleDateString() : '';
      return `
        <button data-li-idx="${i}" type="button" class="li-game-btn w-full text-left px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[#81b64c] transition cursor-pointer flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="text-xs font-bold text-[var(--foreground)] truncate">${escapeHtml(w)}${wR ? ` (${wR})` : ''} vs ${escapeHtml(b)}${bR ? ` (${bR})` : ''}</div>
            <div class="text-[11px] text-[var(--muted-foreground)]">${escapeHtml(g.speed || 'chess')} · ${dt} · Playing ${isBlack ? 'Black' : 'White'}</div>
          </div>
          <span class="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase shrink-0 ${badgeColor}">${resLbl}</span>
        </button>`;
    }).join('');

    listEl.querySelectorAll('.li-game-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const g = games[parseInt(btn.dataset.liIdx, 10)];
        if (!g || !g.pgn) return;
        const side = (g.players?.black?.user?.name || '').toLowerCase() === userLower ? 'b' : 'w';
        const depth = parseInt(document.getElementById('importDepthSelect').value, 10) || settings.depth || 16;
        runFullReviewFromPgn(g.pgn, { side, depth });
      });
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      if (lichessAbort === controller) statusEl.textContent = 'Request timed out. Please try again.';
      return;
    }
    statusEl.textContent = err.message || 'Failed to fetch games from Lichess.';
  } finally {
    clearTimeout(timeoutId);
    if (lichessAbort === controller) {
      lichessAbort = null;
      if (fetchBtn) { fetchBtn.disabled = false; fetchBtn.textContent = 'Fetch Games'; }
    }
  }
}

// ---------- Modals & Tabs (with Focus Trap & Restoration) ----------
function getActiveModalEl() {
  for (const id of ['importModal', 'settingsModal']) {
    const el = document.getElementById(id);
    if (el && !el.classList.contains('hidden')) return el;
  }
  return null;
}

function focusFirstInModal(modalEl) {
  if (!modalEl) return;
  const focusables = modalEl.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])');
  for (const el of focusables) {
    if (el.offsetParent !== null) { el.focus(); return; }
  }
}

function closeModals() {
  const wasOpen = !!getActiveModalEl();
  document.getElementById('importModal')?.classList.add('hidden');
  document.getElementById('settingsModal')?.classList.add('hidden');
  if (wasOpen && lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    try { lastFocusedBeforeModal.focus(); } catch (e) {}
    lastFocusedBeforeModal = null;
  }
}

function setImportTab(tabName) {
  document.querySelectorAll('.import-tab').forEach(btn => {
    const active = btn.dataset.importTab === tabName;
    btn.className = active
      ? 'import-tab inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-b-2 border-[#81b64c] text-[#81b64c] cursor-pointer transition'
      : 'import-tab inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-b-2 border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] cursor-pointer transition';
  });
  for (const t of ['pgn', 'chesscom', 'lichess', 'recent']) {
    document.getElementById(`tabPanel-${t}`)?.classList.toggle('hidden', t !== tabName);
  }
  if (tabName === 'recent') renderRecentHistoryList();
}

function syncHistoryBadges() {
  const list = loadHistory();
  const badge = document.getElementById('recentCountBadge');
  if (badge) {
    badge.textContent = String(list.length);
    badge.classList.toggle('hidden', list.length === 0);
  }
  const resumeWrap = document.getElementById('resumeLastWrap');
  const resumeLbl = document.getElementById('resumeLastLabel');
  if (resumeWrap && resumeLbl) {
    if (list.length > 0 && list[0].review) {
      resumeWrap.classList.remove('hidden');
      resumeLbl.textContent = `${list[0].white} vs ${list[0].black} (${list[0].result}) · ${list[0].opening}`;
    } else {
      resumeWrap.classList.add('hidden');
    }
  }
  const settingsCount = document.getElementById('settingsHistoryCount');
  if (settingsCount) {
    settingsCount.textContent = `${list.length} saved game${list.length === 1 ? '' : 's'} on this device`;
  }
}

function openImportModal(defaultTab = 'pgn') {
  if (!getActiveModalEl()) lastFocusedBeforeModal = document.activeElement;
  closeModals();
  document.getElementById('pgnErrorText')?.classList.add('hidden');
  document.getElementById('importDepthSelect').value = String(settings.depth || 16);
  const savedCc = safeGetStorage(STORAGE_KEYS.chessComUser);
  const ccInput = document.getElementById('chessComUserInput');
  if (ccInput && !ccInput.value && savedCc) ccInput.value = savedCc;
  const savedLi = safeGetStorage(STORAGE_KEYS.lichessUser);
  const liInput = document.getElementById('lichessUserInput');
  if (liInput && !liInput.value && savedLi) liInput.value = savedLi;
  syncHistoryBadges();
  syncMultiGamePicker();
  updatePerspectiveHint();
  setImportTab(defaultTab);
  const modal = document.getElementById('importModal');
  modal.classList.remove('hidden');
  requestAnimationFrame(() => {
    const preferred = defaultTab === 'pgn'
      ? document.getElementById('pgnInput')
      : (defaultTab === 'chesscom'
          ? document.getElementById('chessComUserInput')
          : (defaultTab === 'lichess' ? document.getElementById('lichessUserInput') : null));
    if (preferred && preferred.offsetParent !== null) preferred.focus();
    else focusFirstInModal(modal);
  });
}

function openSettingsModal() {
  if (!getActiveModalEl()) lastFocusedBeforeModal = document.activeElement;
  closeModals();
  document.getElementById('setDefaultDepth').value = String(settings.depth || 16);
  const setVoicePreset = document.getElementById('setVoicePreset');
  if (setVoicePreset) setVoicePreset.value = settings.voicePreset || DEFAULT_VOICE_PRESET;
  document.getElementById('setVoiceSpeed').value = String(voiceSpeed);
  document.getElementById('setVoiceVolume').value = String(settings.voiceVolume);
  document.getElementById('setVoiceVolumeVal').textContent = `${settings.voiceVolume}%`;
  document.getElementById('setShowBestArrow').checked = showBestArrow;
  document.getElementById('setShowThreats').checked = showThreats;
  const setTf = document.getElementById('setThinkFirst');
  if (setTf) setTf.checked = thinkFirst;
  document.getElementById('setSoundOn').checked = soundOn;
  syncHistoryBadges();
  const modal = document.getElementById('settingsModal');
  modal.classList.remove('hidden');
  requestAnimationFrame(() => focusFirstInModal(modal));
}

function renderRecentHistoryList() {
  const wrap = document.getElementById('recentGamesList');
  const list = loadHistory();
  syncHistoryBadges();
  if (!list.length) {
    wrap.innerHTML = '<div class="text-xs text-[var(--muted-foreground)] py-6 text-center">No saved reviews yet. Analyze a PGN, Chess.com, or Lichess game to save it here.</div>';
    return;
  }
  wrap.innerHTML = list.map((item, i) => `
    <button data-hist-idx="${i}" type="button" class="hist-btn w-full text-left px-3 py-2 rounded-lg bg-[var(--background)] border border-[var(--border)] hover:border-[#81b64c] transition cursor-pointer flex items-center justify-between gap-2">
      <div class="min-w-0">
        <div class="text-xs font-bold text-[var(--foreground)] truncate">${escapeHtml(item.white)} vs ${escapeHtml(item.black)} (${escapeHtml(item.result)})</div>
        <div class="text-[11px] text-[var(--muted-foreground)] truncate">${escapeHtml(item.opening)} · ${new Date(item.savedAt).toLocaleString()}</div>
      </div>
      <span class="px-2 py-0.5 rounded bg-[var(--content)] text-xs font-semibold text-[#81b64c] shrink-0">Open</span>
    </button>`).join('');

  wrap.querySelectorAll('.hist-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const entry = list[parseInt(btn.dataset.histIdx, 10)];
      if (!entry) return;
      closeModals();
      loadReview(entry.review, entry.coachBundle, entry.userColor, 0);
    });
  });
}

function escapeHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------- Wire All Controls & Events ----------
function syncVoiceToggleUi() {
  const btn = document.getElementById('btnCoachVoice');
  btn.innerHTML = voiceEngine.enabled ? `${UI_ICONS.micOn}<span>Coach: ON</span>` : `${UI_ICONS.micOff}<span>Coach: OFF</span>`;
  btn.className = voiceEngine.enabled
    ? 'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold bg-[#81b64c]/15 text-[#81b64c] border border-[#81b64c]/40 hover:bg-[#81b64c]/25 transition cursor-pointer'
    : 'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)] transition cursor-pointer';
}

function syncToolbarTogglesUi() {
  const speedBtn = document.getElementById('btnVoiceSpeed');
  if (speedBtn) speedBtn.textContent = `${voiceSpeed.toFixed(2)}×`;

  const sfxBtn = document.getElementById('btnSound');
  if (sfxBtn) {
    sfxBtn.innerHTML = soundOn
      ? `${UI_ICONS.sfxOn}<span class="hidden min-[1080px]:inline">SFX</span>`
      : `${UI_ICONS.sfxOff}<span class="hidden min-[1080px]:inline">Muted</span>`;
    sfxBtn.style.opacity = soundOn ? '1' : '0.6';
  }

  const thBtn = document.getElementById('btnThreats');
  if (thBtn) {
    thBtn.className = showThreats
      ? 'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold bg-[#ca3431]/20 text-[#ff7769] border border-[#ca3431]/50 cursor-pointer transition'
      : 'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-[var(--card)] border border-[var(--border)] hover:border-[var(--primary)] cursor-pointer transition';
  }

  const tfBtn = document.getElementById('btnThinkFirst');
  if (tfBtn) {
    tfBtn.className = thinkFirst
      ? 'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold bg-[#1baca6]/20 text-[#2dd4bf] border border-[#1baca6]/55 cursor-pointer transition'
      : 'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-[var(--card)] border border-[var(--border)] hover:border-[#1baca6] cursor-pointer transition';
  }

  const arBtn = document.getElementById('btnArrowTop');
  if (arBtn) {
    arBtn.innerHTML = showBestArrow
      ? `${UI_ICONS.arrow}<span class="hidden min-[1080px]:inline">Best Arrow</span><span class="min-[1080px]:hidden">Arrow</span>`
      : `${UI_ICONS.arrow}<span class="hidden min-[1080px]:inline">Arrow: OFF</span><span class="min-[1080px]:hidden">Off</span>`;
    arBtn.className = showBestArrow
      ? 'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold bg-[#81b64c]/15 text-[#81b64c] border border-[#81b64c]/40 hover:bg-[#81b64c]/25 transition cursor-pointer'
      : 'inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)] transition cursor-pointer';
  }
}

function bindEvents() {
  // Header buttons & modal backdrop close
  document.getElementById('btnOpenImport').addEventListener('click', () => openImportModal('pgn'));
  document.getElementById('btnStartReviewInline').addEventListener('click', () => openImportModal('pgn'));
  document.getElementById('perspectivePill')?.addEventListener('click', () => {
    if (!REVIEW_DATA) return;
    const order = ['w', 'b', 'none'];
    const nextColor = order[(order.indexOf(USER_COLOR) + 1) % order.length];
    const freshBundle = generateBuiltInCoachBundle(REVIEW_DATA, nextColor);
    const keepPly = currentPly;
    loadReview(REVIEW_DATA, freshBundle, nextColor, keepPly);
    saveToHistory(REVIEW_DATA, freshBundle, nextColor);
  });
  document.getElementById('btnCloseImport').addEventListener('click', closeModals);
  document.getElementById('btnOpenSettings').addEventListener('click', openSettingsModal);
  document.getElementById('btnCloseSettings').addEventListener('click', closeModals);
  document.getElementById('importModal').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeModals(); });
  document.getElementById('settingsModal').addEventListener('click', (e) => { if (e.target === e.currentTarget) closeModals(); });
  document.getElementById('btnCancelAnalysis').addEventListener('click', () => {
    cancelActiveAnalysis();
    document.getElementById('analyzeOverlay').classList.add('hidden');
  });

  document.querySelectorAll('.import-tab').forEach(btn => {
    btn.addEventListener('click', () => setImportTab(btn.dataset.importTab));
  });

  // PGN File Upload & Drag-and-Drop
  const loadPgnFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const pgnArea = document.getElementById('pgnInput');
      if (pgnArea) pgnArea.value = String(reader.result || '').trim();
      document.getElementById('pgnErrorText')?.classList.add('hidden');
      syncMultiGamePicker();
      updatePerspectiveHint();
    };
    reader.readAsText(file);
  };
  document.getElementById('pgnFileInput')?.addEventListener('change', (e) => {
    loadPgnFile(e.target.files?.[0]);
    e.target.value = '';
  });
  const pgnArea = document.getElementById('pgnInput');
  if (pgnArea) {
    pgnArea.addEventListener('input', () => {
      syncMultiGamePicker();
      updatePerspectiveHint();
    });
    pgnArea.addEventListener('dragover', (e) => {
      e.preventDefault();
      pgnArea.classList.add('border-[#81b64c]');
    });
    pgnArea.addEventListener('dragleave', () => pgnArea.classList.remove('border-[#81b64c]'));
    pgnArea.addEventListener('drop', (e) => {
      e.preventDefault();
      pgnArea.classList.remove('border-[#81b64c]');
      const file = e.dataTransfer?.files?.[0];
      if (file) loadPgnFile(file);
    });
  }

  document.getElementById('multiGameSelect')?.addEventListener('change', updatePerspectiveHint);
  document.getElementById('importSideSelect')?.addEventListener('change', updatePerspectiveHint);

  document.getElementById('btnRunPgnReview').addEventListener('click', () => {
    const pgn = getSelectedPgnText();
    const side = document.getElementById('importSideSelect').value;
    const depth = parseInt(document.getElementById('importDepthSelect').value, 10) || 16;
    settings.depth = depth;
    saveSettings(settings);
    runFullReviewFromPgn(pgn, { side, depth });
  });

  document.getElementById('btnResumeLast')?.addEventListener('click', () => {
    const list = loadHistory();
    if (!list.length || !list[0].review) return;
    closeModals();
    loadReview(list[0].review, list[0].coachBundle, list[0].userColor, 0);
  });

  document.getElementById('btnFetchChessCom').addEventListener('click', () => {
    fetchChessComGames(document.getElementById('chessComUserInput').value);
  });
  document.getElementById('chessComUserInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') fetchChessComGames(e.target.value);
  });

  document.getElementById('btnFetchLichess').addEventListener('click', () => {
    fetchLichessGames(document.getElementById('lichessUserInput').value);
  });
  document.getElementById('lichessUserInput').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') fetchLichessGames(e.target.value);
  });

  const clearSavedHistory = () => {
    try { localStorage.removeItem(STORAGE_KEYS.history); } catch (e) {}
    renderRecentHistoryList();
  };
  document.getElementById('btnClearHistory').addEventListener('click', clearSavedHistory);
  document.getElementById('btnClearHistorySettings').addEventListener('click', clearSavedHistory);

  // Settings events (live sync + persistence)
  document.getElementById('setDefaultDepth').addEventListener('change', (e) => {
    settings.depth = parseInt(e.target.value, 10) || 16;
    document.getElementById('importDepthSelect').value = String(settings.depth);
    saveSettings(settings);
  });
  document.getElementById('setVoicePreset')?.addEventListener('change', (e) => {
    settings.voicePreset = e.target.value || DEFAULT_VOICE_PRESET;
    voiceEngine.setVoicePreset(settings.voicePreset);
    saveSettings(settings);
  });
  document.getElementById('btnTestVoice')?.addEventListener('click', () => {
    const btn = document.getElementById('btnTestVoice');
    if (!voiceEngine.enabled) {
      voiceEngine.enabled = true;
      syncVoiceToggleUi();
    }
    if (btn) btn.textContent = 'Loading...';
    voiceEngine.speak('Queen to D six walks straight into E five, a pawn fork hitting your queen and knight.', {
      delayMs: 0,
      emotionKey: 'calm',
      onDone: () => { if (btn) btn.textContent = 'Test Voice'; }
    });
    setTimeout(() => {
      if (btn && btn.textContent === 'Loading...' && voiceEngine.speaking) btn.textContent = 'Speaking...';
    }, 350);
  });
  document.getElementById('setVoiceSpeed').addEventListener('change', (e) => {
    voiceSpeed = parseFloat(e.target.value) || 1.0;
    settings.voiceSpeed = voiceSpeed;
    voiceEngine.setSpeed(voiceSpeed);
    syncToolbarTogglesUi();
    saveSettings(settings);
  });
  document.getElementById('setVoiceVolume').addEventListener('input', (e) => {
    const vol = Math.max(25, Math.min(100, parseInt(e.target.value, 10) || 75));
    settings.voiceVolume = vol;
    document.getElementById('setVoiceVolumeVal').textContent = `${vol}%`;
    voiceEngine.setVolume(vol / 100);
    saveSettings(settings);
  });
  document.getElementById('setShowBestArrow').addEventListener('change', (e) => {
    showBestArrow = !!e.target.checked;
    settings.showBestArrow = showBestArrow;
    syncToolbarTogglesUi();
    renderArrows();
    saveSettings(settings);
  });
  document.getElementById('setShowThreats').addEventListener('change', (e) => {
    showThreats = !!e.target.checked;
    settings.showThreats = showThreats;
    syncToolbarTogglesUi();
    renderBoard();
    saveSettings(settings);
  });
  document.getElementById('setThinkFirst')?.addEventListener('change', (e) => {
    thinkFirst = !!e.target.checked;
    settings.thinkFirst = thinkFirst;
    syncToolbarTogglesUi();
    saveSettings(settings);
  });
  document.getElementById('setSoundOn').addEventListener('change', (e) => {
    soundOn = !!e.target.checked;
    settings.soundOn = soundOn;
    syncToolbarTogglesUi();
    saveSettings(settings);
  });
  document.getElementById('setAvatarFile').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        try {
          const size = 320;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const minDim = Math.min(img.width, img.height);
          const sx = (img.width - minDim) / 2;
          const sy = (img.height - minDim) / 2;
          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
          const compactUrl = canvas.toDataURL('image/webp', 0.88);
          try { localStorage.setItem(STORAGE_KEYS.customAvatar, compactUrl); } catch (err) {}
          avatarCtrl.mount(compactUrl);
          if (REVIEW_DATA) refreshAvatarEmotion();
          else avatarCtrl.apply({ key: 'calm', label: 'Ready' });
        } catch (err) {
          try { localStorage.setItem(STORAGE_KEYS.customAvatar, rawUrl); } catch (err2) {}
          avatarCtrl.mount(rawUrl);
          if (REVIEW_DATA) refreshAvatarEmotion();
          else avatarCtrl.apply({ key: 'calm', label: 'Ready' });
        }
      };
      img.onerror = () => {
        e.target.value = '';
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
  document.getElementById('btnResetAvatar').addEventListener('click', () => {
    try { localStorage.removeItem(STORAGE_KEYS.customAvatar); } catch (err) {}
    avatarCtrl.mount('');
    if (REVIEW_DATA) refreshAvatarEmotion();
    else avatarCtrl.apply({ key: 'calm', label: 'Ready' });
  });
  document.getElementById('btnToggleTheme').addEventListener('click', () => {
    settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
    applyTheme(settings.theme);
    saveSettings(settings);
  });
  document.getElementById('btnSaveSettings').addEventListener('click', closeModals);

  // Coach voice & top toggles (keep Auto-Play / Show Moves Auto running smoothly when muting!)
  document.getElementById('btnCoachVoice').addEventListener('click', () => {
    voiceEngine.enabled = !voiceEngine.enabled;
    syncVoiceToggleUi();
    if (!voiceEngine.enabled) {
      voiceEngine.stop();
      if (isAutoPlaying) {
        if (playTimer) clearTimeout(playTimer);
        playTimer = setTimeout(scheduleNextAutoStep, 650);
      } else if (pvAutoRunning && pvPreview) {
        if (pvAutoTimer) clearTimeout(pvAutoTimer);
        pvAutoTimer = setTimeout(scheduleNextPvAutoStep, PV_AUTO_MS);
      }
    } else if (REVIEW_DATA) {
      speakCurrentContext(0);
    }
  });
  document.getElementById('btnVoiceSpeed').addEventListener('click', () => {
    const idx = (VOICE_SPEEDS.indexOf(voiceSpeed) + 1) % VOICE_SPEEDS.length;
    voiceSpeed = VOICE_SPEEDS[idx];
    settings.voiceSpeed = voiceSpeed;
    voiceEngine.setSpeed(voiceSpeed);
    syncToolbarTogglesUi();
    saveSettings(settings);
  });
  document.getElementById('btnSound').addEventListener('click', () => {
    soundOn = !soundOn;
    settings.soundOn = soundOn;
    syncToolbarTogglesUi();
    saveSettings(settings);
  });
  document.getElementById('btnThreats').addEventListener('click', () => {
    showThreats = !showThreats;
    settings.showThreats = showThreats;
    syncToolbarTogglesUi();
    saveSettings(settings);
    renderBoard();
  });
  document.getElementById('btnThinkFirst')?.addEventListener('click', () => {
    thinkFirst = !thinkFirst;
    settings.thinkFirst = thinkFirst;
    syncToolbarTogglesUi();
    saveSettings(settings);
  });
  document.getElementById('btnArrowTop').addEventListener('click', () => {
    showBestArrow = !showBestArrow;
    settings.showBestArrow = showBestArrow;
    syncToolbarTogglesUi();
    saveSettings(settings);
    renderArrows();
  });
  document.getElementById('btnFlipTop').addEventListener('click', () => {
    flipped = !flipped;
    renderBoard();
    renderEvalBar();
  });

  // Navigation bar
  document.getElementById('btnStart').addEventListener('click', () => goToPly(0));
  document.getElementById('btnPrev').addEventListener('click', () => pvPreview ? stepPv(-1) : goToPly(currentPly - 1));
  document.getElementById('btnNext').addEventListener('click', () => pvPreview ? stepPv(1) : goToPly(currentPly + 1));
  document.getElementById('btnEnd').addEventListener('click', () => REVIEW_DATA && goToPly(REVIEW_DATA.moves.length));
  document.getElementById('btnPlay').addEventListener('click', togglePlay);
  document.getElementById('btnDrillMode').addEventListener('click', jumpToNextDrill);
  document.getElementById('btnNextKey').addEventListener('click', () => {
    if (!REVIEW_DATA || !REVIEW_DATA.key_moments.length) return;
    const next = REVIEW_DATA.key_moments.find(p => p > currentPly) || REVIEW_DATA.key_moments[0];
    goToPly(next);
  });

  // Coach Card controls (Speak / Avatar click auto-enables voice if muted)
  const triggerSpeakNow = () => {
    if (!REVIEW_DATA) { openImportModal('pgn'); return; }
    if (!voiceEngine.enabled) {
      voiceEngine.enabled = true;
      syncVoiceToggleUi();
    }
    speakCurrentContext(0);
  };
  document.getElementById('btnReplayCoach').addEventListener('click', triggerSpeakNow);
  document.getElementById('btnSpeakNow').addEventListener('click', triggerSpeakNow);
  document.getElementById('btnRetry').addEventListener('click', startRetry);
  document.getElementById('retryHint').addEventListener('click', () => {
    if (!retryState || retryState.solved) return;
    clearRetrySnapTimer();
    retryState.wrongPreviewUci = null;
    const fromSq = retryState.bestUci.slice(0, 2);
    const toSq = retryState.bestUci.slice(2, 4);
    const misses = retryState.wrongCount || 0;

    if (retryState.hintLevel === 0) {
      retryState.hintLevel = 1;
      retryState.selectedSq = fromSq;
      const hintLine = misses >= 4
        ? `Thank goodness you clicked Hint! Take a closer look at the piece on ${sqToSpoken(fromSq)}.`
        : `Take a closer look at the piece on ${sqToSpoken(fromSq)}.`;
      retryState.lastFeedback = hintLine;
      retryState.lastSpoken = hintLine;
      document.getElementById('retryBannerText').textContent = `Hint: Move the piece on ${fromSq.toUpperCase()}!`;
      const coachText = document.getElementById('coachText');
      if (coachText) coachText.textContent = hintLine;
      const emo = misses >= 4 ? { key: 'wince', label: 'Finally, Hint!' } : { key: 'amused', label: 'Quick Hint' };
      syncRetryHintButtonUi();
      refreshAvatarEmotion(emo);
      voiceEngine.speak(hintLine, { delayMs: 0, emotionKey: emo.key });
      renderBoard();
    } else if (retryState.hintLevel === 1) {
      retryState.hintLevel = 2;
      retryState.selectedSq = fromSq;
      const showLine = `Follow the green arrow: play ${retryState.bestSan} to finish the drill!`;
      const showSpoken = `Follow the green arrow and play ${sanToSpoken(retryState.bestSan)} to finish the drill!`;
      retryState.lastFeedback = showLine;
      retryState.lastSpoken = showSpoken;
      document.getElementById('retryBannerText').textContent = `Follow the green arrow: ${retryState.bestSan}`;
      const coachText = document.getElementById('coachText');
      if (coachText) coachText.textContent = showLine;
      syncRetryHintButtonUi();
      refreshAvatarEmotion({ key: 'approving', label: 'Follow Arrow' });
      voiceEngine.speak(showSpoken, { delayMs: 0, emotionKey: 'approving' });
      renderBoard();
    }
  });
  document.getElementById('retryNextDrill').addEventListener('click', jumpToNextDrill);
  document.getElementById('retryExit').addEventListener('click', exitRetry);
  document.getElementById('btnPreviewLine').addEventListener('click', () => enterPvPreview());
  document.getElementById('btnPvPrevRight').addEventListener('click', () => stepPv(-1));
  document.getElementById('btnPvNextRight').addEventListener('click', () => stepPv(1));
  document.getElementById('btnPvAutoRight').addEventListener('click', togglePvAuto);
  document.getElementById('btnPvExitRight').addEventListener('click', exitPvPreview);

  // Interactive Motif Pill & Dual-Coding Clickable Coach Tokens (hover previews, click locks/toggles!)
  const motifPillEl = document.getElementById('coachMotifPill');
  motifPillEl?.addEventListener('click', () => {
    const move = getActiveMove();
    const vis = move?.insight?.visuals;
    if (!vis || (!vis.arrows?.length && !vis.highlights?.length)) return;
    if (activeMotifOverlay && activeMotifOverlay.locked && activeMotifOverlay.key === 'pill') {
      clearMotifOverlay(true);
    } else {
      clearMotifOverlay(false);
      activeMotifOverlay = { arrows: vis.arrows || [], highlights: vis.highlights || [], locked: true, key: 'pill' };
      motifPillEl.classList.add('ring-2', 'ring-[#2dd4bf]');
      renderBoard(false);
    }
  });
  motifPillEl?.addEventListener('mouseenter', () => {
    if (activeMotifOverlay && activeMotifOverlay.locked) return;
    const move = getActiveMove();
    const vis = move?.insight?.visuals;
    if (!vis || (!vis.arrows?.length && !vis.highlights?.length)) return;
    activeMotifOverlay = { arrows: vis.arrows || [], highlights: vis.highlights || [], locked: false, key: 'pill' };
    renderBoard(false);
  });
  motifPillEl?.addEventListener('mouseleave', () => {
    if (activeMotifOverlay && !activeMotifOverlay.locked) clearMotifOverlay(true);
  });

  const coachTextEl = document.getElementById('coachText');
  coachTextEl?.addEventListener('click', (e) => {
    const tok = e.target.closest('.coach-tok');
    if (!tok) return;
    const move = getActiveMove();
    const overlay = buildOverlayForToken(tok, move);
    if (!overlay) return;
    const tokKey = `${tok.dataset.tok || ''}:${tok.dataset.uci || ''}:${tok.dataset.sq || ''}:${tok.textContent}`;
    if (activeMotifOverlay && activeMotifOverlay.locked && activeMotifOverlay.key === tokKey) {
      clearMotifOverlay(true);
    } else {
      clearMotifOverlay(false);
      activeMotifOverlay = { ...overlay, locked: true, key: tokKey };
      tok.classList.add('coach-tok-active');
      renderBoard(false);
    }
  });
  coachTextEl?.addEventListener('mouseover', (e) => {
    if (activeMotifOverlay && activeMotifOverlay.locked) return;
    const tok = e.target.closest('.coach-tok');
    if (!tok) return;
    const move = getActiveMove();
    const overlay = buildOverlayForToken(tok, move);
    if (!overlay) return;
    activeMotifOverlay = { ...overlay, locked: false, key: 'hover' };
    renderBoard(false);
  });
  coachTextEl?.addEventListener('mouseout', (e) => {
    if (!e.target.closest('.coach-tok')) return;
    if (activeMotifOverlay && !activeMotifOverlay.locked) clearMotifOverlay(true);
  });

  // Bottom-Left Summary | Insights Tabs & Insights Click Actions
  document.querySelectorAll('.left-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => setLeftTab(btn.dataset.leftTab));
  });
  document.getElementById('panelInsights')?.addEventListener('click', (e) => {
    const drillBtn = e.target.closest('#btnInsightsDrill');
    if (drillBtn) { jumpToNextDrill(); return; }
    const bucketBtn = e.target.closest('.insight-bucket-btn');
    if (!bucketBtn || !REVIEW_DATA?.insights) return;
    const bKey = bucketBtn.dataset.bucket;
    const bucket = REVIEW_DATA.insights.buckets.find(b => b.key === bKey);
    if (!bucket || !bucket.plies.length) return;
    const idx = (bucketCycleIdx[bKey] || 0) % bucket.plies.length;
    bucketCycleIdx[bKey] = idx + 1;
    goToPly(bucket.plies[idx]);
  });

  // Best line inline token clicks & hover
  const bestLineMoves = document.getElementById('bestLineMoves');
  bestLineMoves.addEventListener('click', (e) => {
    const tok = e.target.closest('.pv-token');
    if (!tok) return;
    const idx = parseInt(tok.dataset.pvIdx, 10);
    if (pvPreview) {
      stopPvAuto();
      const prevBoard = idx === 0 ? getParsedBoard(getFenBeforePly(currentPly)) : pvPreview.boards[idx - 1];
      const uci = pvPreview.movesUci[idx];
      const san = pvPreview.movesSan[idx];
      const cap = (idx > pvPreview.stepIndex) ? findCapturedPieceOnMove(prevBoard, uci) : null;
      pvPreview.stepIndex = idx;
      playBoardSfx(soundOn, { s: san }, soundForSan(san), { pan: panForSq(uci.slice(2, 4)) });
      syncPvControlsUi();
      renderBoard(true, { isCapture: !!cap });
      if (cap) triggerGhostCaptureFx(cap.piece, cap.sq, uci.slice(0, 2));
      speakCurrentContext(90);
    } else {
      enterPvPreview(idx);
    }
  });
  bestLineMoves.addEventListener('mouseover', (e) => {
    const tok = e.target.closest('.pv-token');
    if (!tok || pvPreview) return;
    hoverPvIdx = parseInt(tok.dataset.pvIdx, 10);
    renderArrows();
  });
  bestLineMoves.addEventListener('mouseleave', () => {
    if (hoverPvIdx !== null) { hoverPvIdx = null; renderArrows(); }
  });

  // Charts collapse & mode switches (clicking active tab toggles closed!)
  document.getElementById('btnToggleChart').addEventListener('click', () => setChartOpen(!chartOpen));
  document.getElementById('graphHoverReadout').addEventListener('click', () => { if (!chartOpen) setChartOpen(true); });
  document.getElementById('btnGraphEval').addEventListener('click', () => {
    if (!chartOpen) { graphMode = 'eval'; buildGraphSvg(); setChartOpen(true); }
    else if (graphMode !== 'eval') { graphMode = 'eval'; buildGraphSvg(); }
    else setChartOpen(false);
  });
  document.getElementById('btnGraphTime').addEventListener('click', () => {
    if (!chartOpen) { graphMode = 'time'; buildGraphSvg(); setChartOpen(true); }
    else if (graphMode !== 'time') { graphMode = 'time'; buildGraphSvg(); }
    else setChartOpen(false);
  });

  // Delegated clicks, right-click study arrows/highlights & Retry Drill drag-and-drop
  const boardGrid = document.getElementById('boardGrid');
  let rClickFromSq = null;
  let dragRetry = null;
  let dragGhostEl = null;
  let suppressNextBoardClick = false;

  const sqFromPoint = (clientX, clientY) => {
    const el = document.elementFromPoint(clientX, clientY);
    const cell = el ? el.closest('[data-sq]') : null;
    return cell ? cell.dataset.sq : null;
  };

  boardGrid.addEventListener('contextmenu', (e) => e.preventDefault());
  boardGrid.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('[data-sq]');
    if (!cell) return;
    const sq = cell.dataset.sq;

    // Right-click: draw study arrow or highlight square
    if (e.button === 2) {
      rClickFromSq = sq;
      return;
    }

    // Left-click: clear user markings; arm drag-and-drop (6px threshold so plain clicks never flicker)
    if (e.button === 0) {
      if (userHighlights.size > 0 || userArrows.length > 0) {
        userHighlights.clear();
        userArrows = [];
        renderBoard();
      }
      if (retryState && !retryState.solved && !retryState.wrongPreviewUci) {
        const board = getParsedBoard(retryState.fenBefore);
        const pc = board[sq];
        if (pc && pc[0] === retryState.moverColor) {
          const rect = cell.getBoundingClientRect();
          dragRetry = {
            fromSq: sq,
            originCell: cell,
            pc,
            startX: e.clientX,
            startY: e.clientY,
            width: rect.width,
            height: rect.height,
            pointerId: e.pointerId,
            captured: false
          };
        }
      }
    }
  });

  boardGrid.addEventListener('pointermove', (e) => {
    if (!dragRetry) return;
    if (!dragGhostEl) {
      if (Math.hypot(e.clientX - dragRetry.startX, e.clientY - dragRetry.startY) < 6) return;
      try {
        boardGrid.setPointerCapture(dragRetry.pointerId);
        dragRetry.captured = true;
      } catch (err) {}
      // Show legal move dots immediately on drag start & hide stationary piece under cursor
      if (retryState && !retryState.solved && retryState.selectedSq !== dragRetry.fromSq) {
        retryState.selectedSq = dragRetry.fromSq;
        renderBoard();
      }
      const originSlot = dragRetry.originCell?.querySelector('.piece-slot');
      if (originSlot) originSlot.style.opacity = '0.18';
      const ghost = document.createElement('div');
      ghost.className = 'fixed pointer-events-none z-50';
      ghost.style.width = `${dragRetry.width}px`;
      ghost.style.height = `${dragRetry.height}px`;
      ghost.style.opacity = '0.95';
      ghost.style.transform = 'scale(1.12)';
      ghost.innerHTML = PIECE_SVGS[dragRetry.pc] || '';
      document.body.appendChild(ghost);
      dragGhostEl = ghost;
    }
    dragGhostEl.style.left = `${e.clientX - dragRetry.width / 2}px`;
    dragGhostEl.style.top = `${e.clientY - dragRetry.height / 2}px`;
  });

  const finishBoardPointer = (e) => {
    if (e.type === 'pointercancel') {
      rClickFromSq = null;
    } else if (e.button === 2 && rClickFromSq) {
      const toSq = sqFromPoint(e.clientX, e.clientY);
      if (toSq) {
        if (toSq === rClickFromSq) {
          if (userHighlights.has(toSq)) userHighlights.delete(toSq);
          else userHighlights.add(toSq);
          renderBoard();
        } else {
          const arrow = rClickFromSq + toSq;
          const idx = userArrows.indexOf(arrow);
          if (idx >= 0) userArrows.splice(idx, 1);
          else userArrows.push(arrow);
          renderArrows();
        }
      }
      rClickFromSq = null;
      return;
    }

    if (dragRetry) {
      const { fromSq, originCell, pointerId, captured } = dragRetry;
      const wasDragged = !!dragGhostEl;
      dragRetry = null;
      if (dragGhostEl) { dragGhostEl.remove(); dragGhostEl = null; }
      const originSlot = originCell?.querySelector('.piece-slot');
      if (originSlot) originSlot.style.opacity = '';
      if (captured) {
        try { boardGrid.releasePointerCapture(pointerId); } catch (err) {}
      }
      if (wasDragged && e.type !== 'pointercancel' && retryState && !retryState.solved) {
        const toSq = sqFromPoint(e.clientX, e.clientY);
        if (toSq && toSq !== fromSq) {
          suppressNextBoardClick = true;
          submitRetryAttempt(fromSq, toSq);
        }
      }
    }
  };
  boardGrid.addEventListener('pointerup', finishBoardPointer);
  boardGrid.addEventListener('pointercancel', finishBoardPointer);

  boardGrid.addEventListener('click', (e) => {
    if (suppressNextBoardClick) { suppressNextBoardClick = false; return; }
    const cell = e.target.closest('[data-sq]');
    const sq = cell ? cell.dataset.sq : sqFromPoint(e.clientX, e.clientY);
    if (sq) handleBoardSquareClick(sq);
  });
  document.getElementById('keyMomentChips').addEventListener('click', (e) => {
    const chip = e.target.closest('.km-chip');
    if (chip) goToPly(parseInt(chip.dataset.ply, 10));
  });
  document.getElementById('movesList').addEventListener('click', (e) => {
    const btn = e.target.closest('.mv-item');
    if (btn) goToPly(parseInt(btn.dataset.ply, 10));
  });
  document.getElementById('classBreakdown').addEventListener('click', (e) => {
    const btn = e.target.closest('.cls-jump');
    if (!btn || !REVIEW_DATA) return;
    const side = btn.dataset.side, cls = btn.dataset.cls;
    const matches = REVIEW_DATA.moves.filter(m => m.c === side && m.cl === cls);
    if (!matches.length) return;
    const key = `${side}_${cls}`;
    const idx = (classCycleIdx[key] || 0) % matches.length;
    classCycleIdx[key] = idx + 1;
    goToPly(matches[idx].p);
  });
  document.querySelectorAll('.move-filter').forEach(btn => {
    btn.addEventListener('click', () => {
      moveFilter = btn.dataset.filter;
      buildMovesList();
    });
  });
  document.getElementById('btnCopyPgn').addEventListener('click', async (e) => {
    if (!REVIEW_DATA) return;
    const btn = e.currentTarget;
    const h = REVIEW_DATA.headers || {};
    const fmtEvalPgn = (s) => {
      if (!s) return '0.00';
      if (s.startsWith('#')) return '#0';
      if (s.includes('M')) return s.replace(/([+-])M(\d+)/, (_, sg, n) => `#${sg === '-' ? '-' : ''}${n}`);
      return s;
    };
    const pgnMoves = REVIEW_DATA.moves.map(m => {
      const clkTag = m.clk ? `[%clk ${m.clk}]` : '';
      return `${m.c === 'w' ? m.n + '. ' : ''}${m.s} {[%eval ${fmtEvalPgn(m.ea)}]${clkTag} ${CLASS_META[m.cl].label}}`;
    }).join(' ');
    const escPgnTag = (v) => String(v || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const isCustomFen = !!(REVIEW_DATA.start_fen && REVIEW_DATA.start_fen !== START_FEN);
    const full = [
      `[Event "${escPgnTag(h.Event || 'Chess Game')}"]`,
      `[Site "${escPgnTag(h.Site || 'Skarp')}"]`,
      `[Date "${escPgnTag(h.Date || '')}"]`,
      `[White "${escPgnTag(REVIEW_DATA.white.name)}"]`,
      `[Black "${escPgnTag(REVIEW_DATA.black.name)}"]`,
      ...(REVIEW_DATA.white.elo && REVIEW_DATA.white.elo !== '—' ? [`[WhiteElo "${escPgnTag(REVIEW_DATA.white.elo)}"]`] : []),
      ...(REVIEW_DATA.black.elo && REVIEW_DATA.black.elo !== '—' ? [`[BlackElo "${escPgnTag(REVIEW_DATA.black.elo)}"]`] : []),
      `[ECO "${escPgnTag(REVIEW_DATA.opening.eco)}"]`,
      `[Opening "${escPgnTag(REVIEW_DATA.opening.name)}"]`,
      `[Result "${escPgnTag(h.Result || '*')}"]`,
      ...(h.Termination ? [`[Termination "${escPgnTag(h.Termination)}"]`] : []),
      ...(isCustomFen ? ['[SetUp "1"]', `[FEN "${escPgnTag(REVIEW_DATA.start_fen)}"]`] : []),
      `[Annotator "Stockfish 19"]`,
      '',
      `${pgnMoves} ${h.Result || '*'}`
    ].join('\n');

    let copied = false;
    try {
      await navigator.clipboard.writeText(full);
      copied = true;
    } catch (err) {
      try {
        const ta = document.createElement('textarea');
        ta.value = full;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (err2) {}
    }
    btn.textContent = copied ? 'Copied!' : 'Failed';
    setTimeout(() => { btn.textContent = 'Copy PGN'; }, 1400);
  });

  // Keyboard shortcuts & modal focus trap (disabled while typing inside inputs/textareas)
  window.addEventListener('keydown', (e) => {
    const activeModal = getActiveModalEl();
    if (activeModal) {
      if (e.key === 'Escape') {
        closeModals();
        return;
      }
      if (e.key === 'Tab') {
        const focusables = Array.from(activeModal.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'))
          .filter(el => el.offsetParent !== null);
        if (focusables.length) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      }
      return;
    }

    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'ArrowRight') { e.preventDefault(); pvPreview ? stepPv(1) : goToPly(currentPly + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); pvPreview ? stepPv(-1) : goToPly(currentPly - 1); }
    else if (e.key === 'Home') { e.preventDefault(); goToPly(0); }
    else if (e.key === 'End' && REVIEW_DATA) { e.preventDefault(); goToPly(REVIEW_DATA.moves.length); }
    else if (e.key === ' ') { e.preventDefault(); pvPreview ? togglePvAuto() : togglePlay(); }
    else if (e.key === 'Escape') { if (pvPreview) exitPvPreview(); else if (retryState) exitRetry(); }
    else if (e.key === 'r' || e.key === 'R') triggerSpeakNow();
    else if (e.key === 'f' || e.key === 'F') { flipped = !flipped; renderBoard(); renderEvalBar(); }
    else if (e.key === 'a' || e.key === 'A') document.getElementById('btnArrowTop').click();
    else if (e.key === 't' || e.key === 'T') document.getElementById('btnThreats').click();
    else if (e.key === 'q' || e.key === 'Q') document.getElementById('btnThinkFirst')?.click();
    else if (e.key === 'v' || e.key === 'V') document.getElementById('btnCoachVoice').click();
    else if (e.key === 'd' || e.key === 'D') jumpToNextDrill();
    else if (e.key === 'k' || e.key === 'K') document.getElementById('btnNextKey')?.click();
    else if (e.key === 's' || e.key === 'S') {
      if (pvPreview) exitPvPreview();
      else {
        const pvBtn = document.getElementById('btnPreviewLine');
        if (pvBtn && !pvBtn.classList.contains('hidden')) enterPvPreview();
      }
    }
    else if (e.key === 'g' || e.key === 'G') {
      if (!chartOpen) setChartOpen(true);
      else { graphMode = graphMode === 'eval' ? 'time' : 'eval'; buildGraphSvg(); }
    }
  });

  let resizeRaf = null;
  const scheduleFit = (force) => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = null;
      fitBoardSquare(force);
    });
  };
  if (typeof ResizeObserver !== 'undefined') {
    const stageWrap = document.getElementById('boardStageWrap');
    if (stageWrap) {
      const ro = new ResizeObserver(() => { scheduleFit(false); });
      ro.observe(stageWrap);
    }
  }
  window.addEventListener('resize', () => {
    scheduleFit(true);
  });
}

// ---------- Boot ----------
function init() {
  applyTheme(settings.theme);
  voiceEngine.setVoicePreset(settings.voicePreset || DEFAULT_VOICE_PRESET);
  voiceEngine.setSpeed(voiceSpeed);
  voiceEngine.setVolume(settings.voiceVolume / 100);
  syncVoiceToggleUi();
  syncToolbarTogglesUi();
  voiceEngine.prewarm();
  prewarmBoardSfx();

  // Synchronously unlock Web Audio on the very first user click/keypress so delayed speech never deadlocks!
  const unlockOnce = () => {
    voiceEngine.unlockAudio();
    window.removeEventListener('pointerdown', unlockOnce, true);
    window.removeEventListener('keydown', unlockOnce, true);
  };
  window.addEventListener('pointerdown', unlockOnce, { capture: true, passive: true });
  window.addEventListener('keydown', unlockOnce, { capture: true, passive: true });

  const savedAvatar = safeGetStorage(STORAGE_KEYS.customAvatar);
  avatarCtrl.mount(savedAvatar);
  bindEvents();
  setChartOpen(false);
  fitBoardSquare(true);
  renderEmptyState();
  openImportModal('pgn');
}

init();
