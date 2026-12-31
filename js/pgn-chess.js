// Self-contained, zero-dependency Chess Rules, FEN, Legal Move Generator, SAN/UCI & PGN Parser.
// Supports Chess.com PGNs ([%clk], [%timestamp]), disambiguation, castling, en passant, promotions.

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const PIECE_VALS = { Q: 9, R: 5, B: 3, N: 3, P: 1, K: 0 };
export const START_COUNTS = { Q: 1, R: 2, B: 2, N: 2, P: 8 };

const FILES = 'abcdefgh';
const sqName = (f, r) => FILES[f] + (r + 1);
const parseSq = (sq) => [sq.charCodeAt(0) - 97, parseInt(sq[1], 10) - 1];
const inBounds = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;

export class ChessPos {
  constructor(fen = START_FEN) {
    this.board = Array.from({ length: 8 }, () => Array(8).fill(null)); // [r][f], r=0 is rank 1
    this.turn = 'w';
    this.castling = { K: false, Q: false, k: false, q: false };
    this.ep = null; // [f, r] or null
    this.halfmove = 0;
    this.fullmove = 1;
    this.loadFen(fen);
  }

  clone() {
    const p = Object.create(ChessPos.prototype);
    p.board = this.board.map(row => row.slice());
    p.turn = this.turn;
    p.castling = { ...this.castling };
    p.ep = this.ep ? [this.ep[0], this.ep[1]] : null;
    p.halfmove = this.halfmove;
    p.fullmove = this.fullmove;
    return p;
  }

  loadFen(fen) {
    const parts = fen.trim().split(/\s+/);
    const rows = parts[0].split('/');
    for (let r = 0; r < 8; r++) this.board[r].fill(null);
    for (let idx = 0; idx < 8; idx++) {
      const r = 7 - idx;
      let f = 0;
      for (const ch of rows[idx]) {
        if (ch >= '1' && ch <= '8') {
          f += parseInt(ch, 10);
        } else {
          const color = ch === ch.toUpperCase() ? 'w' : 'b';
          this.board[r][f] = color + ch.toUpperCase();
          f++;
        }
      }
    }
    this.turn = parts[1] === 'b' ? 'b' : 'w';
    const cStr = parts[2] || '-';
    this.castling = {
      K: cStr.includes('K'),
      Q: cStr.includes('Q'),
      k: cStr.includes('k'),
      q: cStr.includes('q')
    };
    this.ep = (parts[3] && parts[3] !== '-') ? parseSq(parts[3]) : null;
    this.halfmove = parseInt(parts[4] || '0', 10) || 0;
    this.fullmove = parseInt(parts[5] || '1', 10) || 1;
  }

  toFen() {
    const rows = [];
    for (let r = 7; r >= 0; r--) {
      let s = '', empty = 0;
      for (let f = 0; f < 8; f++) {
        const pc = this.board[r][f];
        if (!pc) empty++;
        else {
          if (empty) { s += empty; empty = 0; }
          s += pc[0] === 'w' ? pc[1] : pc[1].toLowerCase();
        }
      }
      if (empty) s += empty;
      rows.push(s);
    }
    const c = (this.castling.K ? 'K' : '') + (this.castling.Q ? 'Q' : '') +
              (this.castling.k ? 'k' : '') + (this.castling.q ? 'q' : '');
    const epStr = this.ep ? sqName(this.ep[0], this.ep[1]) : '-';
    return `${rows.join('/')} ${this.turn} ${c || '-'} ${epStr} ${this.halfmove} ${this.fullmove}`;
  }

  boardMap() {
    const map = {};
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        if (this.board[r][f]) map[sqName(f, r)] = this.board[r][f];
      }
    }
    return map;
  }

  findKing(color) {
    const target = color + 'K';
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        if (this.board[r][f] === target) return [f, r];
      }
    }
    return null;
  }

  isSquareAttacked(f, r, byColor) {
    // Pawns
    const pRow = byColor === 'w' ? r - 1 : r + 1;
    if (inBounds(f - 1, pRow) && this.board[pRow][f - 1] === byColor + 'P') return true;
    if (inBounds(f + 1, pRow) && this.board[pRow][f + 1] === byColor + 'P') return true;

    // Knights
    const nOff = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
    for (const [df, dr] of nOff) {
      if (inBounds(f + df, r + dr) && this.board[r + dr][f + df] === byColor + 'N') return true;
    }

    // King
    for (let df = -1; df <= 1; df++) {
      for (let dr = -1; dr <= 1; dr++) {
        if ((df || dr) && inBounds(f + df, r + dr) && this.board[r + dr][f + df] === byColor + 'K') return true;
      }
    }

    // Rook / Queen lines
    for (const [df, dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      let nf = f + df, nr = r + dr;
      while (inBounds(nf, nr)) {
        const pc = this.board[nr][nf];
        if (pc) {
          if (pc === byColor + 'R' || pc === byColor + 'Q') return true;
          break;
        }
        nf += df; nr += dr;
      }
    }

    // Bishop / Queen diagonals
    for (const [df, dr] of [[1,1],[1,-1],[-1,1],[-1,-1]]) {
      let nf = f + df, nr = r + dr;
      while (inBounds(nf, nr)) {
        const pc = this.board[nr][nf];
        if (pc) {
          if (pc === byColor + 'B' || pc === byColor + 'Q') return true;
          break;
        }
        nf += df; nr += dr;
      }
    }
    return false;
  }

  inCheck(color = this.turn) {
    const k = this.findKing(color);
    if (!k) return false;
    return this.isSquareAttacked(k[0], k[1], color === 'w' ? 'b' : 'w');
  }

  generatePseudoMoves() {
    const moves = [];
    const us = this.turn;
    const them = us === 'w' ? 'b' : 'w';
    const dir = us === 'w' ? 1 : -1;
    const startRank = us === 'w' ? 1 : 6;
    const promoRank = us === 'w' ? 7 : 0;

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const pc = this.board[r][f];
        if (!pc || pc[0] !== us) continue;
        const type = pc[1];

        if (type === 'P') {
          const nr = r + dir;
          if (inBounds(f, nr) && !this.board[nr][f]) {
            if (nr === promoRank) {
              for (const pr of ['Q', 'R', 'B', 'N']) moves.push({ from: [f, r], to: [f, nr], piece: 'P', promo: pr });
            } else {
              moves.push({ from: [f, r], to: [f, nr], piece: 'P' });
              if (r === startRank && !this.board[r + 2 * dir][f]) {
                moves.push({ from: [f, r], to: [f, r + 2 * dir], piece: 'P', dbl: true });
              }
            }
          }
          for (const df of [-1, 1]) {
            const nf = f + df;
            if (!inBounds(nf, nr)) continue;
            const target = this.board[nr][nf];
            if (target && target[0] === them) {
              if (nr === promoRank) {
                for (const pr of ['Q', 'R', 'B', 'N']) moves.push({ from: [f, r], to: [nf, nr], piece: 'P', captured: target[1], promo: pr });
              } else {
                moves.push({ from: [f, r], to: [nf, nr], piece: 'P', captured: target[1] });
              }
            } else if (this.ep && this.ep[0] === nf && this.ep[1] === nr) {
              moves.push({ from: [f, r], to: [nf, nr], piece: 'P', captured: 'P', ep: true });
            }
          }
        } else if (type === 'N') {
          for (const [df, dr] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
            const nf = f + df, nr = r + dr;
            if (!inBounds(nf, nr)) continue;
            const target = this.board[nr][nf];
            if (!target || target[0] === them) {
              moves.push({ from: [f, r], to: [nf, nr], piece: 'N', captured: target ? target[1] : null });
            }
          }
        } else if (type === 'K') {
          for (let df = -1; df <= 1; df++) {
            for (let dr = -1; dr <= 1; dr++) {
              if (!df && !dr) continue;
              const nf = f + df, nr = r + dr;
              if (!inBounds(nf, nr)) continue;
              const target = this.board[nr][nf];
              if (!target || target[0] === them) {
                moves.push({ from: [f, r], to: [nf, nr], piece: 'K', captured: target ? target[1] : null });
              }
            }
          }
          // Castling
          const homeR = us === 'w' ? 0 : 7;
          if (r === homeR && f === 4 && !this.isSquareAttacked(4, homeR, them)) {
            if ((us === 'w' ? this.castling.K : this.castling.k) &&
                !this.board[homeR][5] && !this.board[homeR][6] &&
                this.board[homeR][7] === us + 'R' &&
                !this.isSquareAttacked(5, homeR, them) &&
                !this.isSquareAttacked(6, homeR, them)) {
              moves.push({ from: [4, homeR], to: [6, homeR], piece: 'K', castle: 'K' });
            }
            if ((us === 'w' ? this.castling.Q : this.castling.q) &&
                !this.board[homeR][3] && !this.board[homeR][2] && !this.board[homeR][1] &&
                this.board[homeR][0] === us + 'R' &&
                !this.isSquareAttacked(3, homeR, them) &&
                !this.isSquareAttacked(2, homeR, them)) {
              moves.push({ from: [4, homeR], to: [2, homeR], piece: 'K', castle: 'Q' });
            }
          }
        } else {
          const dirs = [];
          if (type === 'B' || type === 'Q') dirs.push([1,1],[1,-1],[-1,1],[-1,-1]);
          if (type === 'R' || type === 'Q') dirs.push([1,0],[-1,0],[0,1],[0,-1]);
          for (const [df, dr] of dirs) {
            let nf = f + df, nr = r + dr;
            while (inBounds(nf, nr)) {
              const target = this.board[nr][nf];
              if (!target) {
                moves.push({ from: [f, r], to: [nf, nr], piece: type });
              } else {
                if (target[0] === them) moves.push({ from: [f, r], to: [nf, nr], piece: type, captured: target[1] });
                break;
              }
              nf += df; nr += dr;
            }
          }
        }
      }
    }
    return moves;
  }

  applyMoveObj(m) {
    const next = this.clone();
    const us = this.turn;
    const [ff, fr] = m.from;
    const [tf, tr] = m.to;
    const pc = next.board[fr][ff];

    next.board[fr][ff] = null;
    if (m.ep) next.board[fr][tf] = null;
    next.board[tr][tf] = m.promo ? (us + m.promo) : pc;

    if (m.castle === 'K') {
      next.board[fr][5] = us + 'R';
      next.board[fr][7] = null;
    } else if (m.castle === 'Q') {
      next.board[fr][3] = us + 'R';
      next.board[fr][0] = null;
    }

    // Update castling rights
    if (pc === 'wK') { next.castling.K = false; next.castling.Q = false; }
    if (pc === 'bK') { next.castling.k = false; next.castling.q = false; }
    if ((ff === 0 && fr === 0) || (tf === 0 && tr === 0)) next.castling.Q = false;
    if ((ff === 7 && fr === 0) || (tf === 7 && tr === 0)) next.castling.K = false;
    if ((ff === 0 && fr === 7) || (tf === 0 && tr === 7)) next.castling.q = false;
    if ((ff === 7 && fr === 7) || (tf === 7 && tr === 7)) next.castling.k = false;

    next.ep = m.dbl ? [ff, (fr + tr) >> 1] : null;
    next.halfmove = (m.piece === 'P' || m.captured) ? 0 : (this.halfmove + 1);
    if (us === 'b') next.fullmove = this.fullmove + 1;
    next.turn = us === 'w' ? 'b' : 'w';
    return next;
  }

  legalMoves() {
    const us = this.turn;
    const out = [];
    for (const m of this.generatePseudoMoves()) {
      const next = this.applyMoveObj(m);
      if (!next.inCheck(us)) {
        m.uci = sqName(m.from[0], m.from[1]) + sqName(m.to[0], m.to[1]) + (m.promo ? m.promo.toLowerCase() : '');
        out.push(m);
      }
    }
    return out;
  }

  moveToSan(m, allLegal = null) {
    const legals = allLegal || this.legalMoves();
    let san = '';
    if (m.castle === 'K') {
      san = 'O-O';
    } else if (m.castle === 'Q') {
      san = 'O-O-O';
    } else {
      if (m.piece !== 'P') {
        san += m.piece;
        const ambig = legals.filter(o =>
          o !== m && o.piece === m.piece &&
          o.to[0] === m.to[0] && o.to[1] === m.to[1] &&
          (o.from[0] !== m.from[0] || o.from[1] !== m.from[1])
        );
        if (ambig.length > 0) {
          const sameFile = ambig.some(o => o.from[0] === m.from[0]);
          const sameRank = ambig.some(o => o.from[1] === m.from[1]);
          if (!sameFile) san += FILES[m.from[0]];
          else if (!sameRank) san += (m.from[1] + 1);
          else san += sqName(m.from[0], m.from[1]);
        }
      } else if (m.captured) {
        san += FILES[m.from[0]];
      }
      if (m.captured) san += 'x';
      san += sqName(m.to[0], m.to[1]);
      if (m.promo) san += '=' + m.promo;
    }

    const next = this.applyMoveObj(m);
    if (next.inCheck(next.turn)) {
      const oppLegals = next.legalMoves();
      san += oppLegals.length === 0 ? '#' : '+';
    }
    return san;
  }

  findLegalByUci(uci) {
    const norm = (uci || '').trim().toLowerCase();
    return this.legalMoves().find(m => m.uci === norm) || null;
  }

  isInsufficientMaterial() {
    const pieces = [];
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const pc = this.board[r][f];
        if (!pc || pc[1] === 'K') continue;
        pieces.push({ color: pc[0], type: pc[1], sqColor: (r + f) & 1 });
      }
    }
    if (pieces.length === 0) return true;
    if (pieces.length === 1 && (pieces[0].type === 'B' || pieces[0].type === 'N')) return true;
    if (pieces.length === 2 && pieces[0].type === 'B' && pieces[1].type === 'B' &&
        pieces[0].color !== pieces[1].color && pieces[0].sqColor === pieces[1].sqColor) {
      return true;
    }
    return false;
  }

  findLegalBySan(sanRaw) {
    const clean = sanRaw
      .trim()
      .replace(/[+#!?]+$/g, '')
      .replace(/e\.p\.$/i, '')
      .replace(/0-0-0/g, 'O-O-O')
      .replace(/0-0/g, 'O-O');
    const legals = this.legalMoves();
    if (clean === 'O-O') return legals.find(m => m.castle === 'K') || null;
    if (clean === 'O-O-O') return legals.find(m => m.castle === 'Q') || null;

    // Regex: optional piece (NBRQK), optional disambig (file/rank/both), optional x, target sq, optional =promo
    const re = /^([NBRQK])?([a-h])?([1-8])?x?([a-h][1-8])(?:=?([NBRQ]))?$/;
    const match = clean.match(re);
    if (!match) {
      // Fallback exact SAN comparison
      for (const m of legals) {
        const s = this.moveToSan(m, legals).replace(/[+#]+$/g, '');
        if (s === clean) return m;
      }
      return null;
    }
    const piece = match[1] || 'P';
    const fromFile = match[2] ? (match[2].charCodeAt(0) - 97) : null;
    const fromRank = match[3] ? (parseInt(match[3], 10) - 1) : null;
    const [tf, tr] = parseSq(match[4]);
    const promo = match[5] || null;

    const candidates = legals.filter(m =>
      m.piece === piece &&
      m.to[0] === tf && m.to[1] === tr &&
      (fromFile === null || m.from[0] === fromFile) &&
      (fromRank === null || m.from[1] === fromRank) &&
      (promo ? m.promo === promo : !m.promo)
    );
    return candidates[0] || null;
  }
}

export function uciLineToSan(fen, uciMoves) {
  let pos = new ChessPos(fen);
  const sans = [];
  const ucis = [];
  for (const u of uciMoves) {
    const legals = pos.legalMoves();
    const m = legals.find(x => x.uci === u);
    if (!m) break;
    sans.push(pos.moveToSan(m, legals));
    ucis.push(m.uci);
    pos = pos.applyMoveObj(m);
  }
  return { sans, ucis };
}

function parseClockToSeconds(clk) {
  if (!clk) return null;
  const parts = clk.split(':').map(Number);
  if (parts.some(Number.isNaN)) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0];
}

function parseInitialTimeControl(tc) {
  if (!tc || tc === '-') return { base: null, inc: 0 };
  const main = tc.split(',')[0].trim();
  const [b, i] = main.split('+');
  const base = parseFloat(b);
  const inc = parseFloat(i || '0') || 0;
  return { base: Number.isFinite(base) ? base : null, inc };
}

function unescapePgnTagVal(raw) {
  return String(raw || '').replace(/\\(["\\])/g, '$1');
}

function extractHeadersFromText(pgnText) {
  const headers = {};
  const headerRe = /^\s*\[([A-Za-z0-9_]+)\s+"((?:\\.|[^"\\])*)"\]\s*$/gm;
  let match;
  let bodyStart = 0;
  while ((match = headerRe.exec(pgnText)) !== null) {
    headers[match[1]] = unescapePgnTagVal(match[2]);
    bodyStart = Math.max(bodyStart, match.index + match[0].length);
  }
  return { headers, bodyStart };
}

function stripSemicolonComments(movetext) {
  let out = '';
  let inBrace = false;
  let inLineComment = false;
  for (let i = 0; i < movetext.length; i++) {
    const ch = movetext[i];
    if (inLineComment) {
      if (ch === '\n') { inLineComment = false; out += '\n'; }
      continue;
    }
    if (ch === '{' && !inBrace) { inBrace = true; out += ch; continue; }
    if (ch === '}' && inBrace) { inBrace = false; out += ch; continue; }
    if (!inBrace && ch === ';') { inLineComment = true; continue; }
    out += ch;
  }
  return out;
}

export function splitPgnGames(rawPgn) {
  const text = String(rawPgn || '').replace(/\r\n/g, '\n').trim();
  if (!text) return [];

  const lines = text.split('\n');
  const chunks = [];
  let cur = [];
  let seenMovetext = false;
  let inBrace = false;

  for (const line of lines) {
    const trimmed = line.trim();
    const isHeaderLine = !inBrace && /^\[[A-Za-z0-9_]+\s+"(?:\\.|[^"\\])*"\]$/.test(trimmed);

    if (isHeaderLine && seenMovetext && cur.length > 0) {
      const joined = cur.join('\n').trim();
      if (joined) chunks.push(joined);
      cur = [line];
      seenMovetext = false;
    } else {
      cur.push(line);
      if (trimmed && !isHeaderLine && !trimmed.startsWith(';')) {
        seenMovetext = true;
      }
    }

    // Track brace comments across lines so a bracketed comment inside {...} never splits a game
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '{') inBrace = true;
      else if (line[i] === '}') inBrace = false;
    }
  }
  if (cur.length > 0) {
    const joined = cur.join('\n').trim();
    if (joined) chunks.push(joined);
  }

  return chunks.map((pgn, index) => {
    const { headers } = extractHeadersFromText(pgn);
    return {
      index,
      white: headers.White || 'White',
      black: headers.Black || 'Black',
      result: headers.Result || '*',
      date: headers.Date || '',
      event: headers.Event || 'Chess Game',
      pgn
    };
  });
}

function validateFenString(fen) {
  const parts = String(fen || '').trim().split(/\s+/);
  if (parts.length < 2) throw new Error('Invalid FEN in PGN header.');
  const rows = parts[0].split('/');
  if (rows.length !== 8) throw new Error('Invalid FEN board layout in PGN header.');
  for (const row of rows) {
    let count = 0;
    for (const ch of row) {
      if (ch >= '1' && ch <= '8') count += parseInt(ch, 10);
      else if ('pnbrqkPNBRQK'.includes(ch)) count += 1;
      else throw new Error(`Invalid FEN character "${ch}" in PGN header.`);
    }
    if (count !== 8) throw new Error('Invalid FEN rank length in PGN header.');
  }
}

export function parsePgn(rawPgn) {
  if (!rawPgn || !rawPgn.trim()) throw new Error('Please paste a valid PGN.');
  const text = rawPgn.replace(/\r\n/g, '\n').trim();

  // Extract headers (supporting escaped quotes like \")
  const { headers, bodyStart } = extractHeadersFromText(text);
  let body = text.slice(bodyStart).trim();
  if (!body && Object.keys(headers).length === 0) body = text;

  // Strip standard PGN semicolon end-of-line comments outside {...}
  body = stripSemicolonComments(body);

  // Strip nested RAV variations (...) carefully while preserving {...} comments
  let stripped = '';
  let depth = 0;
  let inBrace = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === '{' && depth === 0) { inBrace = true; stripped += ch; continue; }
    if (ch === '}' && inBrace) { inBrace = false; stripped += ch; continue; }
    if (inBrace) { stripped += ch; continue; }
    if (ch === '(') { depth++; continue; }
    if (ch === ')') { if (depth > 0) depth--; continue; }
    if (depth === 0) stripped += ch;
  }

  // Tokenize comments {...} vs move tokens
  const tokens = [];
  const tokRe = /\{([^}]*)\}|([^\s{}]+)/g;
  let match;
  while ((match = tokRe.exec(stripped)) !== null) {
    if (match[1] !== undefined) tokens.push({ type: 'comment', val: match[1] });
    else tokens.push({ type: 'word', val: match[2] });
  }

  const startFen = headers.FEN ? headers.FEN.trim() : START_FEN;
  if (headers.FEN) validateFenString(startFen);

  let pos = new ChessPos(startFen);
  const moves = [];
  const { base: tcBase, inc: tcInc } = parseInitialTimeControl(headers.TimeControl);
  const prevClkSec = { w: tcBase, b: tcBase };
  let trailingResult = '';

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'comment') continue;
    let w = t.val.trim();
    if (!w) continue;

    // Capture trailing result marker (1-0, 0-1, 1/2-1/2, *) before ending movetext
    if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(w)) {
      trailingResult = w;
      break;
    }
    // Skip NAGs ($1), standalone annotations (!, ??, !?), and en passant markers (e.p.)
    if (/^\$\d+$/.test(w) || /^[!?]+$/.test(w) || /^e\.p\.?$/i.test(w)) continue;
    // Strip leading move number glued to move e.g. "1.e4" or "1...d5"
    w = w.replace(/^\d+\.+/, '');
    if (!w) continue;

    const fenBefore = pos.toFen();
    const legals = pos.legalMoves();
    const m = pos.findLegalBySan(w);
    if (!m) {
      throw new Error(`Could not parse move "${w}" at ply ${moves.length + 1}. Please check your PGN format.`);
    }

    const san = pos.moveToSan(m, legals);
    const mover = pos.turn;
    const moveNum = pos.fullmove;
    const nextPos = pos.applyMoveObj(m);

    // Peek next token(s) for clock / timestamp comments
    let clk = '';
    let ts = null;
    while (i + 1 < tokens.length && tokens[i + 1].type === 'comment') {
      const cText = tokens[++i].val;
      const clkM = cText.match(/\[%clk\s+([0-9:.]+)\]/);
      if (clkM) clk = clkM[1];
      const tsM = cText.match(/\[%timestamp\s+(\d+)\]/);
      if (tsM) ts = +(parseInt(tsM[1], 10) / 10).toFixed(1);
    }

    if (ts === null && clk) {
      const curSec = parseClockToSeconds(clk);
      if (curSec !== null && prevClkSec[mover] !== null) {
        ts = +Math.max(0.1, (prevClkSec[mover] - curSec + tcInc)).toFixed(1);
      }
      if (curSec !== null) prevClkSec[mover] = curSec;
    } else if (clk) {
      const curSec = parseClockToSeconds(clk);
      if (curSec !== null) prevClkSec[mover] = curSec;
    }

    moves.push({
      p: moves.length + 1,
      n: moveNum,
      c: mover,
      s: san,
      u: m.uci,
      from: sqName(m.from[0], m.from[1]),
      to: sqName(m.to[0], m.to[1]),
      piece: m.piece,
      captured: m.captured || null,
      promo: m.promo || null,
      castle: m.castle || null,
      clk: clk || '',
      ts: ts !== null ? ts : 0,
      fenBefore,
      fen: nextPos.toFen()
    });
    pos = nextPos;
  }

  if (moves.length === 0) throw new Error('No chess moves were found in that PGN.');

  // Resolve final Result & Termination gracefully even when [Result] header was omitted
  let resolvedResult = (headers.Result && headers.Result !== '*') ? headers.Result : (trailingResult || '*');
  let resolvedTermination = headers.Termination || '';
  const lastMove = moves[moves.length - 1];
  const endLegals = pos.legalMoves();
  if (lastMove.s.endsWith('#')) {
    if (resolvedResult === '*') resolvedResult = lastMove.c === 'w' ? '1-0' : '0-1';
    if (!resolvedTermination) resolvedTermination = `${lastMove.c === 'w' ? (headers.White || 'White') : (headers.Black || 'Black')} won by checkmate`;
  } else if (endLegals.length === 0 && !pos.inCheck(pos.turn)) {
    if (resolvedResult === '*') resolvedResult = '1/2-1/2';
    if (!resolvedTermination) resolvedTermination = 'Game drawn by stalemate';
  } else if (pos.isInsufficientMaterial() && resolvedResult === '1/2-1/2' && !resolvedTermination) {
    resolvedTermination = 'Game drawn by insufficient material';
  }

  return {
    headers: {
      Event: headers.Event || 'Chess Game',
      Site: headers.Site || 'Local',
      Date: headers.Date || new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
      White: headers.White || 'White',
      Black: headers.Black || 'Black',
      Result: resolvedResult,
      TimeControl: headers.TimeControl || '',
      WhiteElo: headers.WhiteElo || '',
      BlackElo: headers.BlackElo || '',
      Termination: resolvedTermination,
      Link: headers.Link || '',
      FEN: headers.FEN ? startFen : ''
    },
    start_fen: startFen,
    moves,
    rawPgn: text
  };
}

export function parseFenBoard(fen) {
  const board = {};
  const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, rIdx) => {
    const rank = 8 - rIdx;
    let file = 0;
    for (const ch of row) {
      if (ch >= '1' && ch <= '8') file += parseInt(ch, 10);
      else {
        const sq = String.fromCharCode(97 + file) + rank;
        board[sq] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase();
        file += 1;
      }
    }
  });
  return board;
}

export function applyUciToBoardMap(boardObj, uci) {
  const next = { ...boardObj };
  const from = uci.slice(0, 2), to = uci.slice(2, 4), promo = uci[4];
  const piece = next[from];
  if (!piece) return next;
  if (piece[1] === 'P' && from[0] !== to[0] && !next[to]) delete next[to[0] + from[1]];
  if (piece[1] === 'K') {
    if (from === 'e1' && to === 'g1') { next.f1 = next.h1; delete next.h1; }
    else if (from === 'e1' && to === 'c1') { next.d1 = next.a1; delete next.a1; }
    else if (from === 'e8' && to === 'g8') { next.f8 = next.h8; delete next.h8; }
    else if (from === 'e8' && to === 'c8') { next.d8 = next.a8; delete next.a8; }
  }
  delete next[from];
  next[to] = promo ? (piece[0] + promo.toUpperCase()) : piece;
  return next;
}

// ---------- Pin-Aware Static Exchange Evaluation (SEE) Threat & Hanging Detector ----------
const SEE_VALS = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100 };

function findKingInMap(board, color) {
  const target = color + 'K';
  for (const [sq, pc] of Object.entries(board)) {
    if (pc === target) return [sq.charCodeAt(0) - 97, parseInt(sq[1], 10) - 1];
  }
  return null;
}

function isPinnedOffLine(board, fromF, fromR, toF, toR, color) {
  const king = findKingInMap(board, color);
  if (!king) return false;
  const [kf, kr] = king;
  const dfK = fromF - kf;
  const drK = fromR - kr;
  const isOrtho = (dfK === 0 || drK === 0);
  const isDiag = (Math.abs(dfK) === Math.abs(drK));
  if (!isOrtho && !isDiag) return false;

  const stepF = Math.sign(dfK);
  const stepR = Math.sign(drK);

  // Moving along the pin ray stays legal
  const dfM = toF - kf;
  const drM = toR - kr;
  if (dfM * stepR === drM * stepF) return false;

  // Check nothing sits between King and piece
  let f = kf + stepF, r = kr + stepR;
  while (f !== fromF || r !== fromR) {
    if (board[sqName(f, r)]) return false;
    f += stepF; r += stepR;
  }

  // Scan past piece for enemy sliding pinner
  const opp = color === 'w' ? 'b' : 'w';
  f = fromF + stepF; r = fromR + stepR;
  while (f >= 0 && f < 8 && r >= 0 && r < 8) {
    const pc = board[sqName(f, r)];
    if (pc) {
      if (pc[0] !== opp) return false;
      const t = pc[1];
      return isOrtho ? (t === 'R' || t === 'Q') : (t === 'B' || t === 'Q');
    }
    f += stepF; r += stepR;
  }
  return false;
}

function findLegalAttackersOfSquare(board, targetSq, atkColor) {
  const [tf, tr] = parseSq(targetSq);
  const out = [];
  const pushIfLegal = (f, r, pc) => {
    if (pc[1] !== 'K' && isPinnedOffLine(board, f, r, tf, tr, atkColor)) return;
    out.push({ from: sqName(f, r), piece: pc, val: SEE_VALS[pc[1]] || 1 });
  };

  // Pawns attacking targetSq
  const pRank = atkColor === 'w' ? tr - 1 : tr + 1;
  if (pRank >= 0 && pRank < 8) {
    for (const df of [-1, 1]) {
      const pf = tf + df;
      if (pf >= 0 && pf < 8) {
        const pc = board[sqName(pf, pRank)];
        if (pc === atkColor + 'P') pushIfLegal(pf, pRank, pc);
      }
    }
  }

  // Knights
  for (const [df, dr] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
    const nf = tf + df, nr = tr + dr;
    if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
      const pc = board[sqName(nf, nr)];
      if (pc === atkColor + 'N') pushIfLegal(nf, nr, pc);
    }
  }

  // Bishops / Queens (diagonals)
  for (const [df, dr] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
    let nf = tf + df, nr = tr + dr;
    while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
      const pc = board[sqName(nf, nr)];
      if (pc) {
        if (pc === atkColor + 'B' || pc === atkColor + 'Q') pushIfLegal(nf, nr, pc);
        break;
      }
      nf += df; nr += dr;
    }
  }

  // Rooks / Queens (orthogonals)
  for (const [df, dr] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    let nf = tf + df, nr = tr + dr;
    while (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
      const pc = board[sqName(nf, nr)];
      if (pc) {
        if (pc === atkColor + 'R' || pc === atkColor + 'Q') pushIfLegal(nf, nr, pc);
        break;
      }
      nf += df; nr += dr;
    }
  }

  // King
  for (let df = -1; df <= 1; df++) {
    for (let dr = -1; dr <= 1; dr++) {
      if (!df && !dr) continue;
      const nf = tf + df, nr = tr + dr;
      if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) {
        const pc = board[sqName(nf, nr)];
        if (pc === atkColor + 'K') pushIfLegal(nf, nr, pc);
      }
    }
  }

  out.sort((a, b) => a.val - b.val);
  return out;
}

function staticExchangeEval(board, targetSq, atkColor) {
  const victim = board[targetSq];
  if (!victim || victim[1] === 'K') return { gain: 0, firstAttacker: null };

  const sim = { ...board };
  const initialAttackers = findLegalAttackersOfSquare(sim, targetSq, atkColor);
  if (!initialAttackers.length) return { gain: 0, firstAttacker: null };

  const firstAttacker = initialAttackers[0];
  const gains = [];
  let side = atkColor;
  let curTargetVal = SEE_VALS[victim[1]] || 1;
  let depth = 0;

  while (depth < 16) {
    const attackers = depth === 0 ? initialAttackers : findLegalAttackersOfSquare(sim, targetSq, side);
    if (!attackers.length) break;
    const chosen = attackers[0];
    gains.push(depth === 0 ? curTargetVal : (curTargetVal - gains[depth - 1]));

    // Stop immediately if a King was just captured (illegal move for the previous side)
    if (curTargetVal >= 100) break;

    // Simulate capture on targetSq (automatically exposes X-ray battery pieces behind chosen.from!)
    delete sim[chosen.from];
    sim[targetSq] = chosen.piece;
    curTargetVal = chosen.val;
    depth++;
    side = side === 'w' ? 'b' : 'w';
  }

  for (let k = gains.length - 1; k >= 1; k--) {
    gains[k - 1] = -Math.max(-gains[k - 1], gains[k]);
  }
  return { gain: gains[0] || 0, firstAttacker };
}

export function computeHangingAndThreats(board, stmColor) {
  const hangingSquares = new Set();
  const threatArrows = [];

  for (const [sq, piece] of Object.entries(board)) {
    const color = piece[0];
    const type = piece[1];
    if (type === 'K') continue;
    const opp = color === 'w' ? 'b' : 'w';
    const { gain, firstAttacker } = staticExchangeEval(board, sq, opp);
    if (gain > 0 && firstAttacker) {
      hangingSquares.add(sq);
      if (color !== stmColor) {
        threatArrows.push(firstAttacker.from + sq);
      }
    }
  }

  // Sort threat arrows so the highest-value hanging target appears first
  threatArrows.sort((a, b) => {
    const va = PIECE_VALS[board[a.slice(2, 4)]?.[1]] || 0;
    const vb = PIECE_VALS[board[b.slice(2, 4)]?.[1]] || 0;
    return vb - va;
  });
  return { hangingSquares, threatArrows };
}
