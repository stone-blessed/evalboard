// Deterministic offline tactical & positional motif detector for Skarp.
// Inspects board geometry before/after moves, Stockfish best lines, and refutation lines
// to produce named chess chunks, interactive board arrows, and game-level error diagnostics.

import {
  ChessPos,
  parseFenBoard,
  applyUciToBoardMap,
  computeHangingAndThreats,
  PIECE_VALS
} from './pgn-chess.js';

const FILES = 'abcdefgh';

export const PIECE_NAMES = {
  K: 'king',
  Q: 'queen',
  R: 'rook',
  B: 'bishop',
  N: 'knight',
  P: 'pawn'
};

function sqToFR(sq) {
  if (!sq || sq.length < 2) return null;
  const f = sq.charCodeAt(0) - 97;
  const r = parseInt(sq[1], 10) - 1;
  if (f < 0 || f > 7 || r < 0 || r > 7) return null;
  return [f, r];
}

function frToSq(f, r) {
  if (f < 0 || f > 7 || r < 0 || r > 7) return null;
  return FILES[f] + (r + 1);
}

// Compute all squares attacked by the piece standing on `sq` in `board` (map of sq -> 'wN' etc.)
function getAttackedSquaresFrom(board, sq) {
  const pc = board[sq];
  if (!pc) return [];
  const color = pc[0];
  const type = pc[1];
  const fr = sqToFR(sq);
  if (!fr) return [];
  const [f, r] = fr;
  const out = [];

  if (type === 'P') {
    const dir = color === 'w' ? 1 : -1;
    for (const df of [-1, 1]) {
      const t = frToSq(f + df, r + dir);
      if (t) out.push(t);
    }
    return out;
  }

  if (type === 'N') {
    const jumps = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
    for (const [df, dr] of jumps) {
      const t = frToSq(f + df, r + dr);
      if (t) out.push(t);
    }
    return out;
  }

  if (type === 'K') {
    for (let df = -1; df <= 1; df++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (df === 0 && dr === 0) continue;
        const t = frToSq(f + df, r + dr);
        if (t) out.push(t);
      }
    }
    return out;
  }

  const dirs = [];
  if (type === 'B' || type === 'Q') dirs.push([1,1],[1,-1],[-1,1],[-1,-1]);
  if (type === 'R' || type === 'Q') dirs.push([1,0],[-1,0],[0,1],[0,-1]);

  for (const [df, dr] of dirs) {
    let nf = f + df, nr = r + dr;
    while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
      const t = frToSq(nf, nr);
      out.push(t);
      if (board[t]) break;
      nf += df;
      nr += dr;
    }
  }
  return out;
}

function getAttackersOf(board, targetSq, byColor) {
  const out = [];
  for (const [sq, pc] of Object.entries(board)) {
    if (!pc || pc[0] !== byColor) continue;
    if (getAttackedSquaresFrom(board, sq).includes(targetSq)) {
      out.push({ sq, piece: pc[1], val: PIECE_VALS[pc[1]] || 0 });
    }
  }
  out.sort((a, b) => a.val - b.val);
  return out;
}

function isUndefendedOrLosingTrade(board, targetSq, enemyColor, attackerVal) {
  const target = board[targetSq];
  if (!target) return false;
  const tVal = target[1] === 'K' ? 100 : (PIECE_VALS[target[1]] || 0);
  if (tVal > attackerVal) return true;
  const defenders = getAttackersOf(board, targetSq, enemyColor);
  return defenders.length === 0;
}

// Detect a fork (double attack) created by playing `uci` on `boardBefore`
export function detectForkAfterUci(boardBefore, uci, moverColor) {
  if (!boardBefore || !uci || uci.length < 4) return null;
  const fromSq = uci.slice(0, 2);
  const toSq = uci.slice(2, 4);
  const moverPc = boardBefore[fromSq];
  if (!moverPc || moverPc[0] !== moverColor) return null;

  const boardAfter = applyUciToBoardMap(boardBefore, uci);
  const landedPc = boardAfter[toSq];
  if (!landedPc) return null;
  const pType = landedPc[1];
  if (pType === 'K') return null;

  const enemy = moverColor === 'w' ? 'b' : 'w';
  const attackerVal = PIECE_VALS[pType] || 1;

  // Check if moving piece itself can be safely captured for free without being a check fork
  const enemyAttackersOfLanded = getAttackersOf(boardAfter, toSq, enemy);
  const friendlyDefendersOfLanded = getAttackersOf(boardAfter, toSq, moverColor);
  const lowestEnemyAtt = enemyAttackersOfLanded.length ? enemyAttackersOfLanded[0].val : 99;

  const attacked = getAttackedSquaresFrom(boardAfter, toSq);
  const targets = [];
  let hitsKing = false;
  for (const sq of attacked) {
    const tPc = boardAfter[sq];
    if (!tPc || tPc[0] !== enemy) continue;
    const tType = tPc[1];
    if (tType === 'P') continue;
    if (tType === 'K') hitsKing = true;
    const tVal = tType === 'K' ? 100 : (PIECE_VALS[tType] || 0);
    // Count valuable targets (or any piece higher value than attacker, or undefended piece)
    if (tType === 'K' || tVal > attackerVal || isUndefendedOrLosingTrade(boardAfter, sq, enemy, attackerVal)) {
      targets.push({ sq, piece: tType, val: tVal });
    }
  }

  if (targets.length < 2) return null;

  // If the forking piece is just trivially captured for free without being a check fork, skip false fork
  if (!hitsKing) {
    if (pType === 'P') {
      if (enemyAttackersOfLanded.length > 0 && friendlyDefendersOfLanded.length === 0) return null;
    } else {
      if (lowestEnemyAtt < attackerVal) return null;
      if (enemyAttackersOfLanded.length > 0 && friendlyDefendersOfLanded.length === 0) {
        const highTargets = targets.filter(t => t.val >= attackerVal);
        if (highTargets.length < 2) return null;
      }
    }
  }

  targets.sort((a, b) => b.val - a.val);
  const topTwo = targets.slice(0, 2);
  return {
    type: pType === 'P' ? 'pawn_fork' : (pType === 'N' ? 'knight_fork' : 'fork'),
    attackerPiece: pType,
    fromSq,
    toSq,
    targets: topTwo,
    hitsKing
  };
}

// Detect a discovered attack (or discovered check) uncovered when a piece vacates `fromSq`
export function detectDiscoveredAttack(boardBefore, boardAfter, uci, moverColor) {
  if (!boardBefore || !boardAfter || !uci || uci.length < 4) return null;
  const fromSq = uci.slice(0, 2);
  const toSq = uci.slice(2, 4);
  const enemy = moverColor === 'w' ? 'b' : 'w';
  const movedFR = sqToFR(fromSq);
  if (!movedFR) return null;

  // Check every friendly slider (B, R, Q) that did NOT move
  let best = null;
  for (const [sq, pc] of Object.entries(boardAfter)) {
    if (!pc || pc[0] !== moverColor || sq === toSq) continue;
    const type = pc[1];
    if (type !== 'B' && type !== 'R' && type !== 'Q') continue;
    if (boardBefore[sq] !== pc) continue;

    const beforeHits = new Set(getAttackedSquaresFrom(boardBefore, sq));
    const afterHits = getAttackedSquaresFrom(boardAfter, sq);

    for (const targetSq of afterHits) {
      if (beforeHits.has(targetSq)) continue;
      const tPc = boardAfter[targetSq];
      if (!tPc || tPc[0] !== enemy) continue;
      const tType = tPc[1];
      if (tType === 'P') continue;
      const tVal = tType === 'K' ? 100 : (PIECE_VALS[tType] || 0);
      const sVal = PIECE_VALS[type] || 3;
      const isProfitable = (tType === 'K') || (tVal > sVal) || isUndefendedOrLosingTrade(boardAfter, targetSq, enemy, sVal);
      if (!isProfitable) continue;
      if (!best || tVal > best.targetVal) {
        best = {
          type: tType === 'K' ? 'discovered_check' : 'discovered_attack',
          sliderSq: sq,
          sliderPiece: type,
          targetSq,
          targetPiece: tType,
          targetVal: tVal,
          movedFrom: fromSq,
          movedTo: toSq
        };
      }
    }
  }
  return best;
}

// Detect a pin or skewer created by moving a slider (`B`, `R`, `Q`) to `toSq`
export function detectPinOrSkewer(boardAfter, uci, moverColor) {
  if (!boardAfter || !uci || uci.length < 4) return null;
  const toSq = uci.slice(2, 4);
  const pc = boardAfter[toSq];
  if (!pc || pc[0] !== moverColor) return null;
  const type = pc[1];
  if (type !== 'B' && type !== 'R' && type !== 'Q') return null;

  const fr = sqToFR(toSq);
  if (!fr) return null;
  const [f, r] = fr;
  const enemy = moverColor === 'w' ? 'b' : 'w';
  const sVal = PIECE_VALS[type] || 3;

  const dirs = [];
  if (type === 'B' || type === 'Q') dirs.push([1,1],[1,-1],[-1,1],[-1,-1]);
  if (type === 'R' || type === 'Q') dirs.push([1,0],[-1,0],[0,1],[0,-1]);

  let best = null;
  for (const [df, dr] of dirs) {
    let nf = f + df, nr = r + dr;
    let first = null;
    let second = null;
    while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
      const sq = frToSq(nf, nr);
      const occ = boardAfter[sq];
      if (occ) {
        if (!first) {
          if (occ[0] !== enemy) break;
          first = { sq, piece: occ[1], val: occ[1] === 'K' ? 100 : (PIECE_VALS[occ[1]] || 0) };
        } else {
          if (occ[0] === enemy) {
            second = { sq, piece: occ[1], val: occ[1] === 'K' ? 100 : (PIECE_VALS[occ[1]] || 0) };
          }
          break;
        }
      }
      nf += df;
      nr += dr;
    }
    if (!first || !second) continue;
    if (first.piece === 'P' && second.piece === 'P') continue;

    // Pin: less valuable piece in front of King or Queen/Rook
    if (second.val > first.val && (second.piece === 'K' || second.piece === 'Q' || (second.piece === 'R' && first.val <= 3))) {
      if (first.piece !== 'P' || second.piece === 'K') {
        const score = second.val * 10 + first.val;
        if (!best || score > best.score) {
          best = {
            type: 'pin',
            sliderSq: toSq,
            sliderPiece: type,
            frontSq: first.sq,
            frontPiece: first.piece,
            behindSq: second.sq,
            behindPiece: second.piece,
            isAbsolute: second.piece === 'K',
            score
          };
        }
      }
    }
    // Skewer: high-value piece (K or Q or R) in front of a valuable piece behind
    if (first.val >= 5 && second.val >= 3 && first.val > second.val && (first.piece === 'K' || first.val > sVal)) {
      const score = first.val * 8 + second.val;
      if (!best || score > best.score) {
        best = {
          type: 'skewer',
          sliderSq: toSq,
          sliderPiece: type,
          frontSq: first.sq,
          frontPiece: first.piece,
          behindSq: second.sq,
          behindPiece: second.piece,
          score
        };
      }
    }
  }
  return best;
}

// Find the biggest hanging piece of `victimColor` + its cheapest attacker square
export function findBiggestHangingWithAttacker(board, victimColor) {
  const enemy = victimColor === 'w' ? 'b' : 'w';
  const { hangingSquares } = computeHangingAndThreats(board, enemy);
  let best = null;
  for (const sq of hangingSquares) {
    const pc = board[sq];
    if (!pc || pc[0] !== victimColor || pc[1] === 'P' || pc[1] === 'K') continue;
    const val = PIECE_VALS[pc[1]] || 0;
    const attackers = getAttackersOf(board, sq, enemy);
    const attacker = attackers[0] || null;
    if (!best || val > best.val) {
      best = {
        sq,
        piece: pc[1],
        val,
        attackerSq: attacker ? attacker.sq : null,
        attackerPiece: attacker ? attacker.piece : null
      };
    }
  }
  return best;
}

function getMaterialSum(board) {
  let w = 0, b = 0;
  for (const pc of Object.values(board)) {
    const t = pc[1];
    if (t === 'K') continue;
    if (pc[0] === 'w') w += PIECE_VALS[t] || 0;
    else b += PIECE_VALS[t] || 0;
  }
  return { w, b };
}

function isPassedPawn(board, sq, color) {
  const fr = sqToFR(sq);
  if (!fr) return false;
  const [f, r] = fr;
  const enemyPawn = (color === 'w' ? 'b' : 'w') + 'P';
  const dir = color === 'w' ? 1 : -1;
  for (let nr = r + dir; nr >= 0 && nr < 8; nr += dir) {
    for (let df = -1; df <= 1; df++) {
      const nf = f + df;
      if (nf < 0 || nf > 7) continue;
      if (board[frToSq(nf, nr)] === enemyPawn) return false;
    }
  }
  return true;
}

function isOpenFileForRook(board, fileIdx) {
  for (let r = 0; r < 8; r++) {
    const pc = board[frToSq(fileIdx, r)];
    if (pc && pc[1] === 'P') return false;
  }
  return true;
}

// Primary entry point: analyze a single reviewed move `m` and return rich structured tactical/positional insight
export function analyzeMoveTactics(m, fallbackRefutationUci = '', fallbackRefutationSan = '') {
  if (!m || !m.fenBefore || !m.fen) return null;

  const mover = m.c;
  const opp = mover === 'w' ? 'b' : 'w';
  const boardBefore = parseFenBoard(m.fenBefore);
  const boardAfter = parseFenBoard(m.fen);
  const movedFrom = m.u ? m.u.slice(0, 2) : '';
  const movedTo = m.u ? m.u.slice(2, 4) : '';
  const bestUci = m.bu || '';
  const bestSan = m.bs || '';
  const refUci = m.ru || fallbackRefutationUci || '';
  const refSan = m.rs || fallbackRefutationSan || '';
  const tags = m.motifs || [];
  const cl = m.cl;

  const isError = ['blunder', 'mistake', 'miss', 'inaccuracy'].includes(cl);
  const isStrong = ['brilliant', 'great', 'best', 'excellent', 'good'].includes(cl);

  // 1. Checkmate delivered
  if (tags.includes('checkmate') || (m.s && m.s.endsWith('#'))) {
    const oppKingSq = Object.keys(boardAfter).find(sq => boardAfter[sq] === opp + 'K') || '';
    return {
      motifKey: 'checkmate',
      motifLabel: 'Checkmate',
      motifTone: 'good',
      category: 'mate',
      visuals: {
        arrows: movedFrom && movedTo ? [{ uci: m.u, style: 'gold' }] : [],
        highlights: oppKingSq ? [{ sq: oppKingSq, style: 'target' }] : []
      },
      details: { oppKingSq }
    };
  }

  // 2. Blunder / Mistake / Inaccuracy: WHY did the played move go wrong?
  if (cl === 'blunder' || cl === 'mistake' || cl === 'inaccuracy') {
    // 2a. Walked into forced checkmate
    if (tags.includes('walked_into_mate')) {
      const arrows = refUci ? [{ uci: refUci, style: 'danger' }] : [];
      const highlights = refUci ? [{ sq: refUci.slice(2, 4), style: 'target' }] : [];
      return {
        motifKey: 'walked_into_mate',
        motifLabel: 'Mate Threat',
        motifTone: 'danger',
        category: 'mate',
        visuals: { arrows, highlights },
        details: { refUci, refSan }
      };
    }

    // 2b. Walked straight into an opponent's FORK! (skip if refutation directly captures our hanging Q/R)
    const refCapPc = (refUci && refUci.length >= 4) ? boardAfter[refUci.slice(2, 4)] : null;
    const refCapturesMajor = !!(refCapPc && refCapPc[0] === mover && (PIECE_VALS[refCapPc[1]] || 0) >= 5);
    if (refUci && refUci.length >= 4 && !refCapturesMajor && (cl === 'blunder' || cl === 'mistake')) {
      const oppFork = detectForkAfterUci(boardAfter, refUci, opp);
      if (oppFork) {
        const refTo = oppFork.toSq;
        const arrows = [
          { uci: refUci, style: 'cyan' },
          ...oppFork.targets.map(t => ({ uci: refTo + t.sq, style: 'blue' }))
        ];
        const highlights = [
          { sq: refTo, style: 'cyan' },
          ...oppFork.targets.map(t => ({ sq: t.sq, style: 'target' }))
        ];
        const label = oppFork.type === 'pawn_fork' ? 'Pawn Fork Allowed'
          : (oppFork.type === 'knight_fork' ? 'Knight Fork Allowed' : 'Fork Allowed');
        return {
          motifKey: 'allowed_fork',
          motifLabel: label,
          motifTone: 'danger',
          category: 'tactics',
          visuals: { arrows, highlights },
          details: { fork: oppFork, refUci, refSan }
        };
      }
    }

    // 2c. Missed a winning FORK ourselves when playing a blunder/mistake (e.g., 10. Qe3 missing 10. e5!)
    if (bestUci && bestUci !== m.u && (cl === 'blunder' || cl === 'mistake')) {
      const bestFork = detectForkAfterUci(boardBefore, bestUci, mover);
      if (bestFork) {
        const arrows = [
          { uci: bestUci, style: 'cyan' },
          ...bestFork.targets.map(t => ({ uci: bestFork.toSq + t.sq, style: 'blue' }))
        ];
        const highlights = [
          { sq: bestFork.toSq, style: 'cyan' },
          ...bestFork.targets.map(t => ({ sq: t.sq, style: 'target' }))
        ];
        const label = bestFork.type === 'pawn_fork' ? 'Missed Pawn Fork'
          : (bestFork.type === 'knight_fork' ? 'Missed Knight Fork' : 'Missed Fork');
        return {
          motifKey: 'missed_fork',
          motifLabel: label,
          motifTone: 'warn',
          category: 'missed_tactic',
          visuals: { arrows, highlights },
          details: { fork: bestFork, bestUci, bestSan }
        };
      }
    }

    // 2d. Hung the moved piece directly onto an attacked square
    if (tags.includes('hung_moved_piece')) {
      const att = getAttackersOf(boardAfter, movedTo, opp)[0] || null;
      const arrows = att ? [{ uci: att.sq + movedTo, style: 'danger' }] : [];
      const highlights = [{ sq: movedTo, style: 'target' }];
      if (att) highlights.push({ sq: att.sq, style: 'cyan' });
      const pName = PIECE_NAMES[m.piece] || 'piece';
      return {
        motifKey: 'hung_moved_piece',
        motifLabel: `Hung ${pName[0].toUpperCase() + pName.slice(1)}`,
        motifTone: 'danger',
        category: 'hanging',
        visuals: { arrows, highlights },
        details: { hungSq: movedTo, hungPiece: m.piece, attackerSq: att?.sq || null, attackerPiece: att?.piece || null }
      };
    }

    // 2e. Left another piece hanging (e.g., 14. c4 leaving Queen on g5 hanging to Be7!)
    if (cl === 'blunder' || cl === 'mistake') {
      const hung = findBiggestHangingWithAttacker(boardAfter, mover);
      if (hung) {
        const arrows = hung.attackerSq ? [{ uci: hung.attackerSq + hung.sq, style: 'danger' }] : [];
        const highlights = [{ sq: hung.sq, style: 'target' }];
        if (hung.attackerSq) highlights.push({ sq: hung.attackerSq, style: 'cyan' });
        const pName = PIECE_NAMES[hung.piece] || 'piece';
        return {
          motifKey: 'left_hanging',
          motifLabel: `Hanging ${pName[0].toUpperCase() + pName.slice(1)}`,
          motifTone: 'danger',
          category: 'hanging',
          visuals: { arrows, highlights },
          details: { hungSq: hung.sq, hungPiece: hung.piece, attackerSq: hung.attackerSq, attackerPiece: hung.attackerPiece }
        };
      }
    }

    // 2f. Walked into an opponent pin or skewer in the refutation
    if (refUci && refUci.length >= 4 && (cl === 'blunder' || cl === 'mistake')) {
      const afterRef = applyUciToBoardMap(boardAfter, refUci);
      const oppPin = detectPinOrSkewer(afterRef, refUci, opp);
      if (oppPin) {
        const arrows = [
          { uci: refUci, style: 'cyan' },
          { uci: oppPin.sliderSq + oppPin.behindSq, style: 'blue' }
        ];
        const highlights = [
          { sq: oppPin.frontSq, style: 'target' },
          { sq: oppPin.behindSq, style: 'target' }
        ];
        return {
          motifKey: oppPin.type === 'pin' ? 'allowed_pin' : 'allowed_skewer',
          motifLabel: oppPin.type === 'pin' ? 'Pin Allowed' : 'Skewer Allowed',
          motifTone: 'danger',
          category: 'tactics',
          visuals: { arrows, highlights },
          details: { pin: oppPin, refUci, refSan }
        };
      }
    }

    // 2g. Missed winning capture (best move takes a valuable piece)
    if (bestUci && bestUci !== m.u && (cl === 'blunder' || cl === 'mistake')) {
      const bTo = bestUci.slice(2, 4);
      const capTarget = boardBefore[bTo];
      if (capTarget && capTarget[0] === opp && (PIECE_VALS[capTarget[1]] || 0) >= 3) {
        return {
          motifKey: 'missed_capture',
          motifLabel: `Missed ${PIECE_NAMES[capTarget[1]][0].toUpperCase() + PIECE_NAMES[capTarget[1]].slice(1)}`,
          motifTone: 'warn',
          category: 'missed_tactic',
          visuals: {
            arrows: [{ uci: bestUci, style: 'cyan' }],
            highlights: [{ sq: bTo, style: 'target' }]
          },
          details: { targetSq: bTo, targetPiece: capTarget[1], bestUci, bestSan }
        };
      }
    }

    // 2g-bis. Inaccuracy that STILL creates a real tactical motif (e.g., 13...Ng4 opening a discovered attack!)
    if (cl === 'inaccuracy') {
      const inaccDisc = detectDiscoveredAttack(boardBefore, boardAfter, m.u, mover);
      if (inaccDisc) {
        return {
          motifKey: 'played_discovered_inacc',
          motifLabel: inaccDisc.type === 'discovered_check' ? 'Discovered Check' : 'Discovered Attack',
          motifTone: 'info',
          category: 'positional',
          visuals: {
            arrows: [{ uci: inaccDisc.sliderSq + inaccDisc.targetSq, style: 'cyan' }],
            highlights: [{ sq: inaccDisc.sliderSq, style: 'cyan' }, { sq: inaccDisc.targetSq, style: 'target' }]
          },
          details: { disc: inaccDisc, bestUci, bestSan }
        };
      }
      const inaccFork = detectForkAfterUci(boardBefore, m.u, mover);
      if (inaccFork) {
        return {
          motifKey: 'played_fork_inacc',
          motifLabel: inaccFork.type === 'pawn_fork' ? 'Pawn Fork' : (inaccFork.type === 'knight_fork' ? 'Knight Fork' : 'Double Attack'),
          motifTone: 'info',
          category: 'positional',
          visuals: {
            arrows: inaccFork.targets.map(t => ({ uci: inaccFork.toSq + t.sq, style: 'cyan' })),
            highlights: [{ sq: inaccFork.toSq, style: 'cyan' }, ...inaccFork.targets.map(t => ({ sq: t.sq, style: 'target' }))]
          },
          details: { fork: inaccFork, bestUci, bestSan }
        };
      }
    }

    // 2h. Opening inaccuracy vs general tactical slip
    if (m.p <= 14) {
      return {
        motifKey: 'opening_slip',
        motifLabel: cl === 'inaccuracy' ? 'Opening Precision' : 'Opening Mistake',
        motifTone: cl === 'inaccuracy' ? 'info' : 'warn',
        category: 'opening',
        visuals: bestUci && bestUci !== m.u ? { arrows: [{ uci: bestUci, style: 'cyan' }], highlights: [{ sq: bestUci.slice(2, 4), style: 'cyan' }] } : { arrows: [], highlights: [] },
        details: { bestUci, bestSan }
      };
    }

    return {
      motifKey: cl === 'inaccuracy' ? 'slight_slip' : 'tactical_slip',
      motifLabel: cl === 'inaccuracy' ? 'Faster Option' : 'Tactical Slip',
      motifTone: cl === 'inaccuracy' ? 'info' : 'warn',
      category: 'positional',
      visuals: bestUci && bestUci !== m.u ? { arrows: [{ uci: bestUci, style: 'cyan' }], highlights: [{ sq: bestUci.slice(2, 4), style: 'cyan' }] } : { arrows: [], highlights: [] },
      details: { bestUci, bestSan, refUci, refSan }
    };
  }

  // 3. Miss: WHY was Stockfish's move so much stronger?
  if (cl === 'miss') {
    if (tags.includes('missed_mate')) {
      return {
        motifKey: 'missed_mate',
        motifLabel: 'Missed Mate',
        motifTone: 'warn',
        category: 'mate',
        visuals: bestUci ? { arrows: [{ uci: bestUci, style: 'gold' }], highlights: [{ sq: bestUci.slice(2, 4), style: 'cyan' }] } : { arrows: [], highlights: [] },
        details: { bestUci, bestSan }
      };
    }

    if (bestUci && bestUci.length >= 4) {
      const bestFork = detectForkAfterUci(boardBefore, bestUci, mover);
      if (bestFork) {
        const arrows = [
          { uci: bestUci, style: 'cyan' },
          ...bestFork.targets.map(t => ({ uci: bestFork.toSq + t.sq, style: 'blue' }))
        ];
        const highlights = [
          { sq: bestFork.toSq, style: 'cyan' },
          ...bestFork.targets.map(t => ({ sq: t.sq, style: 'target' }))
        ];
        return {
          motifKey: 'missed_fork',
          motifLabel: bestFork.type === 'pawn_fork' ? 'Missed Pawn Fork' : 'Missed Fork',
          motifTone: 'warn',
          category: 'missed_tactic',
          visuals: { arrows, highlights },
          details: { fork: bestFork, bestUci, bestSan }
        };
      }

      const afterBest = applyUciToBoardMap(boardBefore, bestUci);
      const bestDisc = detectDiscoveredAttack(boardBefore, afterBest, bestUci, mover);
      if (bestDisc) {
        return {
          motifKey: 'missed_discovered',
          motifLabel: 'Missed Discovery',
          motifTone: 'warn',
          category: 'missed_tactic',
          visuals: {
            arrows: [{ uci: bestUci, style: 'cyan' }, { uci: bestDisc.sliderSq + bestDisc.targetSq, style: 'blue' }],
            highlights: [{ sq: bestDisc.sliderSq, style: 'cyan' }, { sq: bestDisc.targetSq, style: 'target' }]
          },
          details: { disc: bestDisc, bestUci, bestSan }
        };
      }

      const bestPin = detectPinOrSkewer(afterBest, bestUci, mover);
      if (bestPin) {
        return {
          motifKey: 'missed_pin',
          motifLabel: bestPin.type === 'pin' ? 'Missed Pin' : 'Missed Skewer',
          motifTone: 'warn',
          category: 'missed_tactic',
          visuals: {
            arrows: [{ uci: bestUci, style: 'cyan' }, { uci: bestPin.sliderSq + bestPin.behindSq, style: 'blue' }],
            highlights: [{ sq: bestPin.frontSq, style: 'target' }, { sq: bestPin.behindSq, style: 'target' }]
          },
          details: { pin: bestPin, bestUci, bestSan }
        };
      }

      const bTo = bestUci.slice(2, 4);
      const capTarget = boardBefore[bTo];
      if (capTarget && capTarget[0] === opp && (PIECE_VALS[capTarget[1]] || 0) >= 3) {
        return {
          motifKey: 'missed_capture',
          motifLabel: 'Missed Free Piece',
          motifTone: 'warn',
          category: 'missed_tactic',
          visuals: {
            arrows: [{ uci: bestUci, style: 'cyan' }],
            highlights: [{ sq: bTo, style: 'target' }]
          },
          details: { targetSq: bTo, targetPiece: capTarget[1], bestUci, bestSan }
        };
      }
    }

    // Did our move allow a strong counter-threat/fork in the refutation?
    if (refUci && refUci.length >= 4) {
      const oppFork = detectForkAfterUci(boardAfter, refUci, opp);
      if (oppFork) {
        return {
          motifKey: 'allowed_counter_fork',
          motifLabel: 'Allowed Counter-Fork',
          motifTone: 'warn',
          category: 'missed_tactic',
          visuals: {
            arrows: [{ uci: refUci, style: 'danger' }, ...oppFork.targets.map(t => ({ uci: oppFork.toSq + t.sq, style: 'blue' }))],
            highlights: [{ sq: oppFork.toSq, style: 'cyan' }, ...oppFork.targets.map(t => ({ sq: t.sq, style: 'target' }))]
          },
          details: { fork: oppFork, refUci, refSan, bestUci, bestSan }
        };
      }
    }

    return {
      motifKey: 'missed_knockout',
      motifLabel: 'Faster Knockout',
      motifTone: 'warn',
      category: 'missed_tactic',
      visuals: bestUci ? { arrows: [{ uci: bestUci, style: 'cyan' }], highlights: [{ sq: bestUci.slice(2, 4), style: 'cyan' }] } : { arrows: [], highlights: [] },
      details: { bestUci, bestSan }
    };
  }

  // 4. Strong / Book moves: WHAT tactical or strategic chunk did this move execute?
  if (cl === 'book') {
    const isCenter = m.piece === 'P' && ['d4', 'e4', 'd5', 'e5'].includes(movedTo);
    return {
      motifKey: isCenter ? 'center_claim' : 'opening_theory',
      motifLabel: isCenter ? 'Center Control' : 'Opening Theory',
      motifTone: 'info',
      category: 'opening',
      visuals: { arrows: [], highlights: [] },
      details: {}
    };
  }

  if (isStrong) {
    // 4a. Brilliant sacrifice
    if (cl === 'brilliant') {
      return {
        motifKey: 'brilliant_sac',
        motifLabel: 'Tactical Sacrifice',
        motifTone: 'good',
        category: 'tactics',
        visuals: {
          arrows: movedFrom && movedTo ? [{ uci: m.u, style: 'cyan' }] : [],
          highlights: movedTo ? [{ sq: movedTo, style: 'cyan' }] : []
        },
        details: { movedTo, piece: m.piece }
      };
    }

    // 4b. Played a Fork!
    const playedFork = detectForkAfterUci(boardBefore, m.u, mover);
    if (playedFork) {
      const arrows = playedFork.targets.map(t => ({ uci: playedFork.toSq + t.sq, style: 'cyan' }));
      const highlights = [
        { sq: playedFork.toSq, style: 'cyan' },
        ...playedFork.targets.map(t => ({ sq: t.sq, style: 'target' }))
      ];
      const label = playedFork.type === 'pawn_fork' ? 'Pawn Fork'
        : (playedFork.type === 'knight_fork' ? 'Knight Fork' : 'Double Attack');
      return {
        motifKey: 'played_fork',
        motifLabel: label,
        motifTone: 'good',
        category: 'tactics',
        visuals: { arrows, highlights },
        details: { fork: playedFork }
      };
    }

    // 4c. Played a Discovered Attack / Discovered Check! (e.g., 13...Ng4 uncovering Be7 -> Qg5!)
    const playedDisc = detectDiscoveredAttack(boardBefore, boardAfter, m.u, mover);
    if (playedDisc) {
      return {
        motifKey: 'played_discovered',
        motifLabel: playedDisc.type === 'discovered_check' ? 'Discovered Check' : 'Discovered Attack',
        motifTone: 'good',
        category: 'tactics',
        visuals: {
          arrows: [{ uci: playedDisc.sliderSq + playedDisc.targetSq, style: 'cyan' }],
          highlights: [{ sq: playedDisc.sliderSq, style: 'cyan' }, { sq: playedDisc.targetSq, style: 'target' }]
        },
        details: { disc: playedDisc }
      };
    }

    // 4d. Played a Pin or Skewer!
    const playedPin = detectPinOrSkewer(boardAfter, m.u, mover);
    if (playedPin) {
      return {
        motifKey: playedPin.type === 'pin' ? 'played_pin' : 'played_skewer',
        motifLabel: playedPin.type === 'pin' ? (playedPin.isAbsolute ? 'Absolute Pin' : 'Pin') : 'Skewer',
        motifTone: 'good',
        category: 'tactics',
        visuals: {
          arrows: [{ uci: playedPin.sliderSq + playedPin.behindSq, style: 'cyan' }],
          highlights: [{ sq: playedPin.frontSq, style: 'target' }, { sq: playedPin.behindSq, style: 'target' }]
        },
        details: { pin: playedPin }
      };
    }

    // 4e. Castling -> King Safety
    if (tags.includes('castle') || m.castle) {
      return {
        motifKey: 'king_safety',
        motifLabel: 'King Safety',
        motifTone: 'good',
        category: 'positional',
        visuals: { arrows: [], highlights: movedTo ? [{ sq: movedTo, style: 'cyan' }] : [] },
        details: {}
      };
    }

    // 4f. Simplifying trades while ahead by >= 3 material (huge endgame/conversion skill!)
    if (m.captured && (PIECE_VALS[m.captured] || 0) >= 3) {
      const matBefore = getMaterialSum(boardBefore);
      const lead = mover === 'w' ? (matBefore.w - matBefore.b) : (matBefore.b - matBefore.w);
      const capVal = PIECE_VALS[m.captured] || 0;
      const myVal = PIECE_VALS[m.piece] || 0;
      // Equal trade while already up material
      if (lead >= 3 && Math.abs(capVal - myVal) <= 1 && getAttackersOf(boardAfter, movedTo, opp).length > 0) {
        return {
          motifKey: 'simplify',
          motifLabel: 'Clean Simplification',
          motifTone: 'good',
          category: 'positional',
          visuals: { arrows: [], highlights: [{ sq: movedTo, style: 'cyan' }] },
          details: { captured: m.captured, movedTo }
        };
      }
      // Winning material cleanly
      if (tags.includes('won_piece') || capVal >= 5 || getAttackersOf(boardAfter, movedTo, opp).length === 0) {
        return {
          motifKey: 'won_material',
          motifLabel: `Won ${PIECE_NAMES[m.captured][0].toUpperCase() + PIECE_NAMES[m.captured].slice(1)}`,
          motifTone: 'good',
          category: 'tactics',
          visuals: { arrows: [], highlights: [{ sq: movedTo, style: 'cyan' }] },
          details: { captured: m.captured, movedTo }
        };
      }
    }

    // 4g. Passed pawn push
    if (m.piece === 'P' && movedTo) {
      const rank = parseInt(movedTo[1], 10);
      if (((mover === 'w' && rank >= 6) || (mover === 'b' && rank <= 3)) && isPassedPawn(boardAfter, movedTo, mover)) {
        return {
          motifKey: 'passed_pawn',
          motifLabel: 'Passed Pawn',
          motifTone: 'good',
          category: 'positional',
          visuals: { arrows: [], highlights: [{ sq: movedTo, style: 'cyan' }] },
          details: { movedTo }
        };
      }
    }

    // 4h. Rook to open file or 7th/2nd rank
    if (m.piece === 'R' && movedTo) {
      const fr = sqToFR(movedTo);
      if (fr) {
        const [f, r] = fr;
        const onSeventh = (mover === 'w' && r === 6) || (mover === 'b' && r === 1);
        if (onSeventh) {
          return {
            motifKey: 'seventh_rank',
            motifLabel: '7th Rank Rook',
            motifTone: 'good',
            category: 'positional',
            visuals: { arrows: [], highlights: [{ sq: movedTo, style: 'cyan' }] },
            details: { movedTo }
          };
        }
        if (isOpenFileForRook(boardAfter, f)) {
          return {
            motifKey: 'open_file',
            motifLabel: 'Open File',
            motifTone: 'info',
            category: 'positional',
            visuals: { arrows: [], highlights: [{ sq: movedTo, style: 'cyan' }] },
            details: { movedTo, file: FILES[f].toUpperCase() }
          };
        }
      }
    }

    // 4i. Opening development (Knight/Bishop leaving back rank in first 12 plies)
    if (m.p <= 14 && (m.piece === 'N' || m.piece === 'B') && movedFrom) {
      const homeRank = mover === 'w' ? '1' : '8';
      if (movedFrom[1] === homeRank) {
        return {
          motifKey: 'development',
          motifLabel: 'Development',
          motifTone: 'info',
          category: 'opening',
          visuals: { arrows: [], highlights: [] },
          details: { piece: m.piece, movedTo }
        };
      }
    }
  }

  return null;
}

// Compute game-level Insights: ACPL, root-cause error breakdown, and personalized Study Focus
export function buildGameInsights(review, userColor) {
  if (!review || !review.moves) return null;

  const calcAcpl = (side) => {
    const ms = review.moves.filter(m => m.c === side && m.cl !== 'book');
    if (!ms.length) return 0;
    // Cap per-move CP loss at 500cp (standard chess analytics ACPL cap so mate swings don't skew into thousands)
    const sum = ms.reduce((acc, m) => acc + Math.min(500, Math.max(0, m.cp || 0)), 0);
    return Math.round(sum / ms.length);
  };

  const wAcpl = review.white?.acpl !== undefined ? review.white.acpl : calcAcpl('w');
  const bAcpl = review.black?.acpl !== undefined ? review.black.acpl : calcAcpl('b');

  // Target side for error diagnosis (user's side, or both sides in Spectating mode)
  const targetMoves = (userColor === 'w' || userColor === 'b')
    ? review.moves.filter(m => m.c === userColor)
    : review.moves;

  const errorMoves = targetMoves.filter(m => ['blunder', 'mistake', 'miss', 'inaccuracy'].includes(m.cl));

  const buckets = {
    hanging:       { key: 'hanging',       label: 'Hanging Pieces',      desc: 'Pieces left undefended or dropped onto attacked squares', plies: [], color: '#ca2b28' },
    tactics:       { key: 'tactics',       label: 'Tactical Oversights', desc: 'Walked into opponent forks, pins, or skewers',             plies: [], color: '#e88721' },
    missed_tactic: { key: 'missed_tactic', label: 'Missed Tactics',      desc: 'Missed winning forks, captures, or faster knockouts',      plies: [], color: '#ff6e66' },
    mate:          { key: 'mate',          label: 'King Safety & Mate',  desc: 'Allowed or missed forced checkmate patterns',              plies: [], color: '#b33430' },
    opening:       { key: 'opening',       label: 'Opening Precision',   desc: 'Early inaccuracies during piece development',              plies: [], color: '#b4875e' },
    positional:    { key: 'positional',    label: 'Positional Slips',    desc: 'Slower moves that eased pressure or ceded control',        plies: [], color: '#f6c42d' }
  };

  let rushedErrors = 0;
  for (const m of errorMoves) {
    const cat = m.insight?.category || (m.cl === 'miss' ? 'missed_tactic' : (m.p <= 14 ? 'opening' : 'positional'));
    const b = buckets[cat] || buckets.positional;
    b.plies.push(m.p);
    if (m.ts > 0 && m.ts <= 3.0 && ['blunder', 'mistake', 'miss'].includes(m.cl)) {
      rushedErrors++;
    }
  }

  const activeBuckets = Object.values(buckets)
    .filter(b => b.plies.length > 0)
    .sort((a, b) => b.plies.length - a.plies.length);

  // Build 2-3 high-signal Study Focus prescriptions grounded directly in this game's actual errors
  const focusTips = [];
  if (buckets.hanging.plies.length > 0) {
    focusTips.push({
      title: 'Run a 2-second blunder check before moving',
      body: 'Before releasing any piece, scan your destination square and every undefended piece for enemy attackers.'
    });
  }
  if (buckets.tactics.plies.length > 0) {
    focusTips.push({
      title: 'Check opponent forcing replies first',
      body: 'When placing high-value pieces (especially your queen), ask: can an enemy pawn or knight fork two of my pieces next turn?'
    });
  }
  if (buckets.missed_tactic.plies.length > 0) {
    focusTips.push({
      title: 'Scan Checks, Captures, and Attacks (CCA)',
      body: 'You had winning tactical shots available. Checking every forcing capture and attack first converts advantages twice as fast.'
    });
  }
  if (buckets.mate.plies.length > 0) {
    focusTips.push({
      title: 'Watch king safety and back-rank nets',
      body: 'Always verify your king has escape squares and check for forcing mating sequences before making quiet moves.'
    });
  }
  if (rushedErrors >= 2) {
    focusTips.push({
      title: 'Slow down at critical turning points',
      body: `${rushedErrors} major errors were played in under 3 seconds. Taking 10 extra seconds after a capture or threat prevents impulse blunders.`
    });
  }
  if (buckets.opening.plies.length > 0 && focusTips.length < 3) {
    focusTips.push({
      title: 'Sharpen your opening setup',
      body: `Review the first 10 moves of the ${review.opening?.name || 'opening'} to develop smoothly without giving away early tempo.`
    });
  }
  if (focusTips.length === 0) {
    focusTips.push({
      title: 'Clean, disciplined performance',
      body: 'Zero major leaks detected. Push into harder opponents or try Think First mode on master games to sharpen positional intuition.'
    });
  }

  return {
    wAcpl,
    bAcpl,
    totalErrors: errorMoves.length,
    rushedErrors,
    buckets: activeBuckets,
    focusTips: focusTips.slice(0, 3)
  };
}
