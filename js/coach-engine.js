// Tactical Coach Commentary Engine:
// 1. Natural spoken move notation ("knight to F six", "C takes B five", "castles kingside")
// 2. Board-aware tactical coach (names exact hanging pieces, squares, and missed captures offline)

import { parseFenBoard, computeHangingAndThreats, PIECE_VALS } from './pgn-chess.js';

const PIECE_WORDS = {
  K: 'king',
  Q: 'queen',
  R: 'rook',
  B: 'bishop',
  N: 'knight',
  P: 'pawn'
};

const FILE_SPOKEN = {
  a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', f: 'F', g: 'G', h: 'H'
};

const RANK_SPOKEN = {
  '1': 'one', '2': 'two', '3': 'three', '4': 'four',
  '5': 'five', '6': 'six', '7': 'seven', '8': 'eight'
};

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

function buildOverviewScript(review, userColor) {
  const res = review.headers.Result;
  const openingName = review.opening.name;
  const seed = (review.moves?.length || 0) + Math.round(review.white.accuracy);

  // Objective tournament / study mode when reviewing someone else's game
  if (userColor !== 'w' && userColor !== 'b') {
    const wAcc = review.white.accuracy.toFixed(0);
    const bAcc = review.black.accuracy.toFixed(0);
    if (res === '1-0') {
      return pick([
        `Alright, let's dive in! ${review.white.name} takes it with the white pieces in the ${openingName}, posting ${wAcc} percent accuracy to Black's ${bAcc}. Let's check out where the game swung.`,
        `Nice win for ${review.white.name} as White in the ${openingName}! ${wAcc} percent accuracy against Black's ${bAcc}. Press right and let's walk through the big moments.`
      ], seed);
    }
    if (res === '0-1') {
      return pick([
        `Ooh, sharp win for ${review.black.name} with the black pieces in the ${openingName}! Black put up ${bAcc} percent accuracy against White's ${wAcc}. Let's see how it all unfolded.`,
        `Alright, ${review.black.name} pulls off the win with Black in the ${openingName}, hitting ${bAcc} percent accuracy to White's ${wAcc}. Let's break down the turning points.`
      ], seed);
    }
    return `Close battle between ${review.white.name} and ${review.black.name} in the ${openingName}. White finished at ${wAcc} percent accuracy and Black at ${bAcc}. Hit next to study the key moments.`;
  }

  const you = userColor === 'w' ? review.white : review.black;
  const opp = userColor === 'w' ? review.black : review.white;
  const sideWord = userColor === 'w' ? 'white' : 'black';
  const userWon = (userColor === 'w' && res === '1-0') || (userColor === 'b' && res === '0-1');
  const userLost = (userColor === 'w' && res === '0-1') || (userColor === 'b' && res === '1-0');

  const blunders = you.counts.blunder || 0;
  const greats = (you.counts.brilliant || 0) + (you.counts.great || 0);
  const acc = you.accuracy.toFixed(0);

  if (userWon) {
    if (blunders === 0 && you.accuracy >= 80) {
      return `Let's go! Super clean win with the ${sideWord} pieces in the ${openingName}. You played at ${acc} percent accuracy with zero blunders. Let's look back at your best shots!`;
    }
    if (greats > 0) {
      return `Nice win with the ${sideWord} pieces in the ${openingName}! You hit ${acc} percent accuracy and spotted ${greats} standout tactical ${greats === 1 ? 'find' : 'finds'}. Let's break it down.`;
    }
    if (blunders >= 2) {
      return `Whoa, what a rollercoaster in the ${openingName}! You walked away with the win at ${acc} percent accuracy. Let's see how you survived the chaos and where you could've finished it sooner.`;
    }
    return `Solid win with the ${sideWord} pieces in the ${openingName}! You posted ${acc} percent accuracy. Let's check where you took over and spot a few faster knockouts.`;
  }
  if (userLost) {
    if (blunders >= 2) {
      return `Oof, rough one against ${opp.name} in the ${openingName}. You scored ${acc} percent accuracy, and a couple of big swings decided it. Don't worry, let's fix those exact spots right now.`;
    }
    return `Tough fight with the ${sideWord} pieces in the ${openingName}. You played at ${acc} percent accuracy against ${opp.name}. Let's find the turning points so you crush this position next time.`;
  }
  return `Interesting game in the ${openingName}! You finished at ${acc} percent accuracy with the ${sideWord} pieces. Press right and let's walk through the critical moments.`;
}

function findBiggestHangingPiece(board, sideColor) {
  const { hangingSquares } = computeHangingAndThreats(board, sideColor === 'w' ? 'b' : 'w');
  let best = null;
  for (const sq of hangingSquares) {
    const pc = board[sq];
    if (!pc || pc[0] !== sideColor || pc[1] === 'P' || pc[1] === 'K') continue;
    const val = PIECE_VALS[pc[1]] || 0;
    if (!best || val > best.val) best = { sq, piece: pc[1], val };
  }
  return best;
}

function buildMoveScript(m, userColor, endMeta = null) {
  const isStudy = (userColor !== 'w' && userColor !== 'b');
  const isUser = !isStudy && (m.c === userColor);
  const isOpponent = !isStudy && (m.c !== userColor);
  const actor = isUser ? 'You' : (m.c === 'w' ? 'White' : 'Black');
  const oppWord = m.c === 'w' ? 'Black' : 'White';
  const spoken = capFirst(sanToSpoken(m.s));
  const bestSpoken = capFirst(sanToSpoken(m.bs));
  const tags = m.motifs || [];
  const capWord = m.captured ? PIECE_WORDS[m.captured] : '';
  const boardBefore = m.fenBefore ? parseFenBoard(m.fenBefore) : null;
  const boardAfter = m.fen ? parseFenBoard(m.fen) : null;
  const movedSq = m.u ? m.u.slice(2, 4) : '';
  const bestDestSq = m.bu ? m.bu.slice(2, 4) : '';
  const missedTargetPc = (boardBefore && bestDestSq && boardBefore[bestDestSq]) ? boardBefore[bestDestSq][1] : null;
  const missedTargetWord = missedTargetPc ? PIECE_WORDS[missedTargetPc] : '';
  const seed = m.p * 7 + (m.s ? m.s.charCodeAt(0) : 0);

  const isEndOfGame = !!(endMeta && endMeta.isEndOfGame);
  const result = endMeta ? endMeta.result : '*';
  const term = String(endMeta?.termination || '').toLowerCase();
  const userWon = !isStudy && ((userColor === 'w' && result === '1-0') || (userColor === 'b' && result === '0-1'));
  const userLost = !isStudy && ((userColor === 'w' && result === '0-1') || (userColor === 'b' && result === '1-0'));

  const endSuffix = () => {
    if (!isEndOfGame || tags.includes('checkmate')) return '';
    if (result === '1/2-1/2') return ' And they shake hands on a draw.';
    if (userWon) {
      if (term.includes('time')) return ' Time runs out, and the win is yours!';
      if (term.includes('resign')) return " That's enough for resignation, nice win!";
      return ' And that wraps up the win!';
    }
    if (userLost) {
      if (term.includes('time')) return ' Tough finish on the clock there.';
      if (term.includes('resign')) return ' And that leads to resignation, tough one.';
      return ' That seals the game.';
    }
    if (term.includes('resign')) return ' And that forces resignation right here.';
    if (term.includes('time')) return ' And the clock decides it right here.';
    return '';
  };

  // Checkmate (spoken already ends with ", checkmate", so never repeat the word)
  if (tags.includes('checkmate')) {
    if (isUser) {
      return pick([
        `Boom! ${spoken}! Game over, what a clean finish.`,
        `And that's lights out! ${spoken} seals the win on the spot.`,
        `Bang! ${spoken}! Nothing left to defend there, well played.`
      ], seed);
    }
    if (isOpponent) {
      return pick([
        `Oof, ${spoken}. Tough break, let's check where you can flip this around next time.`,
        `Ah, ${spoken}. Rough way to end it, let's look back at the turning point.`
      ], seed);
    }
    return pick([
      `Boom, ${spoken}! Lights out, that wraps it up on the spot.`,
      `${spoken}! Game over, nowhere left for the king to run.`
    ], seed);
  }

  if (m.cl === 'book') {
    const lines = [
      `${spoken}. Classic opening theory, fighting for healthy development.`,
      `${spoken}. Right out of the book, keeping the structure nice and solid.`,
      `${spoken}. Clean textbook move, staking a claim in the center.`,
      `${spoken}. Standard theory here, getting the pieces ready to play.`
    ];
    return pick(lines, seed) + endSuffix();
  }

  if (m.cl === 'brilliant') {
    if (isUser) {
      return pick([
        `Wait a second... ${spoken}?! Oh, that is nasty! You throw your ${PIECE_WORDS[m.piece]} straight into fire on ${sqToSpoken(movedSq)} and the tactics totally back it up!`,
        `No way! ${spoken}! Brilliant sacrifice! You put your ${PIECE_WORDS[m.piece]} on ${sqToSpoken(movedSq)} and blow the whole board wide open.`
      ], seed) + endSuffix();
    }
    if (isOpponent) {
      return `Whoa, hold on! ${actor} just dropped a brilliant sacrifice with ${sanToSpoken(m.s)}! Tough shot to face right here.` + endSuffix();
    }
    return pick([
      `Hold on! ${spoken}?! What a filthy sacrifice by ${actor}, ripping the whole position open!`,
      `Whoa, look at ${spoken}! Brilliant move by ${actor}, sacrificing on ${sqToSpoken(movedSq)} with killer tactics behind it.`
    ], seed) + endSuffix();
  }

  if (m.cl === 'great') {
    if (isUser) {
      if (m.captured && PIECE_VALS[m.captured] >= 3) {
        return pick([
          `Ooh, nice! ${spoken}! Great move, snapping off that free ${capWord} on ${sqToSpoken(movedSq)} and taking over.`,
          `Yes! ${spoken}! You spot the loose ${capWord} on ${sqToSpoken(movedSq)} and grab complete control.`
        ], seed) + endSuffix();
      }
      return pick([
        `Now we're talking! ${spoken}! That's the exact move to keep all the heat on.`,
        `Ooh, sharp find! ${spoken} is a great move, locking right onto the critical idea.`
      ], seed) + endSuffix();
    }
    if (isOpponent) {
      return m.captured && PIECE_VALS[m.captured] >= 3
        ? `Whoa, tough reply! ${actor} finds ${sanToSpoken(m.s)} and grabs the ${capWord} on ${sqToSpoken(movedSq)}.` + endSuffix()
        : `Careful, tough reply by ${actor}! ${spoken} is the exact move that puts pressure back on you.` + endSuffix();
    }
    return m.captured && PIECE_VALS[m.captured] >= 3
      ? pick([
        `Ooh, sharp! ${spoken} is a great find by ${actor}, snatching the ${capWord} on ${sqToSpoken(movedSq)}.`,
        `Nice spot by ${actor}! ${spoken} wins the ${capWord} on ${sqToSpoken(movedSq)} cleanly.`
      ], seed) + endSuffix()
      : pick([
        `Ooh, nice find by ${actor}! ${spoken} is the only crisp way to keep the pressure cranked up.`,
        `${spoken} is a great move by ${actor}, hitting the exact tactical point.`
      ], seed) + endSuffix();
  }

  if (m.cl === 'blunder') {
    if (tags.includes('walked_into_mate')) {
      return (isUser
        ? pick([
          `Oof, wait... ${spoken} walks straight into a forced checkmate! You really needed ${bestSpoken} to keep your king alive.`,
          `Yikes! ${spoken} lets a forced mate right onto the board. ${bestSpoken} was urgently needed here.`
        ], seed)
        : pick([
          `Whoa, hold on! ${spoken} walks straight into a forced checkmate! ${actor} just left the king wide open.`,
          `Wait, did ${actor} really just play ${sanToSpoken(m.s)}?! That walks right into forced mate!`
        ], seed)) + endSuffix();
    }
    if (tags.includes('hung_moved_piece')) {
      return (isUser
        ? pick([
          `Ouch! ${spoken} drops your ${PIECE_WORDS[m.piece]} straight onto a hot square on ${sqToSpoken(movedSq)}. ${bestSpoken} kept everything safe and active.`,
          `Oof, careful! ${spoken} leaves your ${PIECE_WORDS[m.piece]} completely exposed on ${sqToSpoken(movedSq)}. ${bestSpoken} was way safer.`
        ], seed)
        : pick([
          `Wait, really?! ${spoken} is a huge blunder by ${actor}! That ${PIECE_WORDS[m.piece]} on ${sqToSpoken(movedSq)} is completely free!`,
          `Oh really? ${actor} just put their ${PIECE_WORDS[m.piece]} right in front of the fire on ${sqToSpoken(movedSq)}!`
        ], seed)) + endSuffix();
    }
    const hung = boardAfter ? findBiggestHangingPiece(boardAfter, m.c) : null;
    if (hung) {
      return (isUser
        ? pick([
          `Ah, rough blunder! ${spoken} leaves your ${PIECE_WORDS[hung.piece]} on ${sqToSpoken(hung.sq)} totally undefended. ${bestSpoken} kept everything covered.`,
          `Yikes, ${spoken} forgets about your hanging ${PIECE_WORDS[hung.piece]} on ${sqToSpoken(hung.sq)}! ${bestSpoken} was much safer.`
        ], seed)
        : pick([
          `Whoa, ${spoken} is a massive blunder by ${actor}! They completely forgot about their ${PIECE_WORDS[hung.piece]} on ${sqToSpoken(hung.sq)}!`,
          `Uh oh! ${spoken} leaves ${actor}'s ${PIECE_WORDS[hung.piece]} on ${sqToSpoken(hung.sq)} hanging in mid-air.`
        ], seed)) + endSuffix();
    }
    return (isUser
      ? pick([
        `Yikes, ${spoken} is a rough blunder and gives away a big chunk of the position. ${bestSpoken} was much stronger here.`,
        `Oof, ${spoken} really hurts your position. ${bestSpoken} kept you right in the driver's seat.`
      ], seed)
      : pick([
        `Whoa, ${spoken} is a major blunder by ${actor}! That blows the door wide open. ${bestSpoken} was needed instead.`,
        `Yikes, ${actor} stumbles badly with ${sanToSpoken(m.s)}! ${bestSpoken} was the way to hold it together.`
      ], seed)) + endSuffix();
  }

  if (m.cl === 'miss') {
    if (tags.includes('missed_mate')) {
      return (isUser
        ? `Ooh, so close! ${spoken} lets a forced checkmate slip right away. ${bestSpoken} ended the game on the spot!`
        : `Wait, ${spoken} misses a forced checkmate! ${bestSpoken} would've wrapped it up right away.`) + endSuffix();
    }
    if (tags.includes('missed_capture') && missedTargetWord && PIECE_VALS[missedTargetPc] >= 3) {
      return (isUser
        ? `Ah, painful miss! Look at ${sqToSpoken(bestDestSq)}: ${spoken} leaves a free ${missedTargetWord} sitting right there. ${bestSpoken} scooped it up immediately.`
        : `Ooh, ${actor} plays ${sanToSpoken(m.s)} and misses ${bestSpoken}, which won the ${missedTargetWord} on ${sqToSpoken(bestDestSq)}!`) + endSuffix();
    }
    if (tags.includes('missed_capture')) {
      return (isUser
        ? `Ah, painful miss! ${spoken} lets a big capture slip away. ${bestSpoken} won material right on the spot.`
        : `${actor} plays ${sanToSpoken(m.s)}, letting a strong capture slip. ${bestSpoken} was crushing here.`) + endSuffix();
    }
    return (isUser
      ? pick([
        `Oof, missed chance! ${spoken} lets ${oppWord} off the hook. ${bestSpoken} kept all the pressure cranked up.`,
        `Ah, you had them! ${spoken} lets the advantage slip a bit, while ${bestSpoken} really turned the screws.`
      ], seed)
      : (isOpponent
        ? `Phew, ${actor} lets you off the hook with ${sanToSpoken(m.s)}! ${bestSpoken} would've been way nastier.`
        : `Ooh, ${spoken} misses a golden chance! ${bestSpoken} was way more punishing.`)) + endSuffix();
  }

  if (m.cl === 'mistake') {
    const hung = boardAfter ? findBiggestHangingPiece(boardAfter, m.c) : null;
    if (hung) {
      return (isUser
        ? `Careful! ${spoken} is a mistake, your ${PIECE_WORDS[hung.piece]} on ${sqToSpoken(hung.sq)} is in real trouble now. ${bestSpoken} kept everything protected.`
        : `Hmm, ${spoken} is a mistake by ${actor}, leaving their ${PIECE_WORDS[hung.piece]} on ${sqToSpoken(hung.sq)} vulnerable.`) + endSuffix();
    }
    return (isUser
      ? pick([
        `Hmm, ${spoken} is a bit loose and hands the initiative back. ${bestSpoken} kept your position much tighter.`,
        `Not quite ideal. ${spoken} gives ${oppWord} a way back in, while ${bestSpoken} stayed rock solid.`
      ], seed)
      : (isOpponent
        ? pick([
          `Oh really? ${spoken} is a mistake by ${actor}, opening up a real chance for you! ${bestSpoken} was much safer for them.`,
          `Nice, ${actor} slips with ${sanToSpoken(m.s)}! ${bestSpoken} kept things under much better control.`
        ], seed)
        : pick([
          `Hmm, ${spoken} is a mistake by ${actor}, giving ${oppWord} a real opening. ${bestSpoken} was the sounder play.`,
          `Ooh, ${actor} slips a bit with ${sanToSpoken(m.s)}. ${bestSpoken} kept things under much better control.`
        ], seed))) + endSuffix();
  }

  if (m.cl === 'inaccuracy') {
    return (isUser
      ? pick([
        `Fair enough, ${spoken} is playable, just a touch slow. ${bestSpoken} put more heat on ${oppWord}.`,
        `Hmm, ${spoken} works, though ${bestSpoken} was sharper and kept the initiative rolling.`
      ], seed)
      : pick([
        `Hmm, ${spoken} is a slight inaccuracy by ${actor}. ${bestSpoken} kept a stronger grip.`,
        `${spoken} is a little passive from ${actor}, giving away a bit of edge compared to ${bestSpoken}.`
      ], seed)) + endSuffix();
  }

  if (m.cl === 'best') {
    if (tags.includes('won_piece')) {
      if (isUser) {
        return pick([
          `Nice! ${spoken}, best move! Clean pickup of the ${capWord} on ${sqToSpoken(movedSq)}.`,
          `Boom! ${spoken} snaps off that ${capWord} on ${sqToSpoken(movedSq)} without blinking.`
        ], seed) + endSuffix();
      }
      if (isOpponent) {
        return `Tough break. ${actor} spots ${sanToSpoken(m.s)} and picks up the ${capWord} on ${sqToSpoken(movedSq)}.` + endSuffix();
      }
      return `Clean! ${spoken} is the best move, snapping off the ${capWord} on ${sqToSpoken(movedSq)}.` + endSuffix();
    }
    if (tags.includes('castle')) {
      return (isUser
        ? `Nice, ${spoken}! Best move, tucking your king safely away and connecting the rooks.`
        : `${spoken}, best move. ${actor} tucks the king away and connects the rooks.`) + endSuffix();
    }
    if (m.s.includes('+')) {
      if (isUser) return `Ooh, crisp! ${spoken} is the best move, throwing in a sharp check to keep the king uncomfortable.` + endSuffix();
      if (isOpponent) return `Careful, ${actor} throws in a sharp check with ${sanToSpoken(m.s)}, keeping the pressure on.` + endSuffix();
      return `Sharp! ${spoken} is the top move, keeping the king under immediate fire.` + endSuffix();
    }
    if (isOpponent) {
      return pick([
        `Solid reply from ${actor}. ${spoken} is Stockfish's top move here.`,
        `Accurate play by ${actor} with ${sanToSpoken(m.s)}, keeping things tight.`,
        `${spoken} is a sharp response from ${actor}, right on target.`
      ], seed) + endSuffix();
    }
    return pick([
      `Nice! ${spoken} is Stockfish's top choice, right on target.`,
      `Spot on! ${spoken} keeps maximum energy in the position.`,
      `Love it. ${spoken}, super disciplined and accurate chess.`,
      `Clean! ${spoken} hits the exact best square on the board.`
    ], seed) + endSuffix();
  }

  if (m.cl === 'excellent') {
    if (tags.includes('promotion')) {
      return (isUser
        ? `Let's go! ${spoken}! Huge promotion, adding serious firepower to the board.`
        : `${actor} promotes with ${sanToSpoken(m.s)}, adding serious firepower to the board.`) + endSuffix();
    }
    if (tags.includes('capture') && PIECE_VALS[m.captured] >= 5) {
      return (isUser
        ? `Ha, effortless! ${spoken}. Always take a free ${capWord}!`
        : `${spoken}. Easy, clean pickup of the ${capWord}.`) + endSuffix();
    }
    if (tags.includes('capture')) {
      return (isUser
        ? pick([
          `Clean capture with ${sanToSpoken(m.s)}, keeping everything firmly under control.`,
          `Nice! ${spoken} keeps the balance tilted your way.`
        ], seed)
        : `Clean capture by ${actor} with ${sanToSpoken(m.s)}, keeping the balance steady.`) + endSuffix();
    }
    if (isUser) {
      return pick([
        `Smooth! ${spoken} improves your piece coordination nicely.`,
        `Solid stuff. ${spoken}, zero wasted motion there.`,
        `Good eye! ${spoken} keeps everything well defended and active.`,
        `Very clean. ${spoken} keeps the position flowing nicely.`
      ], seed) + endSuffix();
    }
    return pick([
      `Smooth move by ${actor}. ${spoken} improves piece coordination nicely.`,
      `Solid stuff from ${actor} with ${sanToSpoken(m.s)}, zero wasted motion.`,
      `Clean play. ${spoken} keeps everything well defended and active.`
    ], seed) + endSuffix();
  }

  const goodLines = isUser
    ? [
        `Not bad at all. ${spoken} is totally fine, though ${bestSpoken} had a bit more punch.`,
        `${spoken} is reasonable, while ${bestSpoken} offered slightly more activity.`,
        `Solid enough with ${sanToSpoken(m.s)}, though ${bestSpoken} kept a little more pressure.`
      ]
    : [
        `Not bad from ${actor}. ${spoken} is totally fine, though ${bestSpoken} had a bit more punch.`,
        `${actor} plays ${sanToSpoken(m.s)}, reasonable enough, while ${bestSpoken} offered slightly more activity.`,
        `Solid enough by ${actor} with ${sanToSpoken(m.s)}, though ${bestSpoken} kept a little more pressure.`
      ];
  return pick(goodLines, seed) + endSuffix();
}

export function buildPvStepText(move, stepIdx, userColor) {
  if (!move || !move.pv || !move.pv[stepIdx]) return '';
  const san = move.pv[stepIdx];
  const spoken = sanToSpoken(san);
  const startIsWhite = move.c === 'w';
  const stepIsWhite = startIsWhite ? (stepIdx % 2 === 0) : (stepIdx % 2 === 1);
  const isUserStep = (stepIsWhite && userColor === 'w') || (!stepIsWhite && userColor === 'b');
  const oppLabel = stepIsWhite ? 'White' : 'Black';

  if (san.endsWith('#')) {
    return isUserStep
      ? `Boom! Finish it with ${spoken}. Game over!`
      : `${oppLabel} wraps it up with ${spoken}.`;
  }
  const cleanCastle = san.replace(/[+#!?]+$/g, '').replace(/0-0-0/g, 'O-O-O').replace(/0-0/g, 'O-O');
  if (cleanCastle === 'O-O' || cleanCastle === 'O-O-O') {
    const side = cleanCastle === 'O-O' ? 'kingside' : 'queenside';
    const checkSuffix = san.includes('+') ? ' with check' : '';
    return isUserStep
      ? `${stepIdx === 0 ? 'Start by castling' : 'Now castle'} ${side}${checkSuffix} to tuck your king safely away.`
      : `${oppLabel} castles ${side}${checkSuffix} to get the king to safety.`;
  }
  if (san.includes('+')) {
    return isUserStep
      ? `${stepIdx === 0 ? 'Start with' : 'Throw in'} ${spoken}, forcing the king to move.`
      : `${oppLabel} throws in ${spoken}.`;
  }
  if (san.includes('x')) {
    return isUserStep
      ? `${stepIdx === 0 ? 'Strike right away with' : 'Follow up with'} ${spoken}!`
      : `${oppLabel} captures back with ${spoken}.`;
  }
  return isUserStep
    ? `${stepIdx === 0 ? 'Play' : 'Follow up with'} ${spoken}, keeping full control.`
    : `${oppLabel} responds with ${spoken}.`;
}

export function generateBuiltInCoachBundle(review, userColor) {
  const scripts = { '0': buildOverviewScript(review, userColor) };
  const totalPlies = review.moves.length;
  const result = review.headers?.Result || '*';
  const termination = review.headers?.Termination || '';
  for (let i = 0; i < totalPlies; i++) {
    const m = review.moves[i];
    const line = buildMoveScript(m, userColor, {
      isEndOfGame: i === totalPlies - 1,
      result,
      termination
    });
    m.note = line;
    scripts[String(m.p)] = line;
  }
  return {
    source: 'built-in',
    scripts
  };
}
