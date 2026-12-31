// Stockfish 19 WASM Web Worker analyzer: move classification, win-percentage accuracy,
// estimated performance rating, phase breakdown, and tactical motif detection.

import { ChessPos, parsePgn, uciLineToSan, parseFenBoard, computeHangingAndThreats, PIECE_VALS } from './pgn-chess.js';
import { detectOpening } from './openings.js';

const ENGINE_URL = './engine/stockfish-19-lite-single.js';

export function cpToWinPctWhite(cp) {
  const clamped = Math.max(-2500, Math.min(2500, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

export function formatEval(scoreObj) {
  if (!scoreObj) return '0.00';
  if (scoreObj.type === 'mate') {
    const v = scoreObj.value;
    if (v === 0) return '0.00';
    return v > 0 ? `+M${v}` : `-M${Math.abs(v)}`;
  }
  const pawns = scoreObj.value / 100;
  if (Math.abs(pawns) < 0.005) return '+0.00';
  return (pawns > 0 ? '+' : '') + pawns.toFixed(2);
}

export function scoreToCpWhite(scoreObj) {
  if (!scoreObj) return 0;
  if (scoreObj.type === 'mate') {
    const v = scoreObj.value;
    if (v > 0) return 10000 - Math.min(99, v) * 10;
    if (v < 0) return -10000 + Math.min(99, Math.abs(v)) * 10;
    return 0;
  }
  return scoreObj.value;
}

function moveAccuracyFromEpl(epl) {
  if (epl <= 0) return 100.0;
  const raw = 103.1668 * Math.exp(-0.04354 * epl) - 3.1669;
  return +Math.max(0, Math.min(100, raw)).toFixed(1);
}

function nonPawnMaterial(fen) {
  const board = parseFenBoard(fen);
  let total = 0;
  for (const pc of Object.values(board)) {
    const t = pc[1];
    if (t !== 'K' && t !== 'P') total += PIECE_VALS[t] || 0;
  }
  return total;
}

function estimateGameRating(avgAcc, playerElo, oppElo) {
  const hasElo = Number.isFinite(playerElo) && playerElo > 0;
  const hasOpp = Number.isFinite(oppElo) && oppElo > 0;
  const anchor = hasElo && hasOpp ? (playerElo + oppElo) / 2 : (hasElo ? playerElo : (hasOpp ? oppElo : 1200));
  // Calibrated performance curve: ~53% at 425 -> ~400, ~65% at 444 -> ~750, ~85% at 1500 -> ~1850
  const delta = (avgAcc - 55) * 20;
  const raw = Math.round((anchor + delta) / 50) * 50;
  return Math.max(100, Math.min(3100, raw));
}

function phaseBadge(acc) {
  if (acc === null) return { label: '—', icon: 'none', accuracy: null };
  if (acc >= 90) return { label: 'Best', icon: 'best', accuracy: +acc.toFixed(1) };
  if (acc >= 80) return { label: 'Excellent', icon: 'excellent', accuracy: +acc.toFixed(1) };
  if (acc >= 70) return { label: 'Good', icon: 'good', accuracy: +acc.toFixed(1) };
  if (acc >= 56) return { label: 'Inaccuracy', icon: 'inaccuracy', accuracy: +acc.toFixed(1) };
  if (acc >= 42) return { label: 'Mistake', icon: 'mistake', accuracy: +acc.toFixed(1) };
  return { label: 'Blunder', icon: 'blunder', accuracy: +acc.toFixed(1) };
}

class StockfishWorkerClient {
  constructor() {
    this.worker = null;
    this.aborted = false;
    this.currentMultiPv = 1;
    this.activeReject = null;
    this.activeCleanup = null;
  }

  async init() {
    return new Promise((resolve, reject) => {
      try {
        this.worker = new Worker(ENGINE_URL);
      } catch (err) {
        reject(new Error(`Could not start Stockfish 19 Web Worker: ${err.message}`));
        return;
      }

      const timeout = setTimeout(() => {
        cleanup();
        reject(new Error('Stockfish 19 initialization timed out.'));
      }, 20000);

      const onMsg = (ev) => {
        const line = String(ev.data || '').trim();
        if (line === 'uciok') {
          this.worker.postMessage('setoption name MultiPV value 1');
          this.worker.postMessage('setoption name Hash value 48');
          this.worker.postMessage('isready');
        } else if (line === 'readyok') {
          cleanup();
          resolve();
        }
      };

      const cleanup = () => {
        clearTimeout(timeout);
        if (this.worker) this.worker.removeEventListener('message', onMsg);
        this.activeReject = null;
        this.activeCleanup = null;
      };

      this.activeReject = reject;
      this.activeCleanup = cleanup;

      // Persistent error listener rejects whichever call (init OR analyzePosition) is currently in flight
      this.worker.addEventListener('error', (err) => {
        const rej = this.activeReject;
        if (this.activeCleanup) this.activeCleanup();
        if (rej) rej(new Error(`Stockfish 19 Worker error: ${err.message || 'failed to load WASM'}`));
      });
      this.worker.addEventListener('message', onMsg);
      this.worker.postMessage('uci');
    });
  }

  setMultiPv(n) {
    if (this.currentMultiPv === n || !this.worker) return;
    this.currentMultiPv = n;
    this.worker.postMessage(`setoption name MultiPV value ${n}`);
  }

  analyzePosition({ startFen, movesUci = [], fen, depth = 16, multiPv = 1 }) {
    if (this.aborted || !this.worker) return Promise.reject(new Error('Analysis cancelled'));
    const turn = fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const sign = turn === 'w' ? 1 : -1;

    return new Promise((resolve, reject) => {
      const lines = {};
      let bestMove = '';
      let maxDepth = 0;

      const timeout = setTimeout(() => {
        cleanup();
        reject(new Error('Stockfish 19 timed out while evaluating a position.'));
      }, 45000);

      const onMsg = (ev) => {
        if (this.aborted) {
          cleanup();
          reject(new Error('Analysis cancelled'));
          return;
        }
        const line = String(ev.data || '').trim();
        if (line.startsWith('info ') && line.includes(' score ') && line.includes(' pv ')) {
          const dMatch = line.match(/\bdepth\s+(\d+)/);
          const mpvMatch = line.match(/\bmultipv\s+(\d+)/);
          const scMatch = line.match(/\bscore\s+(cp|mate)\s+(-?\d+)/);
          const pvMatch = line.match(/\bpv\s+(.+)$/);
          if (dMatch && scMatch && pvMatch) {
            const d = parseInt(dMatch[1], 10);
            const mpv = mpvMatch ? parseInt(mpvMatch[1], 10) : 1;
            const rawVal = parseInt(scMatch[2], 10);
            const score = { type: scMatch[1], value: rawVal * sign };
            const pv = pvMatch[1].trim().split(/\s+/).slice(0, 7);
            if (!lines[mpv] || d >= lines[mpv].depth) {
              lines[mpv] = { depth: d, score, pv };
            }
            if (mpv === 1 && d > maxDepth) maxDepth = d;
          }
        } else if (line.startsWith('bestmove ')) {
          bestMove = line.split(/\s+/)[1] || '';
          cleanup();
          const top1 = lines[1] || {
            depth: maxDepth || depth,
            score: { type: 'cp', value: 0 },
            pv: bestMove && bestMove !== '(none)' ? [bestMove] : []
          };
          const top2 = lines[2] || null;
          resolve({
            depth: top1.depth || depth,
            score: top1.score,
            secondScore: top2 ? top2.score : null,
            secondBestUci: top2 && top2.pv ? (top2.pv[0] || '') : '',
            bestUci: (top1.pv && top1.pv[0]) || (bestMove !== '(none)' ? bestMove : ''),
            pvUci: top1.pv || []
          });
        }
      };

      const cleanup = () => {
        clearTimeout(timeout);
        if (this.worker) this.worker.removeEventListener('message', onMsg);
        this.activeReject = null;
        this.activeCleanup = null;
      };

      this.activeReject = reject;
      this.activeCleanup = cleanup;
      this.setMultiPv(multiPv);
      this.worker.addEventListener('message', onMsg);
      const posCmd = movesUci.length > 0
        ? `position fen ${startFen} moves ${movesUci.join(' ')}`
        : `position fen ${startFen}`;
      this.worker.postMessage(posCmd);
      this.worker.postMessage(`go depth ${depth}`);
    });
  }

  terminate() {
    this.aborted = true;
    const rej = this.activeReject;
    if (this.activeCleanup) this.activeCleanup();
    if (this.worker) {
      try { this.worker.postMessage('stop'); } catch (e) {}
      try { this.worker.terminate(); } catch (e) {}
      this.worker = null;
    }
    if (rej) rej(new Error('Analysis cancelled'));
  }
}

function harmonicMean(arr) {
  if (!arr.length) return 0;
  let denom = 0;
  for (const v of arr) denom += 1 / Math.max(5.0, v);
  return arr.length / denom;
}

function volatilityWeightedMean(entries) {
  if (!entries.length) return 0;
  let num = 0, den = 0;
  for (const e of entries) {
    // Chess.com-style window volatility weight: critical positions where win% swings carry higher weight
    const w = Math.max(0.5, Math.min(12.0, e.weight));
    num += e.acc * w;
    den += w;
  }
  return den > 0 ? (num / den) : 0;
}

function computeGameAccuracy(entries) {
  if (!entries.length) return 0;
  const vals = entries.map(e => e.acc);
  const hm = harmonicMean(vals);
  const vw = volatilityWeightedMean(entries);
  return +Math.max(0, Math.min(100, (hm + vw) / 2)).toFixed(1);
}

function classifyMove({
  move,
  isBook,
  cpBeforeW,
  cpAfterW,
  wpBeforeMover,
  wpAfterMover,
  mpvRefCpW,
  secondCpW,
  bestUci,
  boardBefore,
  boardAfter
}) {
  if (move.s.endsWith('#')) return { cl: 'best', accOverride: 100.0 };
  if (isBook) return { cl: 'book', accOverride: 100.0 };

  const mover = move.c;
  const sign = mover === 'w' ? 1 : -1;
  const epl = Math.max(0, wpBeforeMover - wpAfterMover);
  const cpLoss = Math.max(0, (cpBeforeW - cpAfterW) * sign);
  const playedBest = move.u === bestUci;

  const hadMateForMover = (cpBeforeW * sign) >= 9000;
  const keptMateForMover = (cpAfterW * sign) >= 9000;
  const allowedMateAgainst = (cpAfterW * sign) <= -9000 && (cpBeforeW * sign) > -9000;

  // Compare Pass 2 #1 vs #2 from the SAME MultiPV search so depth differences never invert the gap
  const refCpW = mpvRefCpW !== null ? mpvRefCpW : cpBeforeW;
  const wpRefW = cpToWinPctWhite(refCpW);
  const wpRefMover = mover === 'w' ? wpRefW : (100 - wpRefW);
  const gap = secondCpW !== null ? ((refCpW - secondCpW) * sign) : 0;
  const wpSecondW = secondCpW !== null ? cpToWinPctWhite(secondCpW) : null;
  const wpSecondMover = wpSecondW !== null ? (mover === 'w' ? wpSecondW : (100 - wpSecondW)) : null;
  const wpGap = wpSecondMover !== null ? Math.max(0, wpRefMover - wpSecondMover) : 0;

  // Brilliant: played best move, sacrifices a non-pawn piece (directly OR via a quiet tactical leave),
  // maintains/creates >= +120cp advantage, and clearly beats 2nd best in win probability
  if (playedBest && (cpAfterW * sign) >= 120 && wpGap >= 12.0 && gap >= 160) {
    const { hangingSquares: hangAfter } = computeHangingAndThreats(boardAfter, mover === 'w' ? 'b' : 'w');
    const capturedVal = move.captured ? (PIECE_VALS[move.captured] || 0) : 0;
    const movedVal = PIECE_VALS[move.piece] || 0;
    const directSac = move.piece !== 'P' && move.piece !== 'K' && hangAfter.has(move.to) && movedVal > capturedVal;

    // Quiet sacrifice: deliberately leaves another non-pawn piece en prise for a decisive tactic
    let quietSac = false;
    if (!directSac && wpGap >= 15.0 && gap >= 200) {
      const { hangingSquares: hangBefore } = computeHangingAndThreats(boardBefore, mover);
      for (const sq of hangAfter) {
        const pc = boardAfter[sq];
        if (!pc || pc[0] !== mover) continue;
        const val = PIECE_VALS[pc[1]] || 0;
        if (val >= 3 && (val > capturedVal) && (hangBefore.has(sq) || move.s.includes('+'))) {
          quietSac = true;
          break;
        }
      }
    }

    if (directSac || quietSac) {
      return { cl: 'brilliant', accOverride: 100.0 };
    }
  }

  // Great: only winning/saving move (2nd-best move drops win probability by >= 12%!)
  if (playedBest) {
    if (wpGap >= 12.0 && (cpAfterW * sign) >= -120) {
      return { cl: 'great', accOverride: 100.0 };
    }
    return { cl: 'best', accOverride: 100.0 };
  }

  // Walked straight into forced checkmate
  if (allowedMateAgainst) {
    return { cl: 'blunder', accCap: 33.1 };
  }

  // Missed forced checkmate
  if (hadMateForMover && !keptMateForMover) {
    if ((cpAfterW * sign) >= 350) return { cl: 'miss', accCap: 58.0 };
    return { cl: 'blunder', accCap: 33.1 };
  }

  // Major blunder or missed winning tactic (including hanging pieces while already down!)
  if (epl >= 20.0 || cpLoss >= 250) {
    if ((cpBeforeW * sign) >= 250 && (cpAfterW * sign) >= -80) {
      return { cl: 'miss', accCap: null };
    }
    return { cl: 'blunder', accCap: 33.1 };
  }

  if (epl >= 10.0) {
    if ((cpBeforeW * sign) >= 280 && (cpAfterW * sign) >= 0) {
      return { cl: 'miss', accCap: null };
    }
    return { cl: 'mistake', accCap: null };
  }
  if (epl >= 4.5) return { cl: 'inaccuracy', accCap: null };
  if (epl >= 1.5) return { cl: 'good', accCap: null };
  return { cl: 'excellent', accCap: null };
}

function detectTacticalMotif(move, cl, cpBeforeW, cpAfterW, boardAfter) {
  const mover = move.c;
  const sign = mover === 'w' ? 1 : -1;
  const tags = [];

  if (move.s.endsWith('#')) tags.push('checkmate');
  else if (move.s.includes('+')) tags.push('check');
  if (move.promo) tags.push('promotion');
  if (move.castle) tags.push('castle');
  if (move.captured) tags.push('capture');

  const hadMate = (cpBeforeW * sign) >= 9000;
  const keptMate = (cpAfterW * sign) >= 9000;
  const walkedIntoMate = (cpAfterW * sign) <= -9000 && (cpBeforeW * sign) > -9000;

  if (walkedIntoMate) tags.push('walked_into_mate');
  else if (hadMate && !keptMate) tags.push('missed_mate');

  const afterThreats = computeHangingAndThreats(boardAfter, mover === 'w' ? 'b' : 'w');
  if (cl === 'blunder' || cl === 'mistake') {
    if (afterThreats.hangingSquares.has(move.to) && move.piece !== 'P') {
      tags.push('hung_moved_piece');
    } else if (afterThreats.hangingSquares.size > 0) {
      tags.push('left_piece_hanging');
    }
  }
  if (cl === 'miss' && move.bs && move.bs.includes('x')) {
    tags.push('missed_capture');
  }
  if (move.captured && ['best', 'great', 'brilliant', 'excellent'].includes(cl) && PIECE_VALS[move.captured] >= 3) {
    tags.push('won_piece');
  }
  return tags;
}

let activeWorker = null;

export function cancelActiveAnalysis() {
  if (activeWorker) {
    activeWorker.terminate();
    activeWorker = null;
  }
}

export async function analyzePgnWithStockfish(rawPgn, options = {}) {
  const depth = options.depth || 16;
  const onProgress = options.onProgress || (() => {});

  cancelActiveAnalysis();
  const parsed = parsePgn(rawPgn);
  const opening = detectOpening(parsed.moves.map(m => m.u));

  const worker = new StockfishWorkerClient();
  activeWorker = worker;

  onProgress({ phase: 'boot', done: 0, total: parsed.moves.length + 1, label: 'Booting Stockfish 19 WASM engine...' });
  await worker.init();

  const totalPositions = parsed.moves.length + 1;
  const evals = new Array(totalPositions);
  const allUcis = parsed.moves.map(m => m.u);

  try {
    // Pass 1: Fast deep MultiPV=1 scan across all positions with full move history for 3-fold repetition & hash reuse
    onProgress({ phase: 'eval', done: 0, total: totalPositions, label: 'Analyzing starting position...' });
    evals[0] = await worker.analyzePosition({
      startFen: parsed.start_fen,
      movesUci: [],
      fen: parsed.start_fen,
      depth: Math.min(depth, 15),
      multiPv: 1
    });

    for (let i = 0; i < parsed.moves.length; i++) {
      const m = parsed.moves[i];
      onProgress({
        phase: 'eval',
        done: i + 1,
        total: totalPositions,
        label: `Analyzing ${m.n}${m.c === 'w' ? '.' : '...'} ${m.s} (${i + 1}/${parsed.moves.length})`,
        lastEval: evals[i] ? formatEval(evals[i].score) : '0.00'
      });

      if (m.s.endsWith('#')) {
        evals[i + 1] = {
          depth,
          score: { type: 'mate', value: m.c === 'w' ? 1 : -1 },
          secondScore: null,
          bestUci: '',
          pvUci: []
        };
      } else {
        // Skip searching terminal stalemate positions & accelerate single-legal-move forced positions
        const nextPos = new ChessPos(m.fen);
        const nextLegalCount = nextPos.legalMoves().length;
        if (nextLegalCount === 0 && !nextPos.inCheck(nextPos.turn)) {
          evals[i + 1] = {
            depth,
            score: { type: 'cp', value: 0 },
            secondScore: null,
            bestUci: '',
            pvUci: []
          };
        } else {
          const plyDepth = nextLegalCount === 1
            ? Math.min(depth, 10)
            : ((i < opening.bookPlies && depth > 14) ? 14 : depth);
          evals[i + 1] = await worker.analyzePosition({
            startFen: parsed.start_fen,
            movesUci: allUcis.slice(0, i + 1),
            fen: m.fen,
            depth: plyDepth,
            multiPv: 1
          });
        }
      }
    }

    // Pass 2: Targeted MultiPV=2 verification ONLY on #1 engine moves (outside book) to identify Great/Brilliant moves accurately
    const bestCandidates = [];
    for (let i = 0; i < parsed.moves.length; i++) {
      const m = parsed.moves[i];
      const before = evals[i];
      if (m.p > opening.bookPlies && !m.s.endsWith('#') && before && before.bestUci === m.u) {
        bestCandidates.push(i);
      }
    }
    const mpvDepth = Math.max(13, depth - 1);
    for (let c = 0; c < bestCandidates.length; c++) {
      const idx = bestCandidates[c];
      const m = parsed.moves[idx];
      onProgress({
        phase: 'verify',
        done: parsed.moves.length,
        total: totalPositions,
        label: `Checking tactical sharpness on ${m.n}${m.c === 'w' ? '.' : '...'} ${m.s} (${c + 1}/${bestCandidates.length})...`,
        lastEval: formatEval(evals[idx].score)
      });
      const mpvRes = await worker.analyzePosition({
        startFen: parsed.start_fen,
        movesUci: allUcis.slice(0, idx),
        fen: m.fenBefore,
        depth: mpvDepth,
        multiPv: 2
      });
      // Only record 2nd-best gap if the played move stays #1 in MultiPV=2 (prevents depth-flip false gaps)
      if (mpvRes.secondScore && mpvRes.bestUci === m.u) {
        evals[idx].mpvRefScore = mpvRes.score;
        evals[idx].secondScore = mpvRes.secondScore;
      }
    }
  } finally {
    worker.terminate();
    if (activeWorker === worker) activeWorker = null;
  }

  // Build normalized review payload for the UI
  const startCpW = scoreToCpWhite(evals[0].score);
  const startWpW = +cpToWinPctWhite(startCpW).toFixed(1);

  const countsW = { brilliant: 0, great: 0, best: 0, excellent: 0, good: 0, book: 0, inaccuracy: 0, mistake: 0, miss: 0, blunder: 0 };
  const countsB = { brilliant: 0, great: 0, best: 0, excellent: 0, good: 0, book: 0, inaccuracy: 0, mistake: 0, miss: 0, blunder: 0 };
  const accList = { w: [], b: [] };
  const phaseAcc = {
    w: { opening: [], middlegame: [], endgame: [] },
    b: { opening: [], middlegame: [], endgame: [] }
  };

  let depthSum = 0, minDepth = 999, maxDepth = 0;
  const keyMomentEntries = [];

  const movesOut = parsed.moves.map((m, idx) => {
    const before = evals[idx];
    const after = evals[idx + 1];
    const cpBeforeW = scoreToCpWhite(before.score);
    const cpAfterW = m.s.endsWith('#') ? (m.c === 'w' ? 10000 : -10000) : scoreToCpWhite(after.score);
    const mpvRefCpW = before.mpvRefScore ? scoreToCpWhite(before.mpvRefScore) : null;
    const secondCpW = before.secondScore ? scoreToCpWhite(before.secondScore) : null;

    const wpBeforeW = cpToWinPctWhite(cpBeforeW);
    const wpAfterW = m.s.endsWith('#') ? (m.c === 'w' ? 100 : 0) : cpToWinPctWhite(cpAfterW);

    const wpBeforeMover = m.c === 'w' ? wpBeforeW : (100 - wpBeforeW);
    const wpAfterMover = m.c === 'w' ? wpAfterW : (100 - wpAfterW);
    const epl = +Math.max(0, wpBeforeMover - wpAfterMover).toFixed(2);
    const sign = m.c === 'w' ? 1 : -1;
    const cpLoss = Math.max(0, Math.round((cpBeforeW - cpAfterW) * sign));

    const isBook = m.p <= opening.bookPlies && epl < 3.5;
    const boardBefore = parseFenBoard(m.fenBefore);
    const boardAfter = parseFenBoard(m.fen);

    const { sans: pvSan, ucis: pvUci } = uciLineToSan(m.fenBefore, before.pvUci || []);
    const { sans: refPvSan, ucis: refPvUci } = uciLineToSan(m.fen, after.pvUci || []);
    const bestUci = pvUci[0] || before.bestUci || m.u;
    const bestSan = pvSan[0] || m.s;
    const refUci = refPvUci[0] || after.bestUci || '';
    const refSan = refPvSan[0] || '';

    const { cl, accOverride, accCap } = classifyMove({
      move: { ...m, bs: bestSan },
      isBook,
      cpBeforeW,
      cpAfterW,
      wpBeforeMover,
      wpAfterMover,
      mpvRefCpW,
      secondCpW,
      bestUci,
      boardBefore,
      boardAfter
    });

    let acc = accOverride !== undefined ? accOverride : moveAccuracyFromEpl(epl);
    if (accCap !== null && accCap !== undefined) acc = Math.min(acc, accCap);
    acc = +acc.toFixed(1);

    const d = before.depth || depth;
    depthSum += d;
    if (d < minDepth) minDepth = d;
    if (d > maxDepth) maxDepth = d;

    if (m.c === 'w') countsW[cl]++; else countsB[cl]++;
    // Volatility weight: larger weight when position win% is actively contested or swings sharply
    const posTension = 1.0 - Math.abs(wpBeforeW - 50) / 55;
    const swingBoost = Math.min(8.0, epl * 0.14);
    const weight = Math.max(0.5, 1.0 + Math.max(0, posTension) * 2.5 + swingBoost);
    accList[m.c].push({ acc, weight });

    const mat = nonPawnMaterial(m.fenBefore);
    const phase = m.p <= 16 ? 'opening' : (mat <= 24 ? 'endgame' : 'middlegame');
    phaseAcc[m.c][phase].push({ acc, weight });

    if (['brilliant', 'great', 'blunder', 'miss'].includes(cl) || m.s.endsWith('#') || (cl === 'mistake' && epl >= 14)) {
      const priority = m.s.endsWith('#') ? 200
        : (cl === 'brilliant' ? 160
        : (cl === 'blunder' ? 100 + epl
        : (cl === 'miss' ? 85 + epl
        : (cl === 'great' ? 80 : 60 + epl))));
      keyMomentEntries.push({ ply: m.p, priority });
    }

    const motifs = detectTacticalMotif({ ...m, bs: bestSan }, cl, cpBeforeW, cpAfterW, boardAfter);

    return {
      p: m.p,
      n: m.n,
      c: m.c,
      s: m.s,
      u: m.u,
      piece: m.piece,
      captured: m.captured,
      promo: m.promo,
      castle: m.castle,
      clk: m.clk || '',
      ts: m.ts || 0,
      fenBefore: m.fenBefore,
      fen: m.fen,
      eb: formatEval(before.score),
      ea: m.s.endsWith('#') ? (m.c === 'w' ? '#1-0' : '#0-1') : formatEval(after.score),
      wp: +wpAfterW.toFixed(1),
      epl: isBook ? 0.0 : epl,
      cp: cpLoss,
      acc,
      cl,
      bu: bestUci,
      bs: bestSan,
      pv: pvSan,
      pvu: pvUci,
      ru: refUci,
      rs: refSan,
      d,
      motifs,
      note: ''
    };
  });

  const phaseAvg = (arr) => arr.length ? computeGameAccuracy(arr) : null;
  const calcAcpl = (side) => {
    const ms = movesOut.filter(m => m.c === side && m.cl !== 'book');
    if (!ms.length) return 0;
    const sum = ms.reduce((acc, m) => acc + Math.min(500, Math.max(0, m.cp || 0)), 0);
    return Math.round(sum / ms.length);
  };

  const wAcc = computeGameAccuracy(accList.w);
  const bAcc = computeGameAccuracy(accList.b);
  const wAcpl = calcAcpl('w');
  const bAcpl = calcAcpl('b');
  const wElo = parseInt(parsed.headers.WhiteElo, 10) || 0;
  const bElo = parseInt(parsed.headers.BlackElo, 10) || 0;

  const keyMoments = (keyMomentEntries.length <= 24
    ? keyMomentEntries
    : [...keyMomentEntries].sort((a, b) => b.priority - a.priority).slice(0, 24)
  ).map(x => x.ply).sort((a, b) => a - b);

  return {
    engine: 'Stockfish 19',
    avg_depth: +(depthSum / Math.max(1, movesOut.length)).toFixed(1),
    min_depth: minDepth === 999 ? depth : minDepth,
    max_depth: maxDepth || depth,
    opening: { eco: opening.eco, name: opening.name },
    headers: parsed.headers,
    rawPgn: parsed.rawPgn,
    start_fen: parsed.start_fen,
    start_eval: { str: formatEval(evals[0].score), win_pct_white: startWpW },
    white: {
      name: parsed.headers.White,
      elo: wElo || '—',
      accuracy: wAcc,
      acpl: wAcpl,
      game_rating: estimateGameRating(wAcc, wElo, bElo),
      counts: countsW,
      phases: {
        opening: phaseBadge(phaseAvg(phaseAcc.w.opening)),
        middlegame: phaseBadge(phaseAvg(phaseAcc.w.middlegame)),
        endgame: phaseBadge(phaseAvg(phaseAcc.w.endgame))
      }
    },
    black: {
      name: parsed.headers.Black,
      elo: bElo || '—',
      accuracy: bAcc,
      acpl: bAcpl,
      game_rating: estimateGameRating(bAcc, bElo, wElo),
      counts: countsB,
      phases: {
        opening: phaseBadge(phaseAvg(phaseAcc.b.opening)),
        middlegame: phaseBadge(phaseAvg(phaseAcc.b.middlegame)),
        endgame: phaseBadge(phaseAvg(phaseAcc.b.endgame))
      }
    },
    key_moments: keyMoments,
    moves: movesOut
  };
}
