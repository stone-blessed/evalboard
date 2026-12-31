// Dual-Track GM Coach Commentary Engine for Skarp:
// 1. Spoken track (`spoken`): crisp, unhurried GM phrasing tuned for Supertonic 3 neural voice.
// 2. Visual track (`html` + `tip`): scannable notation with interactive clickable tactical tokens
//    that illuminate exact board squares and motif arrows (Dual Coding).
// 3. Motif-aware Show Moves PV narration explaining why each line step works.

import { parseFenBoard, applyUciToBoardMap, PIECE_VALS } from './pgn-chess.js';
import {
  PIECE_NAMES,
  analyzeMoveTactics,
  detectForkAfterUci,
  detectDiscoveredAttack,
  detectPinOrSkewer,
  buildGameInsights
} from './tactics-engine.js';

const PIECE_WORDS = PIECE_NAMES;

const FILE_SPOKEN = {
  a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', f: 'F', g: 'G', h: 'H'
};

const RANK_SPOKEN = {
  '1': 'one', '2': 'two', '3': 'three', '4': 'four',
  '5': 'five', '6': 'six', '7': 'seven', '8': 'eight'
};

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function sqToSpoken(sq) {
  if (!sq || sq.length < 2) return sq || '';
  return `${FILE_SPOKEN[sq[0]] || sq[0]} ${RANK_SPOKEN[sq[1]] || sq[1]}`;
}

export function sanToSpoken(san) {
  if (!san) return '';
  let s = san.trim();
  const isMate = s.endsWith('#');
  const isCheck = !isMate && s.endsWith('+');
  s = s.replace(/[+#!?]+$/g, '');

  let core = '';
  if (s === 'O-O' || s === '0-0') {
    core = 'castles kingside';
  } else if (s === 'O-O-O' || s === '0-0-0') {
    core = 'castles queenside';
  } else {
    let promo = '';
    const promoM = s.match(/=([QRBN])$/);
    if (promoM) {
      promo = `, promoting to a ${PIECE_WORDS[promoM[1]]}`;
      s = s.slice(0, -2);
    }
    const cap = s.includes('x');
    const clean = s.replace('x', '');
    const dest = clean.slice(-2);
    const prefix = clean.slice(0, -2);

    if (!prefix) {
      core = `pawn to ${sqToSpoken(dest)}`;
    } else if (/^[a-h]$/.test(prefix)) {
      core = cap
        ? `${FILE_SPOKEN[prefix]} takes ${sqToSpoken(dest)}`
        : `pawn to ${sqToSpoken(dest)}`;
    } else {
      const pieceName = PIECE_WORDS[prefix[0]] || 'piece';
      const disambig = prefix.slice(1);
      const rankOrd = { '1': 'first', '2': 'second', '3': 'third', '4': 'fourth', '5': 'fifth', '6': 'sixth', '7': 'seventh', '8': 'eighth' };
      const disStr = disambig
        ? (/^[a-h]$/.test(disambig)
            ? ` on the ${FILE_SPOKEN[disambig]} file`
            : (/^[1-8]$/.test(disambig)
                ? ` on the ${rankOrd[disambig]} rank`
                : ` from ${sqToSpoken(disambig)}`))
        : '';
      core = cap
        ? `${pieceName}${disStr} takes ${sqToSpoken(dest)}`
        : `${pieceName}${disStr} to ${sqToSpoken(dest)}`;
    }
    core += promo;
  }

  if (isMate) core += ', checkmate';
  else if (isCheck) core += ', check';
  return core;
}

function capFirst(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function pick(arr, seed) {
  return arr[Math.abs(seed) % arr.length];
}

// Interactive clickable token builders for the Coach speech bubble
function tokMotif(label) {
  return `<button type="button" class="coach-tok coach-tok-motif" data-tok="motif" title="Click to highlight this pattern on the board">${esc(label)}</button>`;
}

function tokBest(san, uci = '') {
  return `<button type="button" class="coach-tok coach-tok-best" data-tok="best" data-uci="${esc(uci)}" title="Click to highlight the best move">${esc(san)}</button>`;
}

function tokRefute(san, uci = '') {
  return `<button type="button" class="coach-tok coach-tok-refute" data-tok="refute" data-uci="${esc(uci)}" title="Click to highlight the refutation on the board">${esc(san)}</button>`;
}

function tokSq(label, sq) {
  return `<button type="button" class="coach-tok coach-tok-sq" data-tok="sq" data-sq="${esc(sq)}" title="Click to highlight ${esc(sq)} on the board">${esc(label)}</button>`;
}

function pieceSqSpoken(pieceCode, sq) {
  return `${PIECE_WORDS[pieceCode] || 'piece'} on ${sqToSpoken(sq)}`;
}

function pieceSqVisual(pieceCode, sq) {
  return tokSq(`${PIECE_WORDS[pieceCode] || 'piece'} on ${sq}`, sq);
}

function forkNoun(fork) {
  if (!fork) return 'fork';
  if (fork.type === 'pawn_fork') return 'pawn fork';
  if (fork.type === 'knight_fork') return 'knight fork';
  return 'double attack';
}

function buildOverviewPackage(review, userColor, insights) {
  const res = review.headers.Result;
  const openingName = review.opening.name;
  const seed = (review.moves?.length || 0) + Math.round(review.white.accuracy);

  if (userColor !== 'w' && userColor !== 'b') {
    const wAcc = review.white.accuracy.toFixed(0);
    const bAcc = review.black.accuracy.toFixed(0);
    let spoken = '';
    if (res === '1-0') {
      spoken = `${review.white.name} wins as White in the ${openingName}, scoring ${wAcc} percent accuracy against Black's ${bAcc}. Press right to inspect the turning points.`;
    } else if (res === '0-1') {
      spoken = `${review.black.name} wins with the black pieces in the ${openingName}, scoring ${bAcc} percent accuracy against White's ${wAcc}. Press right to walk through the key moments.`;
    } else {
      spoken = `A close draw between ${review.white.name} and ${review.black.name} in the ${openingName}. White hit ${wAcc} percent accuracy and Black hit ${bAcc}.`;
    }
    return { spoken, html: esc(spoken), tip: '' };
  }

  const you = userColor === 'w' ? review.white : review.black;
  const opp = userColor === 'w' ? review.black : review.white;
  const sideWord = userColor === 'w' ? 'White' : 'Black';
  const userWon = (userColor === 'w' && res === '1-0') || (userColor === 'b' && res === '0-1');
  const userLost = (userColor === 'w' && res === '0-1') || (userColor === 'b' && res === '1-0');

  const blunders = you.counts.blunder || 0;
  const misses = you.counts.miss || 0;
  const greats = (you.counts.brilliant || 0) + (you.counts.great || 0);
  const acc = you.accuracy.toFixed(0);
  const topLeak = insights && insights.buckets && insights.buckets[0] ? insights.buckets[0] : null;

  let spoken = '';
  if (userWon) {
    if (blunders === 0 && you.accuracy >= 80) {
      spoken = `Clean win with ${sideWord} in the ${openingName}. You played at ${acc} percent accuracy with zero blunders. Let's review your best decisions.`;
    } else if (greats > 0) {
      spoken = `Strong win with ${sideWord} in the ${openingName}. You posted ${acc} percent accuracy and found ${greats} sharp tactical ${greats === 1 ? 'shot' : 'shots'}.`;
    } else if (blunders >= 2) {
      spoken = `Wild win in the ${openingName} at ${acc} percent accuracy. Let's clean up the rough spots and see where you could have closed it out faster.`;
    } else {
      spoken = `Solid win with ${sideWord} in the ${openingName} at ${acc} percent accuracy. Let's look at how you took over and spot ${misses > 0 ? 'a few faster knockouts' : 'the decisive turning points'}.`;
    }
  } else if (userLost) {
    if (blunders >= 2) {
      spoken = `Tough game against ${opp.name} in the ${openingName} at ${acc} percent accuracy. A couple of key turning points decided it. Let's drill those exact moments right now.`;
    } else {
      spoken = `Hard-fought game as ${sideWord} in the ${openingName} at ${acc} percent accuracy. Let's isolate the critical moment so you win this structure next time.`;
    }
  } else {
    spoken = `Balanced game in the ${openingName} at ${acc} percent accuracy with ${sideWord}. Press right to step through the key moments.`;
  }

  const tip = topLeak
    ? `Primary focus from this match: ${topLeak.label} (${topLeak.plies.length}). Open Insights or press D to drill your mistakes.`
    : 'Zero major leaks detected. Try Think First mode (Q) to test yourself on key positions.';

  return { spoken, html: esc(spoken), tip };
}

function buildMovePackage(m, userColor, insight, endMeta = null) {
  const isStudy = (userColor !== 'w' && userColor !== 'b');
  const isUser = !isStudy && (m.c === userColor);
  const isOpponent = !isStudy && (m.c !== userColor);
  const actor = isUser ? 'You' : (m.c === 'w' ? 'White' : 'Black');
  const actorPoss = isUser ? 'your' : (m.c === 'w' ? "White's" : "Black's");
  const oppWord = m.c === 'w' ? 'Black' : 'White';
  const oppPoss = isOpponent ? 'your' : (m.c === 'w' ? "Black's" : "White's");

  const san = m.s || '';
  const bestSan = m.bs || '';
  const bestUci = m.bu || '';
  const spoken = capFirst(sanToSpoken(san));
  const bestSpoken = capFirst(sanToSpoken(bestSan));
  const tags = m.motifs || [];
  const capWord = m.captured ? PIECE_WORDS[m.captured] : '';
  const movedSq = m.u ? m.u.slice(2, 4) : '';
  const seed = m.p * 7 + (san ? san.charCodeAt(0) : 0);

  const isEndOfGame = !!(endMeta && endMeta.isEndOfGame);
  const result = endMeta ? endMeta.result : '*';
  const term = String(endMeta?.termination || '').toLowerCase();
  const userWon = !isStudy && ((userColor === 'w' && result === '1-0') || (userColor === 'b' && result === '0-1'));
  const userLost = !isStudy && ((userColor === 'w' && result === '0-1') || (userColor === 'b' && result === '1-0'));

  const endSuffix = () => {
    if (!isEndOfGame || tags.includes('checkmate')) return '';
    if (result === '1/2-1/2') return ' Both players agree to a draw.';
    if (userWon) {
      if (term.includes('time')) return ' Time runs out, and the win is yours.';
      if (term.includes('resign')) return ' That forces resignation. Well played.';
      return ' That wraps up the win.';
    }
    if (userLost) {
      if (term.includes('time')) return ' Tough loss on the clock.';
      if (term.includes('resign')) return ' That leads to resignation.';
      return ' That decides the game.';
    }
    if (term.includes('resign')) return ' That forces resignation right here.';
    if (term.includes('time')) return ' The clock decides it right here.';
    return '';
  };

  const endTxt = endSuffix();
  const key = insight ? insight.motifKey : null;
  const det = insight ? (insight.details || {}) : {};

  // 1. Checkmate
  if (key === 'checkmate' || tags.includes('checkmate')) {
    if (isUser) {
      const sp = `${spoken}. Game over, clean finishing blow.`;
      const ht = `<strong>${esc(san)}</strong> delivers ${tokMotif('checkmate')}. Game over, clean finishing blow.`;
      return { spoken: sp, html: ht, tip: '' };
    }
    if (isOpponent) {
      const sp = `${spoken}. Rough finish, let's check the earlier turning point.`;
      const ht = `<strong>${esc(san)}</strong> delivers ${tokMotif('checkmate')}. Check the earlier turning point to prevent this net.`;
      return { spoken: sp, html: ht, tip: '' };
    }
    const sp = `${spoken}. Game over, the king has no escape.`;
    const ht = `<strong>${esc(san)}</strong> delivers ${tokMotif('checkmate')}. The king has no escape.`;
    return { spoken: sp, html: ht, tip: '' };
  }

  // 2. Book moves
  if (m.cl === 'book') {
    const isCenter = key === 'center_claim';
    const sp = isCenter
      ? `${spoken}. Standard opening theory, staking a direct claim in the center.${endTxt}`
      : pick([
        `${spoken}. Solid book move, developing smoothly.`,
        `${spoken}. Standard opening theory, keeping the structure healthy.`,
        `${spoken}. Clean textbook move, preparing the pieces for the middlegame.`
      ], seed) + endTxt;
    const ht = isCenter
      ? `<strong>${esc(san)}</strong> is standard theory, claiming direct control of the center.${esc(endTxt)}`
      : `<strong>${esc(san)}</strong> follows opening theory, keeping development and structure sound.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  // 3. Brilliant
  if (m.cl === 'brilliant') {
    const pName = PIECE_WORDS[m.piece] || 'piece';
    if (isUser) {
      const sp = `Brilliant sacrifice! ${spoken} puts your ${pName} into the fire on ${sqToSpoken(movedSq)} and blows the position open.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> is a ${tokMotif('brilliant sacrifice')} on ${tokSq(movedSq, movedSq)}, breaking the position wide open.${esc(endTxt)}`;
      return { spoken: sp, html: ht, tip: '' };
    }
    const sp = `Brilliant move by ${actor} with ${sanToSpoken(san)}, sacrificing the ${pName} on ${sqToSpoken(movedSq)} for decisive tactics.${endTxt}`;
    const ht = `${esc(actor)} finds a ${tokMotif('brilliant sacrifice')} with <strong>${esc(san)}</strong> on ${tokSq(movedSq, movedSq)}.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  // 4. Blunders & Mistakes with exact tactical reasons
  if (m.cl === 'blunder' || m.cl === 'mistake') {
    if (key === 'walked_into_mate') {
      const refSan = det.refSan || '';
      const sp = isUser
        ? `${spoken} walks into a forced checkmate. ${bestSpoken} was needed immediately to keep your king safe.${endTxt}`
        : `${spoken} walks into a forced checkmate. ${actor} needed ${bestSpoken} to defend the king.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> walks into a ${tokMotif('forced checkmate')}${refSan ? ` starting with ${tokRefute(refSan, det.refUci)}` : ''}. Play ${tokBest(bestSan, bestUci)} to defend.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: Always check opponent checks and mating threats before making a quiet move.' : '';
      return { spoken: sp, html: ht, tip };
    }

    if (key === 'allowed_fork' && det.fork) {
      const fk = det.fork;
      const t1 = fk.targets[0];
      const t2 = fk.targets[1];
      const fNoun = forkNoun(fk);
      const refSan = det.refSan || fk.toSq;
      const refSpoken = det.refSan ? sanToSpoken(det.refSan) : sqToSpoken(fk.toSq);
      const sp = isUser
        ? `${spoken} walks straight into ${refSpoken}, a ${fNoun} hitting your ${pieceSqSpoken(t1.piece, t1.sq)} and ${pieceSqSpoken(t2.piece, t2.sq)}. ${bestSpoken} kept everything safe.${endTxt}`
        : `${spoken} allows ${refSpoken}, a ${fNoun} hitting ${actorPoss} ${pieceSqSpoken(t1.piece, t1.sq)} and ${pieceSqSpoken(t2.piece, t2.sq)}. ${bestSpoken} avoided the tactic.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> walks into ${tokRefute(refSan, det.refUci)}, a ${tokMotif(fNoun)} hitting ${esc(actorPoss)} ${pieceSqVisual(t1.piece, t1.sq)} and ${pieceSqVisual(t2.piece, t2.sq)}. ${tokBest(bestSan, bestUci)} kept everything safe.${esc(endTxt)}`;
      const tip = isUser ? `Rule of thumb: Before moving, check if an enemy ${PIECE_WORDS[fk.attackerPiece]} can fork two of your pieces next turn.` : '';
      return { spoken: sp, html: ht, tip };
    }

    if (key === 'missed_fork' && det.fork) {
      const fk = det.fork;
      const t1 = fk.targets[0];
      const t2 = fk.targets[1];
      const fNoun = forkNoun(fk);
      const sp = isUser
        ? `${spoken} misses a winning ${fNoun}. ${bestSpoken} hit ${oppPoss} ${pieceSqSpoken(t1.piece, t1.sq)} and ${pieceSqSpoken(t2.piece, t2.sq)} at once.${endTxt}`
        : `${actor} misses a winning ${fNoun} with ${sanToSpoken(bestSan)}, which would hit ${oppPoss} ${pieceSqSpoken(t1.piece, t1.sq)} and ${pieceSqSpoken(t2.piece, t2.sq)}.${endTxt}`;
      const ht = `${isUser ? `<strong>${esc(san)}</strong> misses` : `${esc(actor)} misses`} a winning ${tokMotif(fNoun)} with ${tokBest(bestSan, bestUci)}, hitting ${esc(oppPoss)} ${pieceSqVisual(t1.piece, t1.sq)} and ${pieceSqVisual(t2.piece, t2.sq)}.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: Scan every forcing pawn push and knight jump for double attacks.' : '';
      return { spoken: sp, html: ht, tip };
    }

    if (key === 'hung_moved_piece') {
      const pName = PIECE_WORDS[det.hungPiece || m.piece] || 'piece';
      const attPartSp = det.attackerSq ? ` to ${oppPoss} ${pieceSqSpoken(det.attackerPiece, det.attackerSq)}` : '';
      const attPartHt = det.attackerSq ? ` to ${esc(oppPoss)} ${pieceSqVisual(det.attackerPiece, det.attackerSq)}` : '';
      const sp = isUser
        ? `${spoken} drops your ${pName} straight onto an attacked square on ${sqToSpoken(movedSq)}${attPartSp}. ${bestSpoken} kept it safe.${endTxt}`
        : `${spoken} drops ${actorPoss} ${pName} on ${sqToSpoken(movedSq)}${attPartSp}. ${bestSpoken} was much safer.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> ${tokMotif(`hangs the ${pName}`)} on ${tokSq(movedSq, movedSq)}${attPartHt}. ${tokBest(bestSan, bestUci)} kept everything protected.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: Count attackers on your destination square before letting go of the piece.' : '';
      return { spoken: sp, html: ht, tip };
    }

    if (key === 'left_hanging' && det.hungSq) {
      const pName = PIECE_WORDS[det.hungPiece] || 'piece';
      const attPartSp = det.attackerSq ? ` to ${oppPoss} ${pieceSqSpoken(det.attackerPiece, det.attackerSq)}` : '';
      const attPartHt = det.attackerSq ? ` to ${esc(oppPoss)} ${pieceSqVisual(det.attackerPiece, det.attackerSq)}` : '';
      const sp = isUser
        ? `${spoken} leaves your ${pName} on ${sqToSpoken(det.hungSq)} hanging${attPartSp}. ${bestSpoken} saved the piece.${endTxt}`
        : `${spoken} leaves ${actorPoss} ${pName} on ${sqToSpoken(det.hungSq)} hanging${attPartSp}. ${bestSpoken} was required.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> leaves ${esc(actorPoss)} ${pieceSqVisual(det.hungPiece, det.hungSq)} ${tokMotif('hanging')}${attPartHt}. ${tokBest(bestSan, bestUci)} saved it.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: After every opponent move, check which of your pieces just became attacked.' : '';
      return { spoken: sp, html: ht, tip };
    }

    if ((key === 'allowed_pin' || key === 'allowed_skewer') && det.pin) {
      const pn = det.pin;
      const pWord = key === 'allowed_pin' ? 'pin' : 'skewer';
      const refSan = det.refSan || pn.sliderSq;
      const refSpoken = det.refSan ? sanToSpoken(det.refSan) : sqToSpoken(pn.sliderSq);
      const sp = `${spoken} walks into ${refSpoken}, lining up a ${pWord} against ${actorPoss} ${pieceSqSpoken(pn.frontPiece, pn.frontSq)} and ${pieceSqSpoken(pn.behindPiece, pn.behindSq)}. ${bestSpoken} prevented it.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> walks into ${tokRefute(refSan, det.refUci)}, setting up a ${tokMotif(pWord)} on ${pieceSqVisual(pn.frontPiece, pn.frontSq)} and ${pieceSqVisual(pn.behindPiece, pn.behindSq)}. Play ${tokBest(bestSan, bestUci)} instead.${esc(endTxt)}`;
      const tip = isUser ? `Rule of thumb: Watch diagonals and files where your high-value pieces line up for a ${pWord}.` : '';
      return { spoken: sp, html: ht, tip };
    }

    if (key === 'missed_capture' && det.targetSq) {
      const tName = PIECE_WORDS[det.targetPiece] || 'piece';
      const sp = isUser
        ? `${spoken} overlooks a free ${tName} on ${sqToSpoken(det.targetSq)}. ${bestSpoken} won material on the spot.${endTxt}`
        : `${actor} plays ${sanToSpoken(san)} and misses ${bestSpoken}, winning the ${tName} on ${sqToSpoken(det.targetSq)}.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> overlooks the ${pieceSqVisual(det.targetPiece, det.targetSq)}. ${tokBest(bestSan, bestUci)} ${tokMotif(`wins the ${tName}`)} immediately.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: Check every legal capture on the board before playing a quiet move.' : '';
      return { spoken: sp, html: ht, tip };
    }

    if (m.cl === 'blunder') {
      const sp = isUser
        ? `${spoken} is a serious blunder that gives away the position. ${bestSpoken} kept you firmly in control.${endTxt}`
        : `${spoken} is a major blunder by ${actor}. ${bestSpoken} was needed to hold the position together.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> gives away a major chunk of the position. ${tokBest(bestSan, bestUci)} kept things under control.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: Pause before forcing swings and verify your pieces stay coordinated.' : '';
      return { spoken: sp, html: ht, tip };
    }

    const sp = isUser
      ? `${spoken} loosens your position and hands back the initiative. ${bestSpoken} kept tighter control.${endTxt}`
      : `${spoken} is a mistake by ${actor}, opening up counterplay. ${bestSpoken} was much more solid.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> concedes the initiative. ${tokBest(bestSan, bestUci)} kept much tighter control.${esc(endTxt)}`;
    const tip = isUser ? 'Rule of thumb: Ask what your move improves and what squares it leaves behind.' : '';
    return { spoken: sp, html: ht, tip };
  }

  // 5. Misses
  if (m.cl === 'miss') {
    if (key === 'missed_mate') {
      const sp = isUser
        ? `${spoken} lets a forced checkmate slip away. ${bestSpoken} finished the game immediately.${endTxt}`
        : `${spoken} misses a forced checkmate. ${bestSpoken} ended it on the spot.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> misses a ${tokMotif('forced checkmate')}. ${tokBest(bestSan, bestUci)} closed the game immediately.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: When the enemy king is exposed, calculate every check first.' : '';
      return { spoken: sp, html: ht, tip };
    }
    if (key === 'missed_fork' && det.fork) {
      const fk = det.fork;
      const t1 = fk.targets[0], t2 = fk.targets[1];
      const fNoun = forkNoun(fk);
      const sp = `${spoken} misses a sharper ${fNoun}. ${bestSpoken} hit ${oppPoss} ${pieceSqSpoken(t1.piece, t1.sq)} and ${pieceSqSpoken(t2.piece, t2.sq)} together.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> misses a ${tokMotif(fNoun)}: ${tokBest(bestSan, bestUci)} hits ${pieceSqVisual(t1.piece, t1.sq)} and ${pieceSqVisual(t2.piece, t2.sq)} together.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: Look for forcing double attacks before settling for a solid move.' : '';
      return { spoken: sp, html: ht, tip };
    }
    if (key === 'missed_discovered' && det.disc) {
      const ds = det.disc;
      const sp = `${spoken} misses a discovered attack. ${bestSpoken} unleashed the ${pieceSqSpoken(ds.sliderPiece, ds.sliderSq)} onto the ${pieceSqSpoken(ds.targetPiece, ds.targetSq)}.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> misses a ${tokMotif('discovered attack')}: ${tokBest(bestSan, bestUci)} opens the ${pieceSqVisual(ds.sliderPiece, ds.sliderSq)} onto the ${pieceSqVisual(ds.targetPiece, ds.targetSq)}.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: Notice whenever your sliding pieces line up with an enemy queen, rook, or king.' : '';
      return { spoken: sp, html: ht, tip };
    }
    if (key === 'missed_pin' && det.pin) {
      const pn = det.pin;
      const pWord = pn.type === 'pin' ? 'pin' : 'skewer';
      const sp = `${spoken} misses a tactical ${pWord}. ${bestSpoken} targeted the ${pieceSqSpoken(pn.frontPiece, pn.frontSq)} in front of the ${pieceSqSpoken(pn.behindPiece, pn.behindSq)}.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> misses a ${tokMotif(pWord)} with ${tokBest(bestSan, bestUci)} against ${pieceSqVisual(pn.frontPiece, pn.frontSq)} and ${pieceSqVisual(pn.behindPiece, pn.behindSq)}.${esc(endTxt)}`;
      const tip = isUser ? `Rule of thumb: Check diagonals and files for ${pWord}s before committing.` : '';
      return { spoken: sp, html: ht, tip };
    }
    if (key === 'missed_capture' && det.targetSq) {
      const tName = PIECE_WORDS[det.targetPiece] || 'piece';
      const sp = isUser
        ? `${spoken} leaves a free ${tName} on ${sqToSpoken(det.targetSq)}. ${bestSpoken} won it right away.${endTxt}`
        : `${actor} misses ${bestSpoken}, which won the ${tName} on ${sqToSpoken(det.targetSq)}.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> leaves a free ${pieceSqVisual(det.targetPiece, det.targetSq)}. ${tokBest(bestSan, bestUci)} ${tokMotif('wins material')} cleanly.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: Scan all captures first so free material never slips by.' : '';
      return { spoken: sp, html: ht, tip };
    }
    if (key === 'allowed_counter_fork' && det.fork) {
      const fk = det.fork;
      const t1 = fk.targets[0], t2 = fk.targets[1];
      const fNoun = forkNoun(fk);
      const refSan = det.refSan || fk.toSq;
      const refSpoken = det.refSan ? sanToSpoken(det.refSan) : sqToSpoken(fk.toSq);
      const sp = `${spoken} gives ${oppWord} counterplay with ${refSpoken}, a ${fNoun} on ${pieceSqSpoken(t1.piece, t1.sq)} and ${pieceSqSpoken(t2.piece, t2.sq)}. ${bestSpoken} shut that down first.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> allows the counter-${tokMotif(fNoun)} ${tokRefute(refSan, det.refUci)} on ${pieceSqVisual(t1.piece, t1.sq)} and ${pieceSqVisual(t2.piece, t2.sq)}. ${tokBest(bestSan, bestUci)} shut it down first.${esc(endTxt)}`;
      const tip = isUser ? 'Rule of thumb: Before grabbing material, check your opponent’s sharpest counter-threat.' : '';
      return { spoken: sp, html: ht, tip };
    }
    const sp = isUser
      ? `${spoken} lets some pressure slip. ${bestSpoken} was a much faster knockout.${endTxt}`
      : `${actor} lets you off the hook with ${sanToSpoken(san)}. ${bestSpoken} was much more punishing.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> eases the pressure. ${tokBest(bestSan, bestUci)} kept a much stronger grip.${esc(endTxt)}`;
    const tip = isUser ? 'Rule of thumb: When already winning, look for the most forcing move that denies counterplay.' : '';
    return { spoken: sp, html: ht, tip };
  }

  // 6. Inaccuracies
  if (m.cl === 'inaccuracy') {
    if (key === 'played_discovered_inacc' && det.disc) {
      const ds = det.disc;
      const dLabel = ds.type === 'discovered_check' ? 'discovered check' : 'discovered attack';
      const sp = `${spoken} opens a ${dLabel} from ${actorPoss} ${pieceSqSpoken(ds.sliderPiece, ds.sliderSq)} onto ${oppPoss} ${pieceSqSpoken(ds.targetPiece, ds.targetSq)}, though ${bestSpoken} was even sharper.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> opens a ${tokMotif(dLabel)} from ${esc(actorPoss)} ${pieceSqVisual(ds.sliderPiece, ds.sliderSq)} onto ${esc(oppPoss)} ${pieceSqVisual(ds.targetPiece, ds.targetSq)}, though ${tokBest(bestSan, bestUci)} was even sharper.${esc(endTxt)}`;
      return { spoken: sp, html: ht, tip: '' };
    }
    if (key === 'played_fork_inacc' && det.fork) {
      const fk = det.fork;
      const t1 = fk.targets[0], t2 = fk.targets[1];
      const fNoun = forkNoun(fk);
      const sp = `${spoken} sets up a ${fNoun} on ${pieceSqSpoken(t1.piece, t1.sq)} and ${pieceSqSpoken(t2.piece, t2.sq)}, though ${bestSpoken} kept an even stronger grip.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> sets up a ${tokMotif(fNoun)} on ${pieceSqVisual(t1.piece, t1.sq)} and ${pieceSqVisual(t2.piece, t2.sq)}, though ${tokBest(bestSan, bestUci)} was sharper.${esc(endTxt)}`;
      return { spoken: sp, html: ht, tip: '' };
    }
    const sp = isUser
      ? `${spoken} is playable, just a touch slow. ${bestSpoken} kept sharper initiative.${endTxt}`
      : `${spoken} is a slight inaccuracy by ${actor}. ${bestSpoken} fought harder for the initiative.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> is slightly passive. ${tokBest(bestSan, bestUci)} kept sharper initiative.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  // 7. Great, Best, Excellent, Good: explain the exact chess concept
  if (key === 'played_fork' && det.fork) {
    const fk = det.fork;
    const t1 = fk.targets[0], t2 = fk.targets[1];
    const fNoun = forkNoun(fk);
    const sp = `${spoken} lands a crisp ${fNoun}, hitting ${oppPoss} ${pieceSqSpoken(t1.piece, t1.sq)} and ${pieceSqSpoken(t2.piece, t2.sq)} at once.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> lands a ${tokMotif(fNoun)} hitting ${esc(oppPoss)} ${pieceSqVisual(t1.piece, t1.sq)} and ${pieceSqVisual(t2.piece, t2.sq)}.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (key === 'played_discovered' && det.disc) {
    const ds = det.disc;
    const dLabel = ds.type === 'discovered_check' ? 'discovered check' : 'discovered attack';
    const sp = `${spoken} unleashes a ${dLabel} from ${actorPoss} ${pieceSqSpoken(ds.sliderPiece, ds.sliderSq)} onto ${oppPoss} ${pieceSqSpoken(ds.targetPiece, ds.targetSq)}.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> opens a ${tokMotif(dLabel)} from ${esc(actorPoss)} ${pieceSqVisual(ds.sliderPiece, ds.sliderSq)} onto ${esc(oppPoss)} ${pieceSqVisual(ds.targetPiece, ds.targetSq)}.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if ((key === 'played_pin' || key === 'played_skewer') && det.pin) {
    const pn = det.pin;
    const pWord = key === 'played_pin' ? 'pin' : 'skewer';
    const sp = `${spoken} sets up a strong ${pWord} against ${oppPoss} ${pieceSqSpoken(pn.frontPiece, pn.frontSq)} and ${pieceSqSpoken(pn.behindPiece, pn.behindSq)}.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> creates a ${tokMotif(pWord)} lining up ${pieceSqVisual(pn.frontPiece, pn.frontSq)} and ${pieceSqVisual(pn.behindPiece, pn.behindSq)}.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (key === 'king_safety') {
    const sp = `${spoken}, securing king safety and connecting the rooks.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> secures ${tokMotif('king safety')} and connects the rooks.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (key === 'simplify') {
    const sp = `${spoken} simplifies cleanly. Trading pieces while ahead in material kills ${oppWord}'s counterplay.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> is ${tokMotif('clean simplification')}. Trading down while ahead removes ${esc(oppWord)}'s counterplay.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (key === 'won_material') {
    const sp = isUser
      ? `Clean pickup. ${spoken} wins the ${capWord} on ${sqToSpoken(movedSq)} without hesitation.${endTxt}`
      : `${spoken} wins the ${capWord} on ${sqToSpoken(movedSq)} cleanly.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> wins the ${pieceSqVisual(m.captured, movedSq)} cleanly.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (key === 'passed_pawn') {
    const sp = `${spoken} pushes a dangerous passed pawn forward, tying down ${oppWord}'s pieces.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> advances a dangerous ${tokMotif('passed pawn')} on ${tokSq(movedSq, movedSq)}.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (key === 'seventh_rank') {
    const sp = `${spoken} invades the seventh rank, putting immediate pressure on the pawns and king.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> invades the ${tokMotif('seventh rank')} on ${tokSq(movedSq, movedSq)}.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (key === 'open_file') {
    const sp = `${spoken} claims the open ${det.file} file, maximizing rook activity.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> claims the ${tokMotif(`open ${det.file}-file`)} on ${tokSq(movedSq, movedSq)}.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (key === 'development') {
    const pName = PIECE_WORDS[det.piece || m.piece] || 'piece';
    const sp = `${spoken} develops the ${pName} smoothly toward active squares.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> develops the ${esc(pName)} smoothly toward active squares.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (m.cl === 'great') {
    const sp = isUser
      ? `Sharp find. ${spoken} is the only move that keeps full control of the position.${endTxt}`
      : `Accurate find by ${actor}. ${spoken} is the only strong reply here.${endTxt}`;
    const ht = `<strong>${esc(san)}</strong> is the key accurate move that holds the initiative.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (m.cl === 'best') {
    if (san.includes('+')) {
      const sp = `${spoken} is Stockfish's top choice, throwing in a sharp check to keep the king off balance.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> is best, throwing in a sharp check to keep the king uncomfortable.${esc(endTxt)}`;
      return { spoken: sp, html: ht, tip: '' };
    }
    const sp = pick([
      `${spoken} is Stockfish's top choice, keeping maximum control.`,
      `Spot on. ${spoken} hits the exact strongest square on the board.`,
      `Clean and accurate. ${spoken} keeps the position firmly in hand.`
    ], seed) + endTxt;
    const ht = `<strong>${esc(san)}</strong> is Stockfish's top move, keeping maximum coordination and control.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  if (m.cl === 'excellent') {
    if (tags.includes('promotion')) {
      const sp = `${spoken} promotes cleanly, adding decisive firepower.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> promotes cleanly, adding decisive firepower.${esc(endTxt)}`;
      return { spoken: sp, html: ht, tip: '' };
    }
    if (tags.includes('capture')) {
      const sp = `Clean capture with ${sanToSpoken(san)}, keeping the position well balanced.${endTxt}`;
      const ht = `<strong>${esc(san)}</strong> captures cleanly, keeping the position under control.${esc(endTxt)}`;
      return { spoken: sp, html: ht, tip: '' };
    }
    const sp = pick([
      `${spoken} improves piece coordination cleanly.`,
      `Solid move. ${spoken} keeps everything well defended and active.`,
      `${spoken} maintains steady pressure with zero wasted motion.`
    ], seed) + endTxt;
    const ht = `<strong>${esc(san)}</strong> improves piece coordination and keeps the position solid.${esc(endTxt)}`;
    return { spoken: sp, html: ht, tip: '' };
  }

  // Good move
  const showAlt = bestSan && bestSan !== san;
  const sp = showAlt
    ? `${spoken} is solid, though ${bestSpoken} offered slightly more pressure.${endTxt}`
    : `${spoken} is a solid, playable move.${endTxt}`;
  const ht = showAlt
    ? `<strong>${esc(san)}</strong> is solid, though ${tokBest(bestSan, bestUci)} offered slightly more pressure.${esc(endTxt)}`
    : `<strong>${esc(san)}</strong> is solid and keeps the position steady.${esc(endTxt)}`;
  return { spoken: sp, html: ht, tip: '' };
}

// Motif-aware Show Moves PV narration (explains WHY each step of the best line works!)
export function buildPvStepText(move, stepIdx, userColor) {
  if (!move || !move.pv || !move.pv[stepIdx]) return '';
  const san = move.pv[stepIdx];
  const uci = move.pvu ? move.pvu[stepIdx] : '';
  const spoken = sanToSpoken(san);
  const startIsWhite = move.c === 'w';
  const stepIsWhite = startIsWhite ? (stepIdx % 2 === 0) : (stepIdx % 2 === 1);
  const stepColor = stepIsWhite ? 'w' : 'b';
  const isUserStep = (stepIsWhite && userColor === 'w') || (!stepIsWhite && userColor === 'b');
  const oppLabel = stepIsWhite ? 'White' : 'Black';

  if (san.endsWith('#')) {
    return isUserStep
      ? `Finish it with ${spoken}. Game over.`
      : `${oppLabel} finishes the game with ${spoken}.`;
  }

  // Reconstruct the board right before this PV step to detect forks, pins, discoveries, or piece wins
  let reason = '';
  if (move.fenBefore && move.pvu && uci) {
    try {
      let b = parseFenBoard(move.fenBefore);
      for (let i = 0; i < stepIdx; i++) {
        b = applyUciToBoardMap(b, move.pvu[i]);
      }
      const fk = detectForkAfterUci(b, uci, stepColor);
      if (fk) {
        const t1 = fk.targets[0], t2 = fk.targets[1];
        reason = `, forking the ${pieceSqSpoken(t1.piece, t1.sq)} and ${pieceSqSpoken(t2.piece, t2.sq)}`;
      } else {
        const bAfter = applyUciToBoardMap(b, uci);
        const ds = detectDiscoveredAttack(b, bAfter, uci, stepColor);
        if (ds) {
          reason = `, uncovering an attack on the ${pieceSqSpoken(ds.targetPiece, ds.targetSq)}`;
        } else {
          const pn = detectPinOrSkewer(bAfter, uci, stepColor);
          if (pn) {
            reason = `, lining up a ${pn.type} on the ${pieceSqSpoken(pn.frontPiece, pn.frontSq)}`;
          } else if (san.includes('x')) {
            const cap = b[uci.slice(2, 4)];
            if (cap && (PIECE_VALS[cap[1]] || 0) >= 3) {
              reason = `, winning the ${PIECE_WORDS[cap[1]]}`;
            }
          }
        }
      }
    } catch (e) {}
  }

  const cleanCastle = san.replace(/[+#!?]+$/g, '').replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O');
  if (cleanCastle === 'O-O' || cleanCastle === 'O-O-O') {
    const side = cleanCastle === 'O-O' ? 'kingside' : 'queenside';
    const checkSuffix = san.includes('+') ? ' with check' : '';
    return isUserStep
      ? `${stepIdx === 0 ? 'Start by castling' : 'Next, castle'} ${side}${checkSuffix} to tuck your king safely away.`
      : `${oppLabel} castles ${side}${checkSuffix} to get the king to safety.`;
  }

  if (reason) {
    return isUserStep
      ? `${stepIdx === 0 ? 'Start with' : 'Follow up with'} ${spoken}${reason}.`
      : `${oppLabel} plays ${spoken}${reason}.`;
  }

  if (san.includes('+')) {
    return isUserStep
      ? `${stepIdx === 0 ? 'Start with' : 'Throw in'} ${spoken}, forcing the king to respond.`
      : `${oppLabel} answers with ${spoken}.`;
  }
  if (san.includes('x')) {
    return isUserStep
      ? `${stepIdx === 0 ? 'Strike with' : 'Continue with'} ${spoken}.`
      : `${oppLabel} recaptures with ${spoken}.`;
  }
  return isUserStep
    ? `${stepIdx === 0 ? 'Play' : 'Follow up with'} ${spoken}, keeping full control.`
    : `${oppLabel} responds with ${spoken}.`;
}

export function generateBuiltInCoachBundle(review, userColor) {
  const scripts = {};
  const visuals = {};
  const totalPlies = review.moves.length;
  const result = review.headers?.Result || '*';
  const termination = review.headers?.Termination || '';

  // First pass: attach tactical & positional insights to every move
  for (let i = 0; i < totalPlies; i++) {
    const m = review.moves[i];
    const nextMove = review.moves[i + 1] || null;
    const fallbackRefUci = nextMove ? (nextMove.bu || '') : '';
    const fallbackRefSan = nextMove ? (nextMove.bs || '') : '';
    m.insight = analyzeMoveTactics(m, fallbackRefUci, fallbackRefSan);
  }

  // Build game-level Insights & Error Diagnosis
  const insights = buildGameInsights(review, userColor);
  review.insights = insights;

  const overview = buildOverviewPackage(review, userColor, insights);
  scripts['0'] = overview.spoken;
  visuals['0'] = { html: overview.html, tip: overview.tip };

  for (let i = 0; i < totalPlies; i++) {
    const m = review.moves[i];
    const pkg = buildMovePackage(m, userColor, m.insight, {
      isEndOfGame: i === totalPlies - 1,
      result,
      termination
    });
    m.note = pkg.spoken;
    scripts[String(m.p)] = pkg.spoken;
    visuals[String(m.p)] = { html: pkg.html, tip: pkg.tip };
  }

  return {
    source: 'built-in',
    scripts,
    visuals,
    insights
  };
}
