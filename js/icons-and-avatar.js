// Custom SVG icon library, chess pieces, move classifications,
// and 17-expression lively chess coach portrait avatar controller.

export const UI_ICONS = {
  micOn:   '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="1.8" width="5" height="7.6" rx="2.5"/><path d="M3.2 7.5a4.8 4.8 0 0 0 9.6 0M8 12.3v2.1M5.6 14.4h4.8"/></svg>',
  micOff:  '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="1.8" width="5" height="7.6" rx="2.5" opacity="0.45"/><path d="M3.2 7.5a4.8 4.8 0 0 0 9.6 0" opacity="0.45"/><path d="M2.2 2.2l11.6 11.6"/></svg>',
  sfxOn:   '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6h2.6L8.5 3.2v9.6L5.1 10H2.5a.8.8 0 0 1-.8-.8V6.8a.8.8 0 0 1 .8-.8z"/><path d="M11 5.6a3.4 3.4 0 0 1 0 4.8M13 3.8a5.9 5.9 0 0 1 0 8.4"/></svg>',
  sfxOff:  '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6h2.6L8.5 3.2v9.6L5.1 10H2.5a.8.8 0 0 1-.8-.8V6.8a.8.8 0 0 1 .8-.8z"/><path d="M11 6l3.5 4M14.5 6L11 10"/></svg>',
  arrow:   '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12.5L12.5 3.5M6.5 3.5h6v6"/></svg>',
  drill:   '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2.2"/><circle cx="8" cy="8" r="0.6" fill="currentColor"/></svg>',
  play:    '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="currentColor"><path d="M4.2 2.8L13 8l-8.8 5.2V2.8z"/></svg>',
  pause:   '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="currentColor"><rect x="3.5" y="2.8" width="3.2" height="10.4" rx="0.9"/><rect x="9.3" y="2.8" width="3.2" height="10.4" rx="0.9"/></svg>',
  retry:   '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 6.5A5.2 5.2 0 1 1 4 11.4M3.2 3v3.5h3.5"/></svg>',
  check:   '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5l3.2 3.2L13 4.5"/></svg>',
  sun:     '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"/></svg>',
  moon:    '<svg viewBox="0 0 16 16" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13.2 9.8A5.5 5.5 0 0 1 6.2 2.8a5.5 5.5 0 1 0 7 7z"/></svg>'
};

// Official Chess-Badge Bespoke Vector Glyphs (bold filled geometry, razor-legible at 16px-26px)
const CLASS_SVGS = {
  // Brilliant: chunky twin slightly slanted exclamation marks + subtle corner brilliance spark
  brilliant:  '<svg viewBox="0 0 24 24" class="cls-glyph" fill="currentColor"><path d="M7.0 4.0h3.7L9.3 14.4H6.5L7.0 4.0zm6.7 0h3.7L16.0 14.4h-2.8L13.7 4.0z"/><circle cx="7.6" cy="18.3" r="2.05"/><circle cx="14.3" cy="18.3" r="2.05"/><path d="M19.8 3.2l.65 1.75 1.75.65-1.75.65-.65 1.75-.65-1.75-1.75-.65 1.75-.65z" opacity="0.95"/></svg>',
  // Great: bold authoritative single exclamation mark
  great:      '<svg viewBox="0 0 24 24" class="cls-glyph" fill="currentColor"><path d="M9.6 3.6h4.8l-.85 11.1h-3.1L9.6 3.6z"/><circle cx="12" cy="18.7" r="2.35"/></svg>',
  // Best: full-bodied official 5-point championship star
  best:       '<svg viewBox="0 0 24 24" class="cls-glyph" fill="currentColor"><path d="M12 2.4l2.85 5.95 6.5.85-4.75 4.55 1.18 6.45L12 17.08l-5.78 3.12 1.18-6.45-4.75-4.55 6.5-.85L12 2.4z"/></svg>',
  // Excellent: bold oversized official thumbs-up silhouette
  excellent:  '<svg viewBox="0 0 24 24" class="cls-glyph" fill="currentColor"><path d="M3.6 10.6h3.4v8.8H4.6a1 1 0 0 1-1-1v-7.8zm5.1-.1l3.2-6.1a1.65 1.65 0 0 1 3.05 1.1l-.55 3.65h4.05a2.05 2.05 0 0 1 2.0 2.52l-1.35 5.78a2.35 2.35 0 0 1-2.3 1.95H8.7v-8.9z"/></svg>',
  // Good: crisp heavy official checkmark
  good:       '<svg viewBox="0 0 24 24" class="cls-glyph" fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 12.6l4.8 4.8L19.4 7.0"/></svg>',
  // Book: solid filled open book with crisp carved center spine (far cleaner at 18px than thin wireframes)
  book:       '<svg viewBox="0 0 24 24" class="cls-glyph" fill="currentColor"><path d="M11.1 6.7C9.1 5.4 6.4 5.1 3.6 6.0v11.6c2.7-.9 5.3-.6 7.5.7V6.7zm1.8 0v11.6c2.2-1.3 4.8-1.6 7.5-.7V6.0c-2.8-.9-5.5-.6-7.5.7z"/></svg>',
  // Inaccuracy: chunky filled ?! typography (bold, centered, zero thin-stroke washout)
  inaccuracy: '<svg viewBox="0 0 24 24" class="cls-glyph" fill="currentColor"><path d="M8.1 14.3h-2.9v-.7c0-1.5.55-2.4 1.9-3.35.95-.65 1.45-1.15 1.45-1.95 0-.95-.75-1.55-1.85-1.55-1.1 0-1.85.65-2.05 1.85l-2.85-.45C2.1 5.45 4.05 3.9 6.85 3.9c2.95 0 4.85 1.65 4.85 4.1 0 1.65-.8 2.8-2.25 3.75-.95.6-1.35 1.05-1.35 1.95v.6zm-1.45 5.6a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8zm9.65-5.6h-2.9l-.65-10.2h4.2l-.65 10.2zm-1.45 5.6a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8z"/></svg>',
  // Mistake: single towering chunky filled ?
  mistake:    '<svg viewBox="0 0 24 24" class="cls-glyph" fill="currentColor"><path d="M13.65 14.5h-3.4v-.8c0-1.7.65-2.75 2.2-3.75 1.1-.7 1.7-1.3 1.7-2.25 0-1.1-.9-1.85-2.2-1.85-1.35 0-2.25.8-2.45 2.2l-3.4-.5C6.45 4.5 8.75 2.8 12.1 2.8c3.55 0 5.85 1.9 5.85 4.75 0 1.9-.95 3.2-2.65 4.25-1.15.7-1.65 1.25-1.65 2.15v.55z"/><circle cx="11.95" cy="18.8" r="2.25"/></svg>',
  // Miss: bold official rounded cross
  miss:       '<svg viewBox="0 0 24 24" class="cls-glyph" fill="none" stroke="currentColor" stroke-width="3.9" stroke-linecap="round"><path d="M6.2 6.2l11.6 11.6M17.8 6.2L6.2 17.8"/></svg>',
  // Blunder: chunky twin filled ?? side-by-side
  blunder:    '<svg viewBox="0 0 24 24" class="cls-glyph" fill="currentColor"><path d="M7.95 14.4H5.3v-.65c0-1.45.55-2.35 1.85-3.2.85-.6 1.3-1.05 1.3-1.8 0-.85-.65-1.45-1.65-1.45-1.0 0-1.65.6-1.85 1.7l-2.6-.4C2.65 5.6 4.45 4.1 7.0 4.1c2.75 0 4.45 1.55 4.45 3.85 0 1.55-.75 2.65-2.1 3.55-.95.6-1.4 1.05-1.4 1.95v.95zm-1.35 5.4a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6zm12.15-5.4h-2.65v-.65c0-1.45.55-2.35 1.85-3.2.85-.6 1.3-1.05 1.3-1.8 0-.85-.65-1.45-1.65-1.45-1.0 0-1.65.6-1.85 1.7l-2.6-.4c.3-3.0 2.1-4.5 4.65-4.5 2.75 0 4.45 1.55 4.45 3.85 0 1.55-.75 2.65-2.1 3.55-.95.6-1.4 1.05-1.4 1.95v.95zm-1.35 5.4a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z"/></svg>'
};

export const CLASS_META = {
  brilliant:  { label: 'Brilliant',  symbol: '!!', svg: CLASS_SVGS.brilliant,  color: '#1ec8bd', bg: 'linear-gradient(180deg, #27ddd1 0%, #129d95 100%)', text: '#ffffff' },
  great:      { label: 'Great',      symbol: '!',  svg: CLASS_SVGS.great,      color: '#4e93d4', bg: 'linear-gradient(180deg, #5ea5e8 0%, #3a75b3 100%)', text: '#ffffff' },
  best:       { label: 'Best',       symbol: '★',  svg: CLASS_SVGS.best,       color: '#7db844', bg: 'linear-gradient(180deg, #8ec951 0%, #639930 100%)', text: '#ffffff' },
  excellent:  { label: 'Excellent',  symbol: '✓',  svg: CLASS_SVGS.excellent,  color: '#96c93d', bg: 'linear-gradient(180deg, #a8da4d 0%, #7ba82a 100%)', text: '#ffffff' },
  good:       { label: 'Good',       symbol: '✓',  svg: CLASS_SVGS.good,       color: '#789681', bg: 'linear-gradient(180deg, #87a690 0%, #617d69 100%)', text: '#ffffff' },
  book:       { label: 'Book',       symbol: 'B',  svg: CLASS_SVGS.book,       color: '#b4875e', bg: 'linear-gradient(180deg, #c4966c 0%, #8f6541 100%)', text: '#ffffff' },
  inaccuracy: { label: 'Inaccuracy', symbol: '?!', svg: CLASS_SVGS.inaccuracy, color: '#f6c42d', bg: 'linear-gradient(180deg, #ffd347 0%, #dfa610 100%)', text: '#1a1814' },
  mistake:    { label: 'Mistake',    symbol: '?',  svg: CLASS_SVGS.mistake,    color: '#e88721', bg: 'linear-gradient(180deg, #f59933 0%, #c96b0e 100%)', text: '#ffffff' },
  miss:       { label: 'Miss',       symbol: '×',  svg: CLASS_SVGS.miss,       color: '#ff6e66', bg: 'linear-gradient(180deg, #ff7f78 0%, #de4d45 100%)', text: '#ffffff' },
  blunder:    { label: 'Blunder',    symbol: '??', svg: CLASS_SVGS.blunder,    color: '#ca2b28', bg: 'linear-gradient(180deg, #de3a36 0%, #9c1a17 100%)', text: '#ffffff' }
};

export const CLASS_ORDER = ['brilliant','great','best','excellent','good','book','inaccuracy','mistake','miss','blunder'];

export function classSymbolHtml(cm) {
  return cm.svg || cm.symbol;
}

// Exact classic Cburnett silhouettes enhanced with weighted 3D lacquer shading,
// silky upper-left gloss reflections, and grounded two-stage tabletop shadows.
export const PIECE_SVGS = {
  wK: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="23.6" cy="39.4" rx="13.8" ry="2.6" fill="url(#ebPieceCast)"/>
    <ellipse cx="22.5" cy="38.9" rx="11.2" ry="1.45" fill="url(#ebPieceAO)"/>
    <g fill="none" fill-rule="evenodd" stroke="#221f1c" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22.5 11.63V6M20 8h5" stroke-linejoin="miter"/>
      <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="url(#ebWOrb)" stroke-linecap="butt" stroke-linejoin="miter"/>
      <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="url(#ebWGrad)"/>
      <path d="M9.6 25.0 C8.4 20.6, 11.4 17.8, 15.8 19.2 C12.8 20.4, 11.4 22.8, 12.2 26.8 Z" fill="url(#ebWSpec)" stroke="none"/>
      <path d="M20.8 14.4 C19.8 16.8, 20.2 19.8, 21.4 22.2 C21.0 19.4, 21.2 16.6, 22.0 14.2 Z" fill="url(#ebWSpec)" stroke="none"/>
      <path d="M13.2 31.4 Q17.6 29.8 22.5 29.9 L22.5 36.6 Q17.4 37.8 13.2 36.2 Z" fill="url(#ebWSpec)" opacity="0.52" stroke="none"/>
      <path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/>
    </g>
  </svg>`,
  wQ: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="23.6" cy="39.8" rx="14.2" ry="2.6" fill="url(#ebPieceCast)"/>
    <ellipse cx="22.5" cy="39.3" rx="11.6" ry="1.45" fill="url(#ebPieceAO)"/>
    <g fill="url(#ebWGrad)" fill-rule="evenodd" stroke="#221f1c" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="6" cy="12" r="2.75" fill="url(#ebWOrb)"/>
      <circle cx="14" cy="9" r="2.75" fill="url(#ebWOrb)"/>
      <circle cx="22.5" cy="8" r="2.75" fill="url(#ebWOrb)"/>
      <circle cx="31" cy="9" r="2.75" fill="url(#ebWOrb)"/>
      <circle cx="39" cy="12" r="2.75" fill="url(#ebWOrb)"/>
      <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" stroke-linecap="butt"/>
      <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/>
      <path d="M8.8 16.8 L11.4 24.8 L13.8 24.4 L10.8 18.6 Z" fill="url(#ebWSpec)" stroke="none"/>
      <path d="M12.6 27.6 Q17.6 26.8 22.5 26.8 L22.5 37.8 Q16.8 38.0 12.2 37.2 Z" fill="url(#ebWSpec)" opacity="0.46" stroke="none"/>
      <circle cx="5.2" cy="11.2" r="0.85" fill="#fff" stroke="none"/>
      <circle cx="13.2" cy="8.2" r="0.85" fill="#fff" stroke="none"/>
      <circle cx="21.7" cy="7.2" r="0.95" fill="#fff" stroke="none"/>
      <circle cx="30.2" cy="8.2" r="0.85" fill="#fff" stroke="none"/>
      <circle cx="38.2" cy="11.2" r="0.8" fill="#fff" stroke="none"/>
      <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/>
    </g>
  </svg>`,
  wR: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="23.6" cy="39.5" rx="15.2" ry="2.5" fill="url(#ebPieceCast)"/>
    <ellipse cx="22.5" cy="39.1" rx="13.4" ry="1.4" fill="url(#ebPieceAO)"/>
    <g fill="url(#ebWGrad)" fill-rule="evenodd" stroke="#221f1c" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" stroke-linecap="butt"/>
      <path d="M34 14l-3 3H14l-3-3"/>
      <path d="M31 17v12.5H14V17" stroke-linecap="butt" stroke-linejoin="miter"/>
      <path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/>
      <rect x="15.6" y="18.0" width="3.4" height="10.6" rx="0.8" fill="url(#ebWSpec)" stroke="none"/>
      <rect x="12.0" y="9.9" width="1.8" height="3.2" rx="0.5" fill="url(#ebWSpec)" stroke="none"/>
      <rect x="10.4" y="36.8" width="11.5" height="1.2" rx="0.5" fill="url(#ebWSpec)" opacity="0.72" stroke="none"/>
      <path d="M11 14h23" fill="none" stroke-linejoin="miter"/>
    </g>
  </svg>`,
  wB: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="23.5" cy="39.0" rx="14.6" ry="2.4" fill="url(#ebPieceCast)"/>
    <ellipse cx="22.5" cy="38.5" rx="12.0" ry="1.35" fill="url(#ebPieceAO)"/>
    <g fill="none" fill-rule="evenodd" stroke="#221f1c" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <g fill="url(#ebWGrad)" stroke-linecap="butt">
        <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/>
        <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/>
        <circle cx="22.5" cy="8" r="2.5" fill="url(#ebWOrb)"/>
      </g>
      <path d="M19.6 12.8 C15.2 16.0, 14.8 21.8, 17.6 25.0 C16.6 21.4, 17.4 16.6, 20.6 13.6 Z" fill="url(#ebWSpec)" stroke="none"/>
      <circle cx="21.7" cy="7.2" r="0.85" fill="#fff" stroke="none"/>
      <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-linejoin="miter"/>
    </g>
  </svg>`,
  wN: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="27.2" cy="39.5" rx="13.8" ry="2.5" fill="url(#ebPieceCast)"/>
    <ellipse cx="26.5" cy="39.1" rx="11.6" ry="1.4" fill="url(#ebPieceAO)"/>
    <g fill="none" fill-rule="evenodd" stroke="#221f1c" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="url(#ebWGrad)"/>
      <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="url(#ebWGrad)"/>
      <path d="M16.4 12.2 C13.2 14.8, 10.6 18.8, 8.8 23.0 C10.6 20.0, 13.4 16.2, 17.4 13.4 Z" fill="url(#ebWSpec)" stroke="none"/>
      <path d="M24.2 12.6 C28.8 14.4, 33.4 20.4, 34.4 30.8 C32.2 21.8, 28.4 16.0, 23.8 13.8 Z" fill="url(#ebWSpec)" opacity="0.65" stroke="none"/>
      <circle cx="9.5" cy="25.5" r=".5" fill="#221f1c"/>
      <ellipse cx="14.93" cy="15.75" rx=".5" ry="1.5" transform="rotate(30 14.93 15.75)" fill="#221f1c"/>
    </g>
  </svg>`,
  wP: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="23.5" cy="40.0" rx="13.2" ry="2.5" fill="url(#ebPieceCast)"/>
    <ellipse cx="22.5" cy="39.5" rx="11.2" ry="1.4" fill="url(#ebPieceAO)"/>
    <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="url(#ebWGrad)" stroke="#221f1c" stroke-width="1.45" stroke-linecap="round"/>
    <ellipse cx="21.0" cy="11.8" rx="1.6" ry="1.1" transform="rotate(-28 21.0 11.8)" fill="#fff" opacity="0.95"/>
    <path d="M18.6 18.6 C17.6 20.6, 18.0 23.0, 19.4 24.4 C19.0 22.4, 19.2 20.4, 20.2 18.8 Z" fill="url(#ebWSpec)"/>
    <path d="M18.6 28.0 C15.8 30.8, 14.2 34.4, 13.6 37.8 L16.8 37.8 C17.2 34.6, 18.6 31.2, 20.6 28.4 Z" fill="url(#ebWSpec)" opacity="0.82"/>
  </svg>`,

  bK: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="23.6" cy="39.4" rx="13.8" ry="2.6" fill="url(#ebPieceCast)"/>
    <ellipse cx="22.5" cy="38.9" rx="11.2" ry="1.45" fill="url(#ebPieceAO)"/>
    <g fill="none" fill-rule="evenodd" stroke="#11100f" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22.5 11.63V6M20 8h5" stroke-linejoin="miter"/>
      <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="url(#ebBOrb)" stroke-linecap="butt" stroke-linejoin="miter"/>
      <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="url(#ebBGrad)"/>
      <path d="M9.6 25.0 C8.4 20.6, 11.4 17.8, 15.8 19.2 C12.8 20.4, 11.4 22.8, 12.2 26.8 Z" fill="url(#ebBSpec)" stroke="none"/>
      <path d="M20.8 14.4 C19.8 16.8, 20.2 19.8, 21.4 22.2 C21.0 19.4, 21.2 16.6, 22.0 14.2 Z" fill="url(#ebBSpec)" stroke="none"/>
      <path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#e6e3db" opacity="0.88"/>
    </g>
  </svg>`,
  bQ: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="23.6" cy="39.8" rx="14.2" ry="2.6" fill="url(#ebPieceCast)"/>
    <ellipse cx="22.5" cy="39.3" rx="11.6" ry="1.45" fill="url(#ebPieceAO)"/>
    <g fill="url(#ebBGrad)" fill-rule="evenodd" stroke="#11100f" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="6" cy="12" r="2.75" fill="url(#ebBOrb)"/>
      <circle cx="14" cy="9" r="2.75" fill="url(#ebBOrb)"/>
      <circle cx="22.5" cy="8" r="2.75" fill="url(#ebBOrb)"/>
      <circle cx="31" cy="9" r="2.75" fill="url(#ebBOrb)"/>
      <circle cx="39" cy="12" r="2.75" fill="url(#ebBOrb)"/>
      <path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" stroke-linecap="butt"/>
      <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/>
      <path d="M8.8 16.8 L11.4 24.8 L13.8 24.4 L10.8 18.6 Z" fill="url(#ebBSpec)" stroke="none"/>
      <circle cx="5.2" cy="11.2" r="0.85" fill="#fff" opacity="0.52" stroke="none"/>
      <circle cx="13.2" cy="8.2" r="0.85" fill="#fff" opacity="0.54" stroke="none"/>
      <circle cx="21.7" cy="7.2" r="0.95" fill="#fff" opacity="0.58" stroke="none"/>
      <circle cx="30.2" cy="8.2" r="0.85" fill="#fff" opacity="0.50" stroke="none"/>
      <circle cx="38.2" cy="11.2" r="0.8" fill="#fff" opacity="0.46" stroke="none"/>
      <path d="M11 38.5a35 35 1 0 0 23 0" fill="none" stroke-linecap="butt"/>
      <path d="M11 29a35 35 1 0 1 23 0M12.5 31.5h20M11.5 34.5a35 35 1 0 0 22 0M10.5 37.5a35 35 1 0 0 24 0" fill="none" stroke="#e6e3db" opacity="0.86"/>
    </g>
  </svg>`,
  bR: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="23.6" cy="39.5" rx="15.2" ry="2.5" fill="url(#ebPieceCast)"/>
    <ellipse cx="22.5" cy="39.1" rx="13.4" ry="1.4" fill="url(#ebPieceAO)"/>
    <g fill="url(#ebBGrad)" fill-rule="evenodd" stroke="#11100f" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z" stroke-linecap="butt"/>
      <path d="M14 29.5v-13h17v13H14z" stroke-linecap="butt" stroke-linejoin="miter"/>
      <path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z" stroke-linecap="butt"/>
      <rect x="15.6" y="17.8" width="3.4" height="10.8" rx="0.8" fill="url(#ebBSpec)" stroke="none"/>
      <rect x="12.0" y="9.9" width="1.8" height="3.2" rx="0.5" fill="url(#ebBSpec)" stroke="none"/>
      <path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke="#e6e3db" stroke-width="1" opacity="0.84" stroke-linejoin="miter"/>
    </g>
  </svg>`,
  bB: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="23.5" cy="39.0" rx="14.6" ry="2.4" fill="url(#ebPieceCast)"/>
    <ellipse cx="22.5" cy="38.5" rx="12.0" ry="1.35" fill="url(#ebPieceAO)"/>
    <g fill="none" fill-rule="evenodd" stroke="#11100f" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <g fill="url(#ebBGrad)" stroke-linecap="butt">
        <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/>
        <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/>
        <circle cx="22.5" cy="8" r="2.5" fill="url(#ebBOrb)"/>
      </g>
      <path d="M19.6 12.8 C15.2 16.0, 14.8 21.8, 17.6 25.0 C16.6 21.4, 17.4 16.6, 20.6 13.6 Z" fill="url(#ebBSpec)" stroke="none"/>
      <circle cx="21.7" cy="7.2" r="0.85" fill="#fff" opacity="0.56" stroke="none"/>
      <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#e6e3db" opacity="0.88" stroke-linejoin="miter"/>
    </g>
  </svg>`,
  bN: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="27.2" cy="39.5" rx="13.8" ry="2.5" fill="url(#ebPieceCast)"/>
    <ellipse cx="26.5" cy="39.1" rx="11.6" ry="1.4" fill="url(#ebPieceAO)"/>
    <g fill="none" fill-rule="evenodd" stroke="#11100f" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">
      <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="url(#ebBGrad)"/>
      <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="url(#ebBGrad)"/>
      <path d="M16.4 12.2 C13.2 14.8, 10.6 18.8, 8.8 23.0 C10.6 20.0, 13.4 16.2, 17.4 13.4 Z" fill="url(#ebBSpec)" stroke="none"/>
      <circle cx="9.5" cy="25.5" r=".5" fill="#e6e3db" stroke="#e6e3db"/>
      <ellipse cx="14.93" cy="15.75" rx=".5" ry="1.5" transform="rotate(30 14.93 15.75)" fill="#e6e3db" stroke="#e6e3db"/>
      <path d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z" fill="#e6e3db" opacity="0.82" stroke="none"/>
    </g>
  </svg>`,
  bP: `<svg viewBox="0 0 45 45" class="piece-svg">
    <ellipse cx="23.5" cy="40.0" rx="13.2" ry="2.5" fill="url(#ebPieceCast)"/>
    <ellipse cx="22.5" cy="39.5" rx="11.2" ry="1.4" fill="url(#ebPieceAO)"/>
    <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="url(#ebBGrad)" stroke="#11100f" stroke-width="1.45" stroke-linecap="round"/>
    <ellipse cx="21.0" cy="11.8" rx="1.6" ry="1.1" transform="rotate(-28 21.0 11.8)" fill="#fff" opacity="0.54"/>
    <path d="M18.6 18.6 C17.6 20.6, 18.0 23.0, 19.4 24.4 C19.0 22.4, 19.2 20.4, 20.2 18.8 Z" fill="url(#ebBSpec)"/>
    <path d="M18.6 28.0 C15.8 30.8, 14.2 34.4, 13.6 37.8 L16.8 37.8 C17.2 34.6, 18.6 31.2, 20.6 28.4 Z" fill="url(#ebBSpec)" opacity="0.72"/>
  </svg>`
};

// Clean vector micro-emblems for all 17 reaction pills
export const MOOD_ICONS = {
  calm:        '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M2.5 9.2 C5 6.8, 7 11.4, 9.5 9 C11.2 7.4, 12.6 9.2, 13.8 8.4"/></svg>',
  book:        '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.2c1.8-.6 3.8-.5 5.5.6 1.7-1.1 3.7-1.2 5.5-.6v8.2c-1.8-.6-3.8-.5-5.5.6-1.7-1.1-3.7-1.2-5.5-.6V4.2zM8 4.8V13"/></svg>',
  calculating: '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="8" cy="8" r="4.5"/><path d="M8 1.5V4M8 12v2.5M1.5 8H4M12 8h2.5" stroke-linecap="round"/></svg>',
  approving:   '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 8.4l3 3.1L13 4.8"/></svg>',
  impressed:   '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="currentColor"><path d="M8 1.5 L9.6 6.2 L14.5 8 L9.6 9.8 L8 14.5 L6.4 9.8 L1.5 8 L6.4 6.2 Z"/></svg>',
  brilliant:   '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="currentColor"><path d="M8 1 L9.7 5.7 L14.8 6.2 L10.9 9.5 L12.1 14.5 L8 11.8 L3.9 14.5 L5.1 9.5 L1.2 6.2 L6.3 5.7 Z"/></svg>',
  dominating:  '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="currentColor"><path d="M8.5 1.4 C9.6 4.2 12.2 5.4 12.2 8.8 C12.2 11.8 10.3 14.2 7.8 14.2 C5.2 14.2 3.6 12.2 3.6 9.4 C3.6 7.5 4.7 6.1 5.6 5.2 C5.6 6.7 6.4 7.3 6.9 7.5 C6.3 5.4 7.1 3.1 8.5 1.4 Z"/></svg>',
  skeptical:   '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5.8 6.1a2.3 2.3 0 1 1 3.7 1.8c-.9.7-1.5 1.2-1.5 2.2"/><circle cx="8" cy="12.8" r="0.8" fill="currentColor"/></svg>',
  amused:      '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3.5 9.5 C6 12, 10.5 12, 13 8.2"/><circle cx="5.5" cy="5.8" r="0.9" fill="currentColor"/><circle cx="10.5" cy="5.8" r="0.9" fill="currentColor"/></svg>',
  wince:       '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.2 L14 13 H2 Z"/><line x1="8" y1="6.4" x2="8" y2="9.4"/><circle cx="8" cy="11.4" r="0.6" fill="currentColor"/></svg>',
  shocked:     '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="2.4" x2="8" y2="9.4"/><circle cx="8" cy="12.6" r="1" fill="currentColor"/></svg>',
  stern:       '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 5.2l4 1.8M13 5.2l-4 1.8M4.5 11.5h7"/></svg>',
  dejected:    '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 6.5 Q8 9.2 13 6.5M4.5 11.5 Q8 9.2 11.5 11.5"/></svg>',
  unhinged:    '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="5.2" cy="7.2" r="2.6"/><circle cx="5.2" cy="7.2" r="0.7" fill="currentColor"/><circle cx="10.8" cy="7.2" r="2.6"/><circle cx="10.8" cy="7.2" r="0.7" fill="currentColor"/><path d="M4.2 12.2h7.6" stroke-linecap="round"/></svg>',
  mindblown:   '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="currentColor"><path d="M8 0.8 L9.6 5.4 L14.4 3.4 L11.4 7.4 L15.4 10.2 L10.6 10.4 L11.2 15.2 L8 11.6 L4.8 15.2 L5.4 10.4 L0.6 10.2 L4.6 7.4 L1.6 3.4 L6.4 5.4 Z"/></svg>',
  soul_left:   '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13V7.5a4 4 0 0 1 8 0V13l-2-1.4-2 1.4-2-1.4-2 1.4z"/><circle cx="6.5" cy="7.2" r="0.7" fill="currentColor"/><circle cx="9.5" cy="7.2" r="0.7" fill="currentColor"/></svg>',
  crowned:     '<svg viewBox="0 0 16 16" class="w-3 h-3 shrink-0" fill="currentColor"><path d="M1.8 12.6 L3.2 4.6 L6.4 7.8 L8 2.6 L9.6 7.8 L12.8 4.6 L14.2 12.6 Z"/></svg>'
};

const PILL_BASE = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider leading-none border select-none transition';

// 17 iconic flat-vector expressions crafted strictly in the base portrait's exact warm art style
export const COACH_EMOTIONS = {
  calm: {
    defaultLabel: 'Chill',
    ring: '#81b64c', glow: 'rgba(129, 182, 76, 0.34)',
    pillCls: `${PILL_BASE} border-[#81b64c]/45 bg-[#81b64c]/15 text-[#81b64c]`,
    stageTx: 'translate(0px, 0px) rotate(0deg) scale(1)', filter: 'none', fxClass: '',
    eyeRig: 'base', gazeX: 0, gazeY: 0, pupilScale: 1,
    upL: 'translateY(-6px)', upR: 'translateY(-6px)', loL: 'translateY(5px)', loR: 'translateY(5px)',
    eyeFlare: 'none', underEyeOp: 0, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0, foreheadOp: 0, smileLinesOp: 0,
    customBrows: false, browL: '', browR: '',
    customMouthIdle: false, mouthMode: 'base',
    topShadowOp: 0, cheekWarmthOp: 0, rimColor: '#81b64c', rimOp: 0, auraColor: '#81b64c', auraOp: 0, allowBlink: true
  },
  book: {
    defaultLabel: 'In Theory',
    ring: '#a88865', glow: 'rgba(168, 136, 101, 0.38)',
    pillCls: `${PILL_BASE} border-[#a88865]/50 bg-[#a88865]/15 text-[#c9a984]`,
    stageTx: 'translate(0px, 0.5px) rotate(-1.5deg) scale(1.015)', filter: 'contrast(1.02)', fxClass: 'fx-nod',
    eyeRig: 'normal', gazeX: -1.3, gazeY: 0.5, pupilScale: 1.0,
    upL: 'translateY(-5.2px)', upR: 'translateY(-5.2px)', loL: 'translateY(4.8px)', loR: 'translateY(4.8px)',
    eyeFlare: 'none', underEyeOp: 0, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0, foreheadOp: 0, smileLinesOp: 0.35,
    customBrows: true, browL: 'translate(0px, -1.0px) rotate(-2deg)', browR: 'translate(0px, -1.0px) rotate(2deg)',
    customMouthIdle: true, mouthMode: 'soft_smile',
    topShadowOp: 0, cheekWarmthOp: 0, rimColor: '#c9a984', rimOp: 0.14, auraColor: '#a88865', auraOp: 0.08, allowBlink: true
  },
  calculating: {
    defaultLabel: 'Locked In',
    ring: '#5c8bb0', glow: 'rgba(92, 139, 176, 0.44)',
    pillCls: `${PILL_BASE} border-[#5c8bb0]/55 bg-[#5c8bb0]/16 text-[#7cc4fa]`,
    stageTx: 'translate(0.5px, 1.0px) rotate(2.0deg) scale(1.025)', filter: 'contrast(1.04)', fxClass: 'fx-lean',
    eyeRig: 'normal', gazeX: 1.8, gazeY: 0.3, pupilScale: 1.0,
    upL: 'translateY(-3.6px) rotate(4deg)', upR: 'translateY(-3.6px) rotate(-4deg)', loL: 'translateY(3.4px)', loR: 'translateY(3.4px)',
    eyeFlare: 'none', underEyeOp: 0.15, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0.65, foreheadOp: 0, smileLinesOp: 0,
    customBrows: true, browL: 'translate(1.4px, 1.8px) rotate(9deg)', browR: 'translate(-1.4px, 1.8px) rotate(-9deg)',
    customMouthIdle: true, mouthMode: 'thinking_side',
    topShadowOp: 0.06, cheekWarmthOp: 0, rimColor: '#5c8bb0', rimOp: 0.22, auraColor: '#5c8bb0', auraOp: 0.12, allowBlink: true
  },
  approving: {
    defaultLabel: 'Clean Play',
    ring: '#81b64c', glow: 'rgba(129, 182, 76, 0.48)',
    pillCls: `${PILL_BASE} border-[#81b64c]/55 bg-[#81b64c]/18 text-[#96d158]`,
    stageTx: 'translate(0px, -0.8px) rotate(-2.0deg) scale(1.025)', filter: 'contrast(1.03) brightness(1.03)', fxClass: 'fx-nod',
    eyeRig: 'base', gazeX: 0, gazeY: 0, pupilScale: 1,
    upL: 'translateY(-6px)', upR: 'translateY(-6px)', loL: 'translateY(5px)', loR: 'translateY(5px)',
    eyeFlare: 'none', underEyeOp: 0, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0, foreheadOp: 0, smileLinesOp: 0.55,
    customBrows: true, browL: 'translate(0px, -2.0px) rotate(-4deg)', browR: 'translate(0px, -2.0px) rotate(4deg)',
    customMouthIdle: false, mouthMode: 'base',
    topShadowOp: 0, cheekWarmthOp: 0.20, rimColor: '#81b64c', rimOp: 0.20, auraColor: '#81b64c', auraOp: 0.14, allowBlink: true
  },
  impressed: {
    defaultLabel: 'Sharp Find',
    ring: '#1baca6', glow: 'rgba(27, 172, 166, 0.52)',
    pillCls: `${PILL_BASE} border-[#1baca6]/60 bg-[#1baca6]/18 text-[#2dd4bf]`,
    stageTx: 'translate(0px, -1.6px) rotate(1.8deg) scale(1.04)', filter: 'contrast(1.04) brightness(1.04)', fxClass: 'fx-awaken',
    eyeRig: 'base', gazeX: 0, gazeY: 0, pupilScale: 1,
    upL: 'translateY(-6px)', upR: 'translateY(-6px)', loL: 'translateY(5px)', loR: 'translateY(5px)',
    eyeFlare: 'none', underEyeOp: 0, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0, foreheadOp: 0.42, smileLinesOp: 0.72,
    customBrows: true, browL: 'translate(-0.5px, -3.4px) rotate(-7deg)', browR: 'translate(0.5px, -3.4px) rotate(7deg)',
    customMouthIdle: true, mouthMode: 'impressed_open',
    topShadowOp: 0, cheekWarmthOp: 0.22, rimColor: '#2dd4bf', rimOp: 0.26, auraColor: '#1baca6', auraOp: 0.18, allowBlink: true
  },
  brilliant: {
    // Exaggerated Awakened Genius: electric cyan laser eyes + ecstatic hype grin + crackling 360 electric aura
    defaultLabel: 'Awakened',
    ring: '#38bdf8', glow: 'rgba(56, 189, 248, 0.82)',
    pillCls: `${PILL_BASE} border-[#38bdf8]/75 bg-[#38bdf8]/22 text-[#38bdf8] shadow-sm`,
    stageTx: 'translate(0px, -2.2px) scale(1.06)', filter: 'contrast(1.13) brightness(1.01) saturate(1.10)', fxClass: 'fx-brilliant',
    eyeRig: 'base', gazeX: 0, gazeY: 0, pupilScale: 1,
    upL: 'translateY(-6px)', upR: 'translateY(-6px)', loL: 'translateY(5px)', loR: 'translateY(5px)',
    eyeFlare: 'cyan', outerFx: 'cyan', burstMode: 'cyan',
    underEyeOp: 0, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0, foreheadOp: 0.45, smileLinesOp: 0.85,
    customBrows: true, browL: 'translate(-0.6px, -3.8px) rotate(-9deg)', browR: 'translate(0.6px, -3.8px) rotate(9deg)',
    customMouthIdle: true, mouthMode: 'brilliant_hype',
    topShadowOp: 0.22, cheekWarmthOp: 0.22, rimColor: '#38bdf8', rimOp: 0.54, auraColor: '#0284c7', auraOp: 0.36, allowBlink: false
  },
  dominating: {
    // On Fire: fierce fired-up battle grin + blazing molten-gold laser eyes + dynamic licking fire halo!
    defaultLabel: 'On Fire',
    ring: '#f97316', glow: 'rgba(249, 115, 22, 0.84)',
    pillCls: `${PILL_BASE} border-[#f97316]/75 bg-[#f97316]/22 text-[#fbbf24] shadow-sm`,
    stageTx: 'translate(0px, -1.8px) rotate(-1.4deg) scale(1.055)', filter: 'contrast(1.13) brightness(0.99) saturate(1.16)', fxClass: 'fx-command',
    eyeRig: 'base', gazeX: 0, gazeY: 0, pupilScale: 1,
    upL: 'translateY(-6px)', upR: 'translateY(-6px)', loL: 'translateY(5px)', loR: 'translateY(5px)',
    eyeFlare: 'gold', outerFx: 'fire', burstMode: 'fire',
    underEyeOp: 0, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0.52, foreheadOp: 0, smileLinesOp: 0.82,
    customBrows: true, browL: 'translate(1.8px, 0.4px) rotate(11deg)', browR: 'translate(-1.8px, 0.4px) rotate(-11deg)',
    customMouthIdle: true, mouthMode: 'fire_grin',
    topShadowOp: 0.24, cheekWarmthOp: 0.30, rimColor: '#fb923c', rimOp: 0.56, auraColor: '#ea580c', auraOp: 0.38, allowBlink: false
  },
  skeptical: {
    defaultLabel: 'Questionable',
    ring: '#eab308', glow: 'rgba(234, 179, 8, 0.44)',
    pillCls: `${PILL_BASE} border-[#f7c631]/60 bg-[#f7c631]/16 text-[#f7c631]`,
    stageTx: 'translate(-0.8px, 0px) rotate(-3.2deg) scale(1.015)', filter: 'contrast(1.04)', fxClass: '',
    eyeRig: 'normal', gazeX: -2.0, gazeY: -0.1, pupilScale: 1.0,
    upL: 'translateY(-5.6px)', upR: 'translateY(-3.4px) rotate(-3deg)', loL: 'translateY(4.8px)', loR: 'translateY(3.6px)',
    eyeFlare: 'none', underEyeOp: 0.15, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0.34, foreheadOp: 0.28, smileLinesOp: 0,
    customBrows: true, browL: 'translate(-0.5px, -3.8px) rotate(-10deg)', browR: 'translate(0.6px, 1.6px) rotate(6deg)',
    customMouthIdle: true, mouthMode: 'skeptical_flat',
    topShadowOp: 0.05, cheekWarmthOp: 0, rimColor: '#f7c631', rimOp: 0.18, auraColor: '#eab308', auraOp: 0.12, allowBlink: true
  },
  amused: {
    defaultLabel: 'Oh Really?',
    ring: '#1baca6', glow: 'rgba(27, 172, 166, 0.48)',
    pillCls: `${PILL_BASE} border-[#1baca6]/65 bg-[#1baca6]/20 text-[#2dd4bf]`,
    stageTx: 'translate(0.8px, -1px) rotate(-3.4deg) scale(1.025)', filter: 'contrast(1.04)', fxClass: '',
    eyeRig: 'normal', gazeX: 2.0, gazeY: -0.1, pupilScale: 1.0,
    upL: 'translateY(-5.4px)', upR: 'translateY(-3.8px)', loL: 'translateY(4.2px)', loR: 'translateY(3.4px)',
    eyeFlare: 'none', underEyeOp: 0, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0, foreheadOp: 0.20, smileLinesOp: 0.65,
    customBrows: true, browL: 'translate(-0.5px, -3.6px) rotate(-9deg)', browR: 'translate(0.5px, 1.4px) rotate(5deg)',
    customMouthIdle: true, mouthMode: 'knowing_smirk',
    topShadowOp: 0, cheekWarmthOp: 0.14, rimColor: '#2dd4bf', rimOp: 0.22, auraColor: '#1baca6', auraOp: 0.16, allowBlink: true
  },
  wince: {
    defaultLabel: 'Painful Miss',
    ring: '#e6912c', glow: 'rgba(230, 145, 44, 0.48)',
    pillCls: `${PILL_BASE} border-[#e6912c]/65 bg-[#e6912c]/20 text-[#f59e0b]`,
    stageTx: 'translate(-1.8px, 1.2px) rotate(-3.6deg) scale(0.995)', filter: 'saturate(0.94) contrast(1.04)', fxClass: 'fx-recoil',
    eyeRig: 'normal', gazeX: -0.8, gazeY: 0.3, pupilScale: 0.96,
    upL: 'translateY(-2.4px) rotate(-5deg)', upR: 'translateY(-2.4px) rotate(5deg)', loL: 'translateY(2.2px)', loR: 'translateY(2.2px)',
    eyeFlare: 'none', underEyeOp: 0.28, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0.72, foreheadOp: 0.35, smileLinesOp: 0,
    customBrows: true, browL: 'translate(1.2px, -1.2px) rotate(-12deg)', browR: 'translate(-1.2px, -1.2px) rotate(12deg)',
    customMouthIdle: true, mouthMode: 'grimace_wince',
    topShadowOp: 0.10, cheekWarmthOp: 0, rimColor: '#e6912c', rimOp: 0.24, auraColor: '#e6912c', auraOp: 0.16, allowBlink: false
  },
  shocked: {
    defaultLabel: 'Wait What?!',
    ring: '#f97316', glow: 'rgba(249, 115, 22, 0.56)',
    pillCls: `${PILL_BASE} border-[#f97316]/65 bg-[#f97316]/20 text-[#fb923c]`,
    stageTx: 'translate(0px, -1.6px) rotate(-2.2deg) scale(1.045)', filter: 'contrast(1.06)', fxClass: 'fx-recoil',
    eyeRig: 'wide', gazeX: 0, gazeY: -0.2, pupilScale: 0.92,
    upL: 'translateY(-8px)', upR: 'translateY(-8px)', loL: 'translateY(6px)', loR: 'translateY(6px)',
    eyeFlare: 'none', underEyeOp: 0.14, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0.18, foreheadOp: 0.65, smileLinesOp: 0,
    customBrows: true, browL: 'translate(-0.8px, -4.4px) rotate(-10deg)', browR: 'translate(0.8px, -4.4px) rotate(10deg)',
    customMouthIdle: true, mouthMode: 'shocked_gasp',
    topShadowOp: 0.06, cheekWarmthOp: 0, rimColor: '#f97316', rimOp: 0.28, auraColor: '#f97316', auraOp: 0.20, allowBlink: false
  },
  stern: {
    defaultLabel: 'Tilted',
    ring: '#ef4444', glow: 'rgba(239, 68, 68, 0.56)',
    pillCls: `${PILL_BASE} border-[#ef4444]/65 bg-[#ef4444]/20 text-[#f87171]`,
    stageTx: 'translate(0px, 0.8px) scale(1.045)', filter: 'contrast(1.10) saturate(1.10)', fxClass: 'fx-shake',
    eyeRig: 'normal', gazeX: 0, gazeY: 0, pupilScale: 0.95,
    upL: 'translateY(-2.8px) rotate(9deg)', upR: 'translateY(-2.8px) rotate(-9deg)', loL: 'translateY(3.4px)', loR: 'translateY(3.4px)',
    eyeFlare: 'none', underEyeOp: 0.24, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0.88, foreheadOp: 0, smileLinesOp: 0,
    customBrows: true, browL: 'translate(2.4px, 3.0px) rotate(15deg)', browR: 'translate(-2.4px, 3.0px) rotate(-15deg)',
    customMouthIdle: true, mouthMode: 'clenched_stern',
    topShadowOp: 0.18, cheekWarmthOp: 0.45, rimColor: '#ef4444', rimOp: 0.30, auraColor: '#ef4444', auraOp: 0.22, allowBlink: true
  },
  dejected: {
    // Iconic dramatic "welp, I blundered" cool-lit sad face — warm & sympathetic, NEVER scary/corpse!
    defaultLabel: 'Crushed',
    ring: '#60a5fa', glow: 'rgba(96, 165, 250, 0.44)',
    pillCls: `${PILL_BASE} border-[#60a5fa]/55 bg-[#60a5fa]/15 text-[#93c5fd]`,
    stageTx: 'translate(0px, 3.0px) rotate(-2.5deg) scale(0.98)', filter: 'saturate(0.76) brightness(0.92) contrast(1.04)', fxClass: 'fx-exhale',
    eyeRig: 'normal', gazeX: -0.4, gazeY: 1.2, pupilScale: 1.0,
    upL: 'translateY(-2.4px) rotate(-8deg)', upR: 'translateY(-2.4px) rotate(8deg)', loL: 'translateY(4.4px)', loR: 'translateY(4.4px)',
    eyeFlare: 'none', underEyeOp: 0.52, deepBagsOp: 0.28, deepCheeksOp: 0, paleMaskOp: 0.12,
    furrowOp: 0.45, foreheadOp: 0.28, smileLinesOp: 0,
    customBrows: true, browL: 'translate(-1.2px, 1.4px) rotate(-15deg)', browR: 'translate(1.2px, 1.4px) rotate(15deg)',
    customMouthIdle: true, mouthMode: 'resigned_sigh',
    topShadowOp: 0.20, cheekWarmthOp: 0, rimColor: '#60a5fa', rimOp: 0.24, auraColor: '#3b82f6', auraOp: 0.20, allowBlink: true
  },
  unhinged: {
    // Pale wide-eyed chess-blunder meme with clean clenched-teeth disbelief grimace
    defaultLabel: 'Losing It',
    ring: '#e2e8f0', glow: 'rgba(226, 232, 240, 0.48)',
    pillCls: `${PILL_BASE} border-[#cbd5e1]/55 bg-[#1e2126] text-[#f1f5f9] shadow-sm`,
    stageTx: 'translate(0px, -0.5px) rotate(1.4deg) scale(1.045)', filter: 'saturate(0.56) brightness(1.03) contrast(1.12)', fxClass: 'fx-unhinged',
    eyeRig: 'wide', gazeX: 0, gazeY: 0, pupilScale: 0.72,
    upL: 'translateY(-8px)', upR: 'translateY(-8px)', loL: 'translateY(6px)', loR: 'translateY(6px)',
    eyeFlare: 'none', outerFx: 'none', burstMode: 'none',
    underEyeOp: 0.72, deepBagsOp: 0.78, deepCheeksOp: 0.76, paleMaskOp: 0.48,
    furrowOp: 0.55, foreheadOp: 0.55, smileLinesOp: 0.42,
    customBrows: true, browL: 'translate(-0.6px, -3.8px) rotate(-12deg)', browR: 'translate(0.8px, 0.8px) rotate(9deg)',
    customMouthIdle: true, mouthMode: 'unhinged_grimace',
    topShadowOp: 0.22, cheekWarmthOp: 0, rimColor: '#94a3b8', rimOp: 0.18, auraColor: '#0f172a', auraOp: 0.24, allowBlink: false
  },
  // --- 3 Exaggerated Special-Case Reactions ---
  mindblown: {
    // Special Case 1: Queen/Rook brilliant sacrifice or 42%+ tactical turnaround (1. Calm-faithful starry wide eyes & awe!)
    defaultLabel: 'Mind Blown',
    ring: '#c084fc', glow: 'rgba(192, 132, 252, 0.76)',
    pillCls: `${PILL_BASE} border-[#c084fc]/70 bg-[#c084fc]/20 text-[#e879f9] shadow-sm`,
    stageTx: 'translate(0px, -2.0px) rotate(1.2deg) scale(1.055)', filter: 'contrast(1.05) brightness(1.02) saturate(1.04)', fxClass: 'fx-mindblown',
    eyeRig: 'starry', gazeX: 0, gazeY: 0, pupilScale: 1,
    upL: 'translateY(-8px)', upR: 'translateY(-8px)', loL: 'translateY(6px)', loR: 'translateY(6px)',
    eyeFlare: 'none', outerFx: 'cosmic', burstMode: 'cosmic',
    underEyeOp: 0, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0, foreheadOp: 0.38, smileLinesOp: 0.72,
    customBrows: true, browL: 'translate(-0.7px, -3.7px) rotate(-9deg)', browR: 'translate(0.7px, -3.7px) rotate(9deg)',
    customMouthIdle: true, mouthMode: 'mindblown_awe',
    topShadowOp: 0.04, cheekWarmthOp: 0.16, rimColor: '#c084fc', rimOp: 0.24, auraColor: '#9333ea', auraOp: 0.18, allowBlink: false
  },
  soul_left: {
    // Special Case 2: Hanging your Queen or walking into instant Mate-in-1 (spectral ghost atmosphere + soul floating out!)
    defaultLabel: 'Soul Left',
    ring: '#7dd3fc', glow: 'rgba(125, 211, 252, 0.66)',
    pillCls: `${PILL_BASE} border-[#7dd3fc]/65 bg-[#7dd3fc]/18 text-[#bae6fd] shadow-sm`,
    stageTx: 'translate(0px, 3.0px) rotate(-2.8deg) scale(0.98)', filter: 'saturate(0.58) brightness(1.01) contrast(1.05)', fxClass: 'fx-soul',
    eyeRig: 'blank', gazeX: 0, gazeY: 0, pupilScale: 0.55,
    upL: 'translateY(-8px)', upR: 'translateY(-8px)', loL: 'translateY(6px)', loR: 'translateY(6px)',
    eyeFlare: 'none', outerFx: 'soul', burstMode: 'soul',
    underEyeOp: 0.48, deepBagsOp: 0.34, deepCheeksOp: 0, paleMaskOp: 0.38,
    furrowOp: 0.25, foreheadOp: 0.45, smileLinesOp: 0,
    customBrows: true, browL: 'translate(-1.2px, -2.0px) rotate(-16deg)', browR: 'translate(1.2px, -2.0px) rotate(16deg)',
    customMouthIdle: true, mouthMode: 'soul_o',
    topShadowOp: 0.22, cheekWarmthOp: 0, rimColor: '#67e8f9', rimOp: 0.42, auraColor: '#38bdf8', auraOp: 0.38, allowBlink: false
  },
  crowned: {
    // Special Case 3: Delivering Checkmate or 90%+ Masterclass win (Golden Crown + ecstatic beaming victory eyes!)
    defaultLabel: 'Checkmate!',
    ring: '#fbbf24', glow: 'rgba(251, 191, 36, 0.72)',
    pillCls: `${PILL_BASE} border-[#fbbf24]/75 bg-[#fbbf24]/20 text-[#fde047] shadow-sm`,
    stageTx: 'translate(0px, -1.2px) scale(1.04)', filter: 'contrast(1.06) brightness(1.05) saturate(1.08)', fxClass: 'fx-crowned',
    eyeRig: 'joy', gazeX: 0, gazeY: 0, pupilScale: 1,
    upL: 'translateY(-6px)', upR: 'translateY(-6px)', loL: 'translateY(5px)', loR: 'translateY(5px)',
    eyeFlare: 'none', outerFx: 'crown', burstMode: 'none',
    underEyeOp: 0, deepBagsOp: 0, deepCheeksOp: 0, paleMaskOp: 0,
    furrowOp: 0, foreheadOp: 0.25, smileLinesOp: 0.95,
    customBrows: true, browL: 'translate(-0.5px, -3.6px) rotate(-8deg)', browR: 'translate(0.5px, -3.6px) rotate(8deg)',
    customMouthIdle: true, mouthMode: 'crowned_laugh',
    topShadowOp: 0, cheekWarmthOp: 0.34, rimColor: '#fbbf24', rimOp: 0.38, auraColor: '#f59e0b', auraOp: 0.24, allowBlink: false
  }
};

export function buildCoachAvatarInnerHtml(customImageDataUrl = '') {
  const imgSrc = customImageDataUrl || './assets/coach-avatar.png';
  return `
    <defs>
      <radialGradient id="coachEyeSkinGrad" cx="50%" cy="50%" r="54%">
        <stop offset="72%" stop-color="#fec3b0" stop-opacity="1" />
        <stop offset="90%" stop-color="#fcc1af" stop-opacity="0.96" />
        <stop offset="100%" stop-color="#fcc1af" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="coachMouthSkinGrad" cx="50%" cy="48%" r="54%">
        <stop offset="68%" stop-color="#f4beac" stop-opacity="1" />
        <stop offset="88%" stop-color="#f6c0ae" stop-opacity="0.95" />
        <stop offset="100%" stop-color="#f8c2b0" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="coachPaleFaceGrad" cx="50%" cy="48%" r="44%">
        <stop offset="0%" stop-color="#f8f2ef" stop-opacity="0.46" />
        <stop offset="72%" stop-color="#eee5e1" stop-opacity="0.26" />
        <stop offset="100%" stop-color="#eee5e1" stop-opacity="0" />
      </radialGradient>
      <!-- Sculpted warm-dark editorial cheek hollows (flat-vector compatible, zero horror black smudges) -->
      <linearGradient id="coachCheekShadowL" x1="0" y1="0" x2="1" y2="0.4">
        <stop offset="0%" stop-color="#6e4a3f" stop-opacity="0.56" />
        <stop offset="55%" stop-color="#8c6254" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#8c6254" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="coachCheekShadowR" x1="1" y1="0" x2="0" y2="0.4">
        <stop offset="0%" stop-color="#6e4a3f" stop-opacity="0.56" />
        <stop offset="55%" stop-color="#8c6254" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#8c6254" stop-opacity="0" />
      </linearGradient>
      <!-- Warm dark umber tired eyebags (stylized editorial, zero purple or zombie grey) -->
      <radialGradient id="coachBagGrad" cx="50%" cy="35%" r="55%">
        <stop offset="0%" stop-color="#5d3c33" stop-opacity="0.62" />
        <stop offset="60%" stop-color="#855b4e" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#855b4e" stop-opacity="0" />
      </radialGradient>
      <!-- Exact 1. Calm flat chestnut-brown iris -->
      <radialGradient id="coachIrisGrad" cx="46%" cy="42%" r="60%">
        <stop offset="0%" stop-color="#754938" />
        <stop offset="78%" stop-color="#6a3f2f" />
        <stop offset="100%" stop-color="#583324" />
      </radialGradient>
      <!-- Haunted spectral blue-teal mist wash for Soul Left background -->
      <radialGradient id="coachSoulMistGrad" cx="50%" cy="45%" r="58%">
        <stop offset="48%" stop-color="#38bdf8" stop-opacity="0" />
        <stop offset="76%" stop-color="#38bdf8" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#0ea5e9" stop-opacity="0.52" />
      </radialGradient>
      <!-- Warm fiery ambient perimeter wash for On Fire -->
      <radialGradient id="coachFireMistGrad" cx="50%" cy="55%" r="56%">
        <stop offset="52%" stop-color="#f97316" stop-opacity="0" />
        <stop offset="80%" stop-color="#ea580c" stop-opacity="0.22" />
        <stop offset="100%" stop-color="#dc2626" stop-opacity="0.46" />
      </radialGradient>

      <!-- Iconic Separate Blazing Laser Eye Gradients (Electric Cyan & Molten Gold) -->
      <radialGradient id="coachCyanSocketGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#67e8f9" stop-opacity="0.88" />
        <stop offset="42%" stop-color="#06b6d4" stop-opacity="0.44" />
        <stop offset="100%" stop-color="#0284c7" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="coachCyanCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="1" />
        <stop offset="42%" stop-color="#e0f2fe" stop-opacity="0.98" />
        <stop offset="72%" stop-color="#22d3ee" stop-opacity="0.92" />
        <stop offset="100%" stop-color="#0284c7" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="coachCyanWispL" x1="1" y1="0.55" x2="0" y2="0.1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
        <stop offset="32%" stop-color="#38bdf8" stop-opacity="0.88" />
        <stop offset="100%" stop-color="#0284c7" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="coachCyanWispR" x1="0" y1="0.55" x2="1" y2="0.1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
        <stop offset="32%" stop-color="#38bdf8" stop-opacity="0.88" />
        <stop offset="100%" stop-color="#0284c7" stop-opacity="0" />
      </linearGradient>

      <radialGradient id="coachGoldSocketGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fef08a" stop-opacity="0.88" />
        <stop offset="42%" stop-color="#f59e0b" stop-opacity="0.46" />
        <stop offset="100%" stop-color="#b45309" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="coachGoldCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="1" />
        <stop offset="42%" stop-color="#fef9c3" stop-opacity="0.98" />
        <stop offset="72%" stop-color="#fbbf24" stop-opacity="0.92" />
        <stop offset="100%" stop-color="#d97706" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="coachGoldWispL" x1="1" y1="0.55" x2="0" y2="0.1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
        <stop offset="32%" stop-color="#fbbf24" stop-opacity="0.88" />
        <stop offset="100%" stop-color="#ea580c" stop-opacity="0" />
      </linearGradient>
      <linearGradient id="coachGoldWispR" x1="0" y1="0.55" x2="1" y2="0.1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
        <stop offset="32%" stop-color="#fbbf24" stop-opacity="0.88" />
        <stop offset="100%" stop-color="#ea580c" stop-opacity="0" />
      </linearGradient>

      <filter id="coachFlareGlow" x="-80%" y="-80%" width="260%" height="260%">
        <feGaussianBlur stdDeviation="2.2" result="b1" />
        <feGaussianBlur stdDeviation="0.8" result="b2" />
        <feMerge><feMergeNode in="b1" /><feMergeNode in="b2" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <filter id="coachSoftShade" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.2" />
      </filter>
      <filter id="coachSoftBag" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="0.9" />
      </filter>
      <linearGradient id="coachTopShadow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0f172a" stop-opacity="0.62" />
        <stop offset="48%" stop-color="#1e293b" stop-opacity="0.28" />
        <stop offset="76%" stop-color="#1e293b" stop-opacity="0.06" />
        <stop offset="100%" stop-color="#000000" stop-opacity="0" />
      </linearGradient>
      <radialGradient id="coachRimGrad" cx="84%" cy="18%" r="72%">
        <stop id="coachRimStop1" offset="0%" stop-color="#38bdf8" stop-opacity="0" />
        <stop id="coachRimStop2" offset="55%" stop-color="#38bdf8" stop-opacity="0" />
        <stop id="coachRimStop3" offset="100%" stop-color="#38bdf8" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="coachMoodAura" cx="50%" cy="48%" r="56%">
        <stop id="coachAuraStop1" offset="0%" stop-color="#38bdf8" stop-opacity="0" />
        <stop id="coachAuraStop2" offset="76%" stop-color="#38bdf8" stop-opacity="0" />
        <stop id="coachAuraStop3" offset="100%" stop-color="#38bdf8" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="coachWarmCheek" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ef7467" stop-opacity="0.40" />
        <stop offset="100%" stop-color="#ef7467" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="coachLidGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fec3b0" />
        <stop offset="78%" stop-color="#fcc1af" />
        <stop offset="100%" stop-color="#efa996" />
      </linearGradient>

      <!-- Exact 1:1 Chill-portrait sleek flat-vector eye apertures -->
      <clipPath id="coachEyeClipL">
        <path d="M75.0 80.3 Q83.2 74.2 91.0 80.3 Q83.2 81.0 75.0 80.3 Z" />
      </clipPath>
      <clipPath id="coachEyeClipR">
        <path d="M109.0 80.3 Q116.8 74.2 125.0 80.3 Q116.8 81.0 109.0 80.3 Z" />
      </clipPath>
      <!-- Chill-faithful gently widened eye apertures (Shocked & Unhinged — same warm vector style!) -->
      <clipPath id="coachWideClipL">
        <path d="M75.0 80.3 Q83.2 73.1 91.0 80.3 Q83.2 82.6 75.0 80.3 Z" />
      </clipPath>
      <clipPath id="coachWideClipR">
        <path d="M109.0 80.3 Q116.8 73.1 125.0 80.3 Q116.8 82.6 109.0 80.3 Z" />
      </clipPath>
      <!-- Slightly more open surprised-awe eye apertures (Mind Blown — same iris size, extra sclera!) -->
      <clipPath id="coachAweClipL">
        <path d="M74.6 80.1 Q83.2 71.7 91.2 80.1 Q83.2 83.6 74.6 80.1 Z" />
      </clipPath>
      <clipPath id="coachAweClipR">
        <path d="M108.8 80.1 Q116.8 71.7 125.4 80.1 Q116.8 83.6 108.8 80.1 Z" />
      </clipPath>
    </defs>

    <g id="coachBreathWrap">
      <g id="coachStage">
        <image id="coachBaseImage" href="${imgSrc}" x="0" y="0" width="200" height="200" preserveAspectRatio="xMidYMid slice" />

        <!-- Subtle pale complexion wash (Losing It) -->
        <ellipse id="coachPaleMask" cx="100" cy="95" rx="44" ry="50" fill="url(#coachPaleFaceGrad)" opacity="0" />

        <!-- Editorial sculpted gaunt cheek shadows (warm-dark umber, clean vector feel, NOT horror black!) -->
        <g id="coachDeepCheeks" opacity="0">
          <g filter="url(#coachSoftShade)">
            <path d="M64.5 96 C69 99, 77 101, 80 106.5 C78.5 113.5, 74.5 119.5, 70 122.5 C66 116, 64 106, 64.5 96 Z" fill="url(#coachCheekShadowL)" />
            <path d="M135.5 96 C131 99, 123 101, 120 106.5 C121.5 113.5, 125.5 119.5, 130 122.5 C134 116, 136 106, 135.5 96 Z" fill="url(#coachCheekShadowR)" />
          </g>
          <path d="M68.2 100.5 Q74.5 107.2 72.5 117.5" stroke="#7c564a" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0.45" />
          <path d="M131.8 100.5 Q125.5 107.2 127.5 117.5" stroke="#7c564a" stroke-width="1.2" fill="none" stroke-linecap="round" opacity="0.45" />
        </g>

        <!-- Warm cheek blush (approving / impressed / tilted) -->
        <g id="coachCheekWarmth" opacity="0">
          <ellipse cx="74" cy="96" rx="14" ry="8.5" fill="url(#coachWarmCheek)" />
          <ellipse cx="126" cy="96" rx="14" ry="8.5" fill="url(#coachWarmCheek)" />
        </g>

        <!-- Subtle nasolabial cheek smile creases matching base portrait coral -->
        <g id="coachSmileLines" opacity="0" stroke="#ea9f8f" stroke-width="1.35" fill="none" stroke-linecap="round">
          <path d="M72.5 96.5 Q69.5 104.5 73.5 112" />
          <path d="M127.5 96.5 Q130.5 104.5 126.5 112" />
        </g>

        <!-- Subtle under-eye shading -->
        <g id="coachUnderEyeShadow" opacity="0">
          <path d="M75.0 83.4 Q83.2 85.8 91.0 83.2" stroke="#b67d6f" stroke-width="1.65" fill="none" stroke-linecap="round" opacity="0.58" />
          <path d="M109.0 83.2 Q116.8 85.8 125.0 83.4" stroke="#b67d6f" stroke-width="1.65" fill="none" stroke-linecap="round" opacity="0.58" />
        </g>

        <!-- Stylized dark-umber tired eyebags (clean editorial look — NOT zombie/horror!) -->
        <g id="coachDeepBags" opacity="0">
          <g filter="url(#coachSoftBag)">
            <ellipse cx="83.0" cy="84.6" rx="9.8" ry="3.6" fill="url(#coachBagGrad)" />
            <ellipse cx="117.0" cy="84.6" rx="9.8" ry="3.6" fill="url(#coachBagGrad)" />
          </g>
          <path d="M75.5 84.4 Q83.2 88.4 90.5 84.2" stroke="#6c493e" stroke-width="1.3" fill="none" stroke-linecap="round" opacity="0.68" />
          <path d="M109.5 84.2 Q116.8 88.4 124.5 84.4" stroke="#6c493e" stroke-width="1.3" fill="none" stroke-linecap="round" opacity="0.68" />
        </g>

        <!-- 1:1 Flat-Vector Chill-Matched Eye Rig (exact #6f4434 iris, #774f3f lash, zero harsh black!) -->
        <g id="coachEyesRig" opacity="0">
          <ellipse cx="83.0" cy="78.4" rx="10.6" ry="4.5" fill="url(#coachEyeSkinGrad)" />
          <ellipse cx="117.0" cy="78.4" rx="10.6" ry="4.5" fill="url(#coachEyeSkinGrad)" />

          <!-- Left Eye -->
          <g clip-path="url(#coachEyeClipL)">
            <rect x="74" y="73" width="18" height="10" fill="#fefdfd" />
            <g id="coachIrisL" style="transform-origin: 83.2px 78.4px;">
              <circle cx="83.2" cy="78.5" r="4.1" fill="url(#coachIrisGrad)" />
              <circle id="coachPupilL" cx="83.2" cy="78.5" r="1.45" fill="#4f2c1e" opacity="0.55" />
              <circle cx="85.1" cy="78.2" r="1.15" fill="#ffffff" />
            </g>
            <g id="coachUpperLidL" style="transform-origin: 83.2px 74px; transform: translateY(-6px);">
              <rect x="73" y="69" width="20" height="11" fill="url(#coachLidGrad)" />
              <path d="M74.5 79.8 Q83.2 80.4 91.5 79.8" stroke="#774f3f" stroke-width="1.45" fill="none" />
            </g>
            <g id="coachLowerLidL" style="transform-origin: 83.2px 81px; transform: translateY(5px);">
              <rect x="73" y="78" width="20" height="7" fill="#fcc1af" />
              <path d="M74.5 78.2 Q83.2 77.6 91.5 78.2" stroke="#efa996" stroke-width="0.9" fill="none" />
            </g>
          </g>
          <path d="M75.0 80.2 Q83.2 74.4 91.0 80.1" stroke="#774f3f" stroke-width="1.5" fill="none" stroke-linecap="round" />
          <path d="M76.5 82.6 Q83.2 83.5 89.6 82.4" stroke="#efa996" stroke-width="0.9" fill="none" stroke-linecap="round" opacity="0.72" />

          <!-- Right Eye -->
          <g clip-path="url(#coachEyeClipR)">
            <rect x="108" y="73" width="18" height="10" fill="#fefdfd" />
            <g id="coachIrisR" style="transform-origin: 116.8px 78.4px;">
              <circle cx="116.8" cy="78.5" r="4.1" fill="url(#coachIrisGrad)" />
              <circle id="coachPupilR" cx="116.8" cy="78.5" r="1.45" fill="#4f2c1e" opacity="0.55" />
              <circle cx="118.7" cy="78.2" r="1.15" fill="#ffffff" />
            </g>
            <g id="coachUpperLidR" style="transform-origin: 116.8px 74px; transform: translateY(-6px);">
              <rect x="107" y="69" width="20" height="11" fill="url(#coachLidGrad)" />
              <path d="M108.5 79.8 Q116.8 80.4 125.5 79.8" stroke="#774f3f" stroke-width="1.45" fill="none" />
            </g>
            <g id="coachLowerLidR" style="transform-origin: 116.8px 81px; transform: translateY(5px);">
              <rect x="107" y="78" width="20" height="7" fill="#fcc1af" />
              <path d="M108.5 78.2 Q116.8 77.6 125.5 78.2" stroke="#efa996" stroke-width="0.9" fill="none" />
            </g>
          </g>
          <path d="M109.0 80.1 Q116.8 74.4 125.0 80.2" stroke="#774f3f" stroke-width="1.5" fill="none" stroke-linecap="round" />
          <path d="M110.4 82.4 Q116.8 83.5 123.5 82.6" stroke="#efa996" stroke-width="0.9" fill="none" stroke-linecap="round" opacity="0.72" />
        </g>

        <!-- Chill-Faithful Flat-Vector Wide Eyes (Shocked & Unhinged — same #6f4434 warm style!) -->
        <g id="coachWideEyesRig" opacity="0">
          <ellipse cx="83.0" cy="78.4" rx="10.8" ry="5.8" fill="url(#coachEyeSkinGrad)" />
          <ellipse cx="117.0" cy="78.4" rx="10.8" ry="5.8" fill="url(#coachEyeSkinGrad)" />
          <g clip-path="url(#coachWideClipL)">
            <rect x="73" y="71" width="20" height="14" fill="#fefdfd" />
            <circle cx="83.2" cy="78.5" r="3.4" fill="url(#coachIrisGrad)" />
            <circle id="coachWidePupilL" cx="83.2" cy="78.5" r="1.35" fill="#3a1f15" />
            <circle cx="84.5" cy="77.6" r="1.05" fill="#ffffff" />
          </g>
          <path d="M75.0 80.2 Q83.2 73.2 91.0 80.2" stroke="#774f3f" stroke-width="1.5" fill="none" stroke-linecap="round" />
          <path d="M76.0 80.6 Q83.2 82.5 90.0 80.6" stroke="#e5a290" stroke-width="0.9" fill="none" stroke-linecap="round" opacity="0.72" />

          <g clip-path="url(#coachWideClipR)">
            <rect x="107" y="71" width="20" height="14" fill="#fefdfd" />
            <circle cx="116.8" cy="78.5" r="3.4" fill="url(#coachIrisGrad)" />
            <circle id="coachWidePupilR" cx="116.8" cy="78.5" r="1.35" fill="#3a1f15" />
            <circle cx="118.1" cy="77.6" r="1.05" fill="#ffffff" />
          </g>
          <path d="M109.0 80.2 Q116.8 73.2 125.0 80.2" stroke="#774f3f" stroke-width="1.5" fill="none" stroke-linecap="round" />
          <path d="M110.0 80.6 Q116.8 82.5 124.0 80.6" stroke="#e5a290" stroke-width="0.9" fill="none" stroke-linecap="round" opacity="0.72" />
        </g>

        <!-- Special Case 1: 1. Calm-Faithful Sparkling Awe Eyes (Mind Blown — slightly more open, same iris/pupil size!) -->
        <g id="coachStarryEyesRig" opacity="0">
          <ellipse cx="83.0" cy="78.2" rx="11.0" ry="6.2" fill="url(#coachEyeSkinGrad)" />
          <ellipse cx="117.0" cy="78.2" rx="11.0" ry="6.2" fill="url(#coachEyeSkinGrad)" />
          <g clip-path="url(#coachAweClipL)">
            <rect x="73" y="70" width="20" height="16" fill="#fefdfd" />
            <circle cx="83.2" cy="78.4" r="3.9" fill="url(#coachIrisGrad)" />
            <circle cx="83.2" cy="78.4" r="1.5" fill="#3f2116" opacity="0.65" />
            <path class="coach-eye-star" style="transform-origin: 84.4px 77.4px;" d="M84.4 75.0 L85.1 76.8 L86.9 77.4 L85.1 78.0 L84.4 79.8 L83.7 78.0 L81.9 77.4 L83.7 76.8 Z" fill="#ffffff" />
            <circle cx="81.6" cy="79.8" r="0.85" fill="#e0f2fe" />
          </g>
          <path d="M74.6 80.1 Q83.2 71.8 91.2 80.1" stroke="#774f3f" stroke-width="1.5" fill="none" stroke-linecap="round" />
          <path d="M75.8 80.6 Q83.2 83.5 90.2 80.6" stroke="#e5a290" stroke-width="0.9" fill="none" stroke-linecap="round" opacity="0.72" />
          <g clip-path="url(#coachAweClipR)">
            <rect x="107" y="70" width="20" height="16" fill="#fefdfd" />
            <circle cx="116.8" cy="78.4" r="3.9" fill="url(#coachIrisGrad)" />
            <circle cx="116.8" cy="78.4" r="1.5" fill="#3f2116" opacity="0.65" />
            <path class="coach-eye-star" style="transform-origin: 118.0px 77.4px;" d="M118.0 75.0 L118.7 76.8 L120.5 77.4 L118.7 78.0 L118.0 79.8 L117.3 78.0 L115.5 77.4 L117.3 76.8 Z" fill="#ffffff" />
            <circle cx="115.2" cy="79.8" r="0.85" fill="#e0f2fe" />
          </g>
          <path d="M108.8 80.1 Q116.8 71.8 125.4 80.1" stroke="#774f3f" stroke-width="1.5" fill="none" stroke-linecap="round" />
          <path d="M109.8 80.6 Q116.8 83.5 124.2 80.6" stroke="#e5a290" stroke-width="0.9" fill="none" stroke-linecap="round" opacity="0.72" />
        </g>

        <!-- Special Case 2: Blank Comedic Stunned Dot Eyes (Soul Left) -->
        <g id="coachBlankEyesRig" opacity="0">
          <ellipse cx="83.0" cy="78.4" rx="10.8" ry="5.8" fill="url(#coachEyeSkinGrad)" />
          <ellipse cx="117.0" cy="78.4" rx="10.8" ry="5.8" fill="url(#coachEyeSkinGrad)" />
          <g clip-path="url(#coachWideClipL)">
            <rect x="73" y="71" width="20" height="14" fill="#fefdfd" />
            <circle cx="83.2" cy="78.6" r="1.45" fill="#4e2e20" />
          </g>
          <path d="M75.0 80.2 Q83.2 73.4 91.0 80.2" stroke="#774f3f" stroke-width="1.45" fill="none" stroke-linecap="round" />
          <path d="M76.0 80.6 Q83.2 82.4 90.0 80.6" stroke="#d99a89" stroke-width="0.9" fill="none" stroke-linecap="round" opacity="0.72" />
          <g clip-path="url(#coachWideClipR)">
            <rect x="107" y="71" width="20" height="14" fill="#fefdfd" />
            <circle cx="116.8" cy="78.6" r="1.45" fill="#4e2e20" />
          </g>
          <path d="M109.0 80.2 Q116.8 73.4 125.0 80.2" stroke="#774f3f" stroke-width="1.45" fill="none" stroke-linecap="round" />
          <path d="M110.0 80.6 Q116.8 82.4 124.0 80.6" stroke="#d99a89" stroke-width="0.9" fill="none" stroke-linecap="round" opacity="0.72" />
        </g>

        <!-- Special Case 3: Joyful Beaming Victory Eyes (Crowned) -->
        <g id="coachJoyEyesRig" opacity="0">
          <ellipse cx="83.0" cy="78.4" rx="10.8" ry="4.8" fill="url(#coachEyeSkinGrad)" />
          <ellipse cx="117.0" cy="78.4" rx="10.8" ry="4.8" fill="url(#coachEyeSkinGrad)" />
          <path d="M75.4 80.4 Q83.2 74.0 90.6 80.4" stroke="#6f4434" stroke-width="2.5" fill="none" stroke-linecap="round" />
          <path d="M76.8 82.6 Q83.2 81.2 89.4 82.6" stroke="#efa996" stroke-width="1.05" fill="none" stroke-linecap="round" opacity="0.80" />
          <path d="M109.4 80.4 Q116.8 74.0 124.6 80.4" stroke="#6f4434" stroke-width="2.5" fill="none" stroke-linecap="round" />
          <path d="M110.6 82.6 Q116.8 81.2 123.2 82.6" stroke="#efa996" stroke-width="1.05" fill="none" stroke-linecap="round" opacity="0.80" />
        </g>

        <!-- Natural eye blink lids (pinned strictly at real eye top y=74.5 with CSS scaleY!) -->
        <g id="coachLidL" style="transform: scaleY(0);">
          <rect x="74" y="74.5" width="18" height="7.5" rx="3.4" fill="url(#coachLidGrad)" />
          <path d="M75.2 81.2 Q83.2 82.6 91.0 81.2" stroke="#774f3f" stroke-width="1.35" fill="none" stroke-linecap="round" opacity="0.80" />
        </g>
        <g id="coachLidR" style="transform: scaleY(0);">
          <rect x="108" y="74.5" width="18" height="7.5" rx="3.4" fill="url(#coachLidGrad)" />
          <path d="M109.0 81.2 Q116.8 82.6 124.8 81.2" stroke="#774f3f" stroke-width="1.35" fill="none" stroke-linecap="round" opacity="0.80" />
        </g>

        <!-- Soft flat-vector brow furrow & forehead creases -->
        <g id="coachFurrow" opacity="0" stroke="#e29482" stroke-width="1.5" fill="none" stroke-linecap="round">
          <path d="M97.4 69.5 L98.0 74.8" />
          <path d="M102.6 69.5 L102.0 74.8" />
        </g>
        <g id="coachForeheadLines" opacity="0" stroke="#e89f8e" stroke-width="1.15" fill="none" stroke-linecap="round">
          <path d="M84 62.0 Q100 60.0 116 62.0" opacity="0.72" />
          <path d="M88 64.8 Q100 63.2 112 64.8" opacity="0.52" />
        </g>

        <!-- Sculpted Flat-Vector Angular Eyebrows matching 1. Calm's exact #6f4434 polygon geometry! -->
        <g id="coachBrowsCustom" opacity="0">
          <ellipse cx="79.5" cy="71.0" rx="13.0" ry="3.5" fill="url(#coachEyeSkinGrad)" />
          <ellipse cx="120.5" cy="71.0" rx="13.0" ry="3.5" fill="url(#coachEyeSkinGrad)" />
          <path id="coachBrowOverlayL" d="M68.2 74.2 L72.4 69.4 Q79.2 68.0 87.2 69.4 L91.0 72.8 L88.4 73.6 Q79.2 72.6 70.6 74.4 Z" fill="#6f4434" style="transform-origin: 80px 71.2px;" />
          <path id="coachBrowOverlayR" d="M131.8 74.2 L127.6 69.4 Q120.8 68.0 112.8 69.4 L109.0 72.8 L111.6 73.6 Q120.8 72.6 129.4 74.4 Z" fill="#6f4434" style="transform-origin: 120px 71.2px;" />
        </g>

        <!-- Native Flat-Vector Mouth matching 1. Calm's exact warm coral #e47f72 / #f9af9d palette! -->
        <g id="coachMouthCustom" opacity="0">
          <ellipse cx="100" cy="114.4" rx="26.5" ry="12.5" fill="url(#coachMouthSkinGrad)" />
          <path id="coachMouthFill" d="M84 111 Q100 120 116 111 Q100 113 84 111 Z" fill="#9c453f" opacity="0" />
          <path id="coachTeeth" d="M87 111.2 Q100 113.8 113 111.2 L112 114.6 Q100 116.4 88 114.6 Z" fill="#ffffff" opacity="0" />
          <path id="coachMouthHighlight" d="M91 118.2 Q100 120.8 109 118.2" stroke="#f9af9d" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0" />
          <path id="coachMouthLine" d="M83 112 Q100 118 117 112" stroke="#e47f72" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round" />
        </g>

        <!-- Subtle cinematic portrait lighting -->
        <rect id="coachTopShadowRect" x="0" y="0" width="200" height="126" fill="url(#coachTopShadow)" opacity="0" />
        <rect id="coachRimLightRect" x="0" y="0" width="200" height="200" fill="url(#coachRimGrad)" opacity="0" />

        <!-- Inner atmospheric perimeter FX (clear face center, framing edges cleanly!) -->
        <g id="coachBurstCyan" class="coach-burst-rays hidden" opacity="0.78" filter="url(#coachFlareGlow)">
          <g stroke="#38bdf8" stroke-width="2.1" stroke-linecap="round">
            <line x1="100" y1="0" x2="100" y2="18" />
            <line x1="138" y1="5" x2="131" y2="22" />
            <line x1="170" y1="22" x2="156" y2="37" />
            <line x1="194" y1="58" x2="173" y2="68" />
            <line x1="198" y1="102" x2="178" y2="101" />
            <line x1="192" y1="142" x2="174" y2="134" />
            <line x1="62" y1="5" x2="69" y2="22" />
            <line x1="30" y1="22" x2="44" y2="37" />
            <line x1="6" y1="58" x2="27" y2="68" />
            <line x1="2" y1="102" x2="22" y2="101" />
            <line x1="8" y1="142" x2="26" y2="134" />
          </g>
          <g stroke="#e0f2fe" stroke-width="1.2" stroke-linecap="round" opacity="0.9">
            <line x1="154" y1="12" x2="146" y2="26" />
            <line x1="46" y1="12" x2="54" y2="26" />
            <line x1="186" y1="38" x2="170" y2="49" />
            <line x1="14" y1="38" x2="30" y2="49" />
          </g>
        </g>
        <g id="coachBurstFire" class="hidden">
          <rect width="200" height="200" fill="url(#coachFireMistGrad)" />
          <g filter="url(#coachFlareGlow)" opacity="0.88">
            <circle class="coach-spark-a" cx="24" cy="136" r="2.2" fill="#fde047" />
            <circle class="coach-spark-b" cx="176" cy="132" r="2.2" fill="#fb923c" />
            <circle class="coach-spark-c" cx="32" cy="72" r="1.8" fill="#fef08a" />
            <circle class="coach-spark-a" cx="170" cy="68" r="1.9" fill="#fde047" />
            <circle class="coach-spark-b" cx="18" cy="102" r="1.6" fill="#f97316" />
            <circle class="coach-spark-c" cx="182" cy="98" r="1.6" fill="#fbbf24" />
          </g>
        </g>
        <g id="coachBurstCosmic" class="coach-burst-rays hidden" opacity="0.84" filter="url(#coachFlareGlow)">
          <g stroke="#e879f9" stroke-width="2.2" stroke-linecap="round">
            <line x1="100" y1="0" x2="100" y2="17" />
            <line x1="158" y1="12" x2="146" y2="30" />
            <line x1="194" y1="54" x2="174" y2="66" />
            <line x1="196" y1="112" x2="176" y2="108" />
            <line x1="42" y1="12" x2="54" y2="30" />
            <line x1="6" y1="54" x2="26" y2="66" />
            <line x1="4" y1="112" x2="24" y2="108" />
          </g>
          <g stroke="#38bdf8" stroke-width="1.6" stroke-linecap="round" opacity="0.92">
            <line x1="130" y1="4" x2="124" y2="20" />
            <line x1="180" y1="30" x2="164" y2="44" />
            <line x1="198" y1="84" x2="180" y2="86" />
            <line x1="70" y1="4" x2="76" y2="20" />
            <line x1="20" y1="30" x2="36" y2="44" />
            <line x1="2" y1="84" x2="20" y2="86" />
          </g>
          <path d="M26 42 L27.6 46 L31.6 47.6 L27.6 49.2 L26 53.2 L24.4 49.2 L20.4 47.6 L24.4 46 Z" fill="#fef08a" />
          <path d="M174 42 L175.6 46 L179.6 47.6 L175.6 49.2 L174 53.2 L172.4 49.2 L168.4 47.6 L172.4 46 Z" fill="#67e8f9" />
          <circle cx="38" cy="22" r="1.6" fill="#f0abfc" />
          <circle cx="164" cy="22" r="1.6" fill="#ffffff" />
        </g>
        <g id="coachBurstSoul" class="hidden">
          <!-- Haunted spectral mist framing the dark background so Soul Left is immediately distinguishable -->
          <rect width="200" height="200" fill="url(#coachSoulMistGrad)" />
          <g opacity="0.52" filter="url(#coachSoftShade)">
            <path d="M24 148 Q16 112 28 76 Q36 52 24 28" stroke="#7dd3fc" stroke-width="5.5" fill="none" stroke-linecap="round" />
            <path d="M176 148 Q184 112 172 76 Q164 52 176 28" stroke="#7dd3fc" stroke-width="5.5" fill="none" stroke-linecap="round" />
            <path d="M56 30 Q72 16 100 14 Q128 16 144 30" stroke="#bae6fd" stroke-width="4.5" fill="none" stroke-linecap="round" opacity="0.72" />
          </g>
          <g fill="#e0f2fe" opacity="0.82">
            <circle class="coach-spark-a" cx="26" cy="96" r="2.2" />
            <circle class="coach-spark-b" cx="174" cy="92" r="2.0" />
            <circle class="coach-spark-c" cx="38" cy="48" r="1.7" fill="#7dd3fc" />
            <circle class="coach-spark-a" cx="162" cy="48" r="1.7" fill="#7dd3fc" />
          </g>
        </g>

        <!-- ICONIC SEPARATE BLAZING LASER EYES: Electric Cyan (Zero visor bar — clean gap over nose bridge!) -->
        <g id="coachEyeFlaresCyan" class="hidden">
          <!-- 1. Focused per-eye socket illumination -->
          <ellipse cx="83.2" cy="78.4" rx="12" ry="8" fill="url(#coachCyanSocketGlow)" />
          <ellipse cx="116.8" cy="78.4" rx="12" ry="8" fill="url(#coachCyanSocketGlow)" />
          <!-- 2. Sleek upward-sweeping electric flame trails from outer eye corners ONLY -->
          <g class="coach-energy-wisp" filter="url(#coachFlareGlow)">
            <path d="M80 78.4 Q64 76.2 44 61.0 Q58 75.5 76 79.8 Z" fill="url(#coachCyanWispL)" />
            <path d="M77 77.5 Q62 71.2 51 54.0 Q63 68.5 76 78.0 Z" fill="url(#coachCyanWispL)" opacity="0.80" />
            <path d="M120 78.4 Q136 76.2 156 61.0 Q142 75.5 124 79.8 Z" fill="url(#coachCyanWispR)" />
            <path d="M123 77.5 Q138 71.2 149 54.0 Q137 68.5 124 78.0 Z" fill="url(#coachCyanWispR)" opacity="0.80" />
          </g>
          <!-- 3. Separate blazing diamond-iris cores (cleanly separated at nose bridge!) -->
          <g filter="url(#coachFlareGlow)">
            <circle class="coach-iris-glow" cx="83.2" cy="78.4" r="4.6" fill="url(#coachCyanCore)" />
            <circle class="coach-iris-glow" cx="116.8" cy="78.4" r="4.6" fill="url(#coachCyanCore)" />
            <circle cx="83.2" cy="78.4" r="2.2" fill="#ffffff" />
            <circle cx="116.8" cy="78.4" r="2.2" fill="#ffffff" />
          </g>
          <!-- 4. Iconic crisp 4-point optical lens-flare stars (distinct per eye, tapering cleanly before nose bridge!) -->
          <g filter="url(#coachFlareGlow)">
            <g class="coach-eye-flare" style="transform-origin: 83.2px 78.4px;">
              <path d="M32 78.4 L83.2 77.0 L96.5 78.4 L83.2 79.8 Z" fill="#22d3ee" opacity="0.96" />
              <path d="M48 78.4 L83.2 77.6 L94.0 78.4 L83.2 79.2 Z" fill="#ffffff" />
            </g>
            <g class="coach-eye-flare" style="transform-origin: 116.8px 78.4px;">
              <path d="M103.5 78.4 L116.8 77.0 L168 78.4 L116.8 79.8 Z" fill="#22d3ee" opacity="0.96" />
              <path d="M106.0 78.4 L116.8 77.6 L152 78.4 L116.8 79.2 Z" fill="#ffffff" />
            </g>
            <g class="coach-eye-star" style="transform-origin: 83.2px 78.4px;">
              <path d="M83.2 61.5 L84.4 78.4 L83.2 95.3 L82.0 78.4 Z" fill="#ffffff" opacity="0.95" />
              <path d="M73.5 68.8 L83.2 77.4 L92.9 88.0 L83.2 79.4 Z" fill="#67e8f9" opacity="0.88" />
              <path d="M92.9 68.8 L83.2 77.4 L73.5 88.0 L83.2 79.4 Z" fill="#67e8f9" opacity="0.88" />
            </g>
            <g class="coach-eye-star" style="transform-origin: 116.8px 78.4px;">
              <path d="M116.8 61.5 L118.0 78.4 L116.8 95.3 L115.6 78.4 Z" fill="#ffffff" opacity="0.95" />
              <path d="M107.1 68.8 L116.8 77.4 L126.5 88.0 L116.8 79.4 Z" fill="#67e8f9" opacity="0.88" />
              <path d="M126.5 68.8 L116.8 77.4 L107.1 88.0 L116.8 79.4 Z" fill="#67e8f9" opacity="0.88" />
            </g>
          </g>
          <!-- 5. Crisp floating diamond starlight sparks -->
          <g fill="#e0f2fe" filter="url(#coachFlareGlow)">
            <path class="coach-spark-a" d="M52 60 L53.4 63.2 L56.6 64.6 L53.4 66.0 L52 69.2 L50.6 66.0 L47.4 64.6 L50.6 63.2 Z" />
            <path class="coach-spark-b" d="M148 59 L149.4 62.2 L152.6 63.6 L149.4 65.0 L148 68.2 L146.6 65.0 L143.4 63.6 L146.6 62.2 Z" />
            <path class="coach-spark-c" d="M64 52 L65.0 54.0 L67.0 55.0 L65.0 56.0 L64 58.0 L63.0 56.0 L61.0 55.0 L63.0 54.0 Z" fill="#67e8f9" />
            <path class="coach-spark-a" d="M136 51 L137.0 53.0 L139.0 54.0 L137.0 55.0 L136 57.0 L135.0 55.0 L133.0 54.0 L135.0 53.0 Z" fill="#67e8f9" />
            <circle class="coach-spark-b" cx="44" cy="74" r="1.4" fill="#38bdf8" />
            <circle class="coach-spark-c" cx="156" cy="73" r="1.4" fill="#38bdf8" />
          </g>
        </g>

        <!-- ICONIC SEPARATE BLAZING LASER EYES: Molten Gold (Zero visor bar — clean gap over nose bridge!) -->
        <g id="coachEyeFlaresGold" class="hidden">
          <ellipse cx="83.2" cy="78.4" rx="12" ry="8" fill="url(#coachGoldSocketGlow)" />
          <ellipse cx="116.8" cy="78.4" rx="12" ry="8" fill="url(#coachGoldSocketGlow)" />
          <g class="coach-energy-wisp" filter="url(#coachFlareGlow)">
            <path d="M80 78.4 Q64 76.0 43 60.0 Q58 75.5 76 79.8 Z" fill="url(#coachGoldWispL)" />
            <path d="M77 77.5 Q62 71.0 50 53.0 Q63 68.5 76 78.0 Z" fill="url(#coachGoldWispL)" opacity="0.82" />
            <path d="M120 78.4 Q136 76.0 157 60.0 Q142 75.5 124 79.8 Z" fill="url(#coachGoldWispR)" />
            <path d="M123 77.5 Q138 71.0 150 53.0 Q137 68.5 124 78.0 Z" fill="url(#coachGoldWispR)" opacity="0.82" />
          </g>
          <g filter="url(#coachFlareGlow)">
            <circle class="coach-iris-glow" cx="83.2" cy="78.4" r="4.6" fill="url(#coachGoldCore)" />
            <circle class="coach-iris-glow" cx="116.8" cy="78.4" r="4.6" fill="url(#coachGoldCore)" />
            <circle cx="83.2" cy="78.4" r="2.2" fill="#ffffff" />
            <circle cx="116.8" cy="78.4" r="2.2" fill="#ffffff" />
          </g>
          <g filter="url(#coachFlareGlow)">
            <g class="coach-eye-flare" style="transform-origin: 83.2px 78.4px;">
              <path d="M32 78.4 L83.2 77.0 L96.5 78.4 L83.2 79.8 Z" fill="#f59e0b" opacity="0.96" />
              <path d="M48 78.4 L83.2 77.6 L94.0 78.4 L83.2 79.2 Z" fill="#fef9c3" />
            </g>
            <g class="coach-eye-flare" style="transform-origin: 116.8px 78.4px;">
              <path d="M103.5 78.4 L116.8 77.0 L168 78.4 L116.8 79.8 Z" fill="#f59e0b" opacity="0.96" />
              <path d="M106.0 78.4 L116.8 77.6 L152 78.4 L116.8 79.2 Z" fill="#fef9c3" />
            </g>
            <g class="coach-eye-star" style="transform-origin: 83.2px 78.4px;">
              <path d="M83.2 61.5 L84.4 78.4 L83.2 95.3 L82.0 78.4 Z" fill="#fef9c3" opacity="0.95" />
              <path d="M73.5 68.8 L83.2 77.4 L92.9 88.0 L83.2 79.4 Z" fill="#fcd34d" opacity="0.88" />
              <path d="M92.9 68.8 L83.2 77.4 L73.5 88.0 L83.2 79.4 Z" fill="#fcd34d" opacity="0.88" />
            </g>
            <g class="coach-eye-star" style="transform-origin: 116.8px 78.4px;">
              <path d="M116.8 61.5 L118.0 78.4 L116.8 95.3 L115.6 78.4 Z" fill="#fef9c3" opacity="0.95" />
              <path d="M107.1 68.8 L116.8 77.4 L126.5 88.0 L116.8 79.4 Z" fill="#fcd34d" opacity="0.88" />
              <path d="M126.5 68.8 L116.8 77.4 L107.1 88.0 L116.8 79.4 Z" fill="#fcd34d" opacity="0.88" />
            </g>
          </g>
          <g fill="#fef08a" filter="url(#coachFlareGlow)">
            <path class="coach-spark-a" d="M52 60 L53.4 63.2 L56.6 64.6 L53.4 66.0 L52 69.2 L50.6 66.0 L47.4 64.6 L50.6 63.2 Z" />
            <path class="coach-spark-b" d="M148 59 L149.4 62.2 L152.6 63.6 L149.4 65.0 L148 68.2 L146.6 65.0 L143.4 63.6 L146.6 62.2 Z" />
            <path class="coach-spark-c" d="M64 52 L65.0 54.0 L67.0 55.0 L65.0 56.0 L64 58.0 L63.0 56.0 L61.0 55.0 L63.0 54.0 Z" fill="#fbbf24" />
            <path class="coach-spark-a" d="M136 51 L137.0 53.0 L139.0 54.0 L137.0 55.0 L136 57.0 L135.0 55.0 L133.0 54.0 L135.0 53.0 Z" fill="#fbbf24" />
            <circle class="coach-spark-b" cx="44" cy="74" r="1.4" fill="#f59e0b" />
            <circle class="coach-spark-c" cx="156" cy="73" r="1.4" fill="#f59e0b" />
          </g>
        </g>

        <rect class="coach-aura-pulse" width="200" height="200" fill="url(#coachMoodAura)" />
      </g>
    </g>`;
}

// Outer perimeter ring SVG (viewBox 0 0 260 260, circle rim at r=97 centered at 130,130)
export function buildCoachOuterFxHtml() {
  return `
    <defs>
      <linearGradient id="coachFireOuterG" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#b91c1c" />
        <stop offset="32%" stop-color="#ea580c" />
        <stop offset="72%" stop-color="#f97316" />
        <stop offset="100%" stop-color="#fbbf24" />
      </linearGradient>
      <linearGradient id="coachFireInnerG" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" stop-color="#f97316" />
        <stop offset="48%" stop-color="#fbbf24" />
        <stop offset="86%" stop-color="#fef08a" />
        <stop offset="100%" stop-color="#ffffff" />
      </linearGradient>
      <linearGradient id="coachCosmicRingG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e879f9" />
        <stop offset="50%" stop-color="#a855f7" />
        <stop offset="100%" stop-color="#38bdf8" />
      </linearGradient>
      <linearGradient id="coachCrownGoldG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#fef08a" />
        <stop offset="52%" stop-color="#fbbf24" />
        <stop offset="100%" stop-color="#d97706" />
      </linearGradient>
      <radialGradient id="coachSoulAuraG" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stop-color="#bae6fd" stop-opacity="0.72" />
        <stop offset="58%" stop-color="#38bdf8" stop-opacity="0.28" />
        <stop offset="100%" stop-color="#0284c7" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="coachSoulWispG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98" />
        <stop offset="62%" stop-color="#e0f2fe" stop-opacity="0.92" />
        <stop offset="100%" stop-color="#7dd3fc" stop-opacity="0.24" />
      </linearGradient>
      <filter id="coachOuterGlow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="2.5" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <!-- Keeps orbital rings strictly outside the portrait circle so nothing ever crosses his face -->
      <mask id="coachOuterOnlyMask">
        <rect x="0" y="0" width="260" height="260" fill="#ffffff" />
        <circle cx="130" cy="130" r="98" fill="#000000" />
      </mask>
    </defs>

    <!-- 1. ON FIRE: Seamless, tightly-knit, silky-smooth 360-degree blazing fire border hugging the circle -->
    <g id="coachOuterFire" class="hidden" filter="url(#coachOuterGlow)">
      <!-- Soft radiant outer heat bloom -->
      <circle cx="130" cy="130" r="100.5" fill="none" stroke="#ea580c" stroke-width="8" opacity="0.38" />
      <!-- Masked strictly outside r=96 so flames hug the circle edge cleanly without encroaching inside -->
      <g mask="url(#coachOuterOnlyMask)">
        <!-- Layer A: Continuous, gap-free overlapping crimson-to-orange flame collar wrapping all 360 degrees -->
        <path class="coach-flame-a" fill="url(#coachFireOuterG)" d="
          M 130 8
          C 134 19, 141 24, 148 14
          C 150 26, 159 31, 169 24
          C 169 36, 178 42, 189 39
          C 186 50, 194 58, 206 58
          C 201 69, 207 79, 220 82
          C 213 92, 217 104, 230 109
          C 221 118, 223 130, 235 137
          C 224 144, 224 156, 233 165
          C 221 170, 219 181, 224 191
          C 212 193, 207 202, 208 212
          C 197 211, 190 218, 187 226
          C 177 222, 168 226, 163 232
          C 154 227, 145 230, 138 234
          C 133 229, 127 229, 122 234
          C 115 230, 106 227, 97 232
          C 92 226, 83 222, 73 226
          C 70 218, 63 211, 52 212
          C 53 202, 48 193, 36 191
          C 41 181, 39 170, 27 165
          C 36 156, 36 144, 25 137
          C 37 130, 39 118, 30 109
          C 43 104, 47 92, 40 82
          C 53 79, 59 69, 54 58
          C 66 58, 74 50, 71 39
          C 82 42, 91 36, 91 24
          C 101 31, 110 26, 112 14
          C 119 24, 126 19, 130 8 Z
        " />
        <!-- Layer B: Tightly nested, continuous bright amber-gold inner flame wave hugging the rim -->
        <path class="coach-flame-b" fill="url(#coachFireInnerG)" opacity="0.92" d="
          M 130 19
          C 134 28, 141 31, 146 25
          C 149 34, 157 38, 165 34
          C 166 44, 174 49, 184 48
          C 183 57, 190 64, 200 66
          C 197 75, 203 84, 213 88
          C 208 97, 212 106, 222 112
          C 215 120, 217 131, 226 138
          C 217 144, 217 154, 224 162
          C 214 167, 212 177, 216 185
          C 206 188, 201 196, 201 205
          C 192 205, 185 211, 182 219
          C 173 216, 165 220, 160 226
          C 152 222, 144 224, 137 228
          C 132 224, 128 224, 123 228
          C 116 224, 108 222, 100 226
          C 95 220, 87 216, 78 219
          C 75 211, 68 205, 59 205
          C 59 196, 54 188, 44 185
          C 48 177, 46 167, 36 162
          C 43 154, 43 144, 34 138
          C 43 131, 45 120, 38 112
          C 48 106, 52 97, 47 88
          C 57 84, 63 75, 60 66
          C 70 64, 77 57, 76 48
          C 86 49, 94 44, 95 34
          C 103 38, 111 34, 114 25
          C 119 31, 126 28, 130 19 Z
        " />
      </g>
      <!-- Crisp luminous golden-white inner heat rim -->
      <circle cx="130" cy="130" r="98" fill="none" stroke="#fde047" stroke-width="2.2" opacity="0.90" />
      <!-- Subtle rising embers -->
      <circle class="coach-spark-a" cx="102" cy="14" r="1.9" fill="#fef08a" />
      <circle class="coach-spark-b" cx="158" cy="14" r="1.8" fill="#fbbf24" />
      <circle class="coach-spark-c" cx="236" cy="96" r="1.7" fill="#fef9c3" />
      <circle class="coach-spark-a" cx="24" cy="96" r="1.7" fill="#fde047" />
    </g>

    <!-- 2. BRILLIANT / AWAKENED: 360-degree high-voltage crackling plasma aura (zero antennae!) -->
    <g id="coachOuterCyan" class="hidden" filter="url(#coachOuterGlow)">
      <!-- Glowing electric plasma ring -->
      <circle cx="130" cy="130" r="98.5" fill="none" stroke="#0ea5e9" stroke-width="4.2" opacity="0.52" />
      <circle cx="130" cy="130" r="98" fill="none" stroke="#7dd3fc" stroke-width="1.8" opacity="0.92" />
      <!-- Crackling lightning arcs hugging and jumping organically around the circle -->
      <g class="coach-arc-a" fill="none" stroke-linecap="round" stroke-linejoin="round">
        <!-- Outer cyan glow strokes -->
        <path d="M84 42 L94 28 L108 32 L120 16 L132 24 L145 14 L154 29 L170 30" stroke="#38bdf8" stroke-width="2.6" />
        <path d="M35 112 L22 98 L30 85 L22 69 L39 62 L46 47" stroke="#38bdf8" stroke-width="2.4" />
        <path d="M225 112 L238 98 L230 85 L238 69 L221 62 L214 47" stroke="#38bdf8" stroke-width="2.4" />
        <path d="M40 162 L27 174 L37 185 L46 198" stroke="#38bdf8" stroke-width="2.1" />
        <path d="M220 162 L233 174 L223 185 L214 198" stroke="#38bdf8" stroke-width="2.1" />
        <!-- Inner razor white-hot voltage cores -->
        <path d="M84 42 L94 28 L108 32 L120 16 L132 24 L145 14 L154 29 L170 30" stroke="#f0f9ff" stroke-width="1.1" />
        <path d="M35 112 L22 98 L30 85 L22 69 L39 62 L46 47" stroke="#f0f9ff" stroke-width="1.0" />
        <path d="M225 112 L238 98 L230 85 L238 69 L221 62 L214 47" stroke="#f0f9ff" stroke-width="1.0" />
      </g>
      <!-- Secondary branching lightning forks + energy ticks -->
      <g class="coach-arc-b" fill="none" stroke="#7dd3fc" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M120 16 L115 6" />
        <path d="M145 14 L154 6" />
        <path d="M22 69 L12 63" />
        <path d="M238 69 L248 63" />
        <path d="M34 136 L22 142 L28 152" />
        <path d="M226 136 L238 142 L232 152" />
      </g>
      <!-- Crisp plasma starlight nodes -->
      <path class="coach-spark-a" d="M130 2 L132.5 9.5 L140 12 L132.5 14.5 L130 22 L127.5 14.5 L120 12 L127.5 9.5 Z" fill="#ffffff" />
      <path class="coach-spark-b" d="M20 122 L22.2 127.8 L28 130 L22.2 132.2 L20 138 L17.8 132.2 L12 130 L17.8 127.8 Z" fill="#67e8f9" />
      <path class="coach-spark-c" d="M240 122 L242.2 127.8 L248 130 L242.2 132.2 L240 138 L237.8 132.2 L232 130 L237.8 127.8 Z" fill="#67e8f9" />
      <circle class="coach-spark-a" cx="62" cy="30" r="2.2" fill="#e0f2fe" />
      <circle class="coach-spark-b" cx="198" cy="30" r="2.2" fill="#e0f2fe" />
    </g>

    <!-- 3. MIND BLOWN: Cosmic Supernova & Galaxy-Brain Orbital Halo (zero compass spikes!) -->
    <g id="coachOuterCosmic" class="hidden" filter="url(#coachOuterGlow)">
      <!-- Glowing iridescent galaxy rim -->
      <circle cx="130" cy="130" r="99" fill="none" stroke="url(#coachCosmicRingG)" stroke-width="3.6" opacity="0.72" />
      <!-- Graceful tilted celestial orbital dust arcs (masked strictly outside portrait circle) -->
      <g mask="url(#coachOuterOnlyMask)">
        <g class="coach-cosmic-orbit" fill="none" stroke-linecap="round">
          <ellipse cx="130" cy="128" rx="122" ry="62" transform="rotate(-18 130 128)" stroke="#e879f9" stroke-width="2.1" stroke-dasharray="56 18 32 20" opacity="0.86" />
          <ellipse cx="130" cy="128" rx="120" ry="58" transform="rotate(20 130 128)" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="44 20 48 18" opacity="0.82" />
        </g>
      </g>
      <!-- Supernova star clusters & constellation sparks exploding upward from crown -->
      <path class="coach-spark-a" d="M130 0 L133.5 11.5 L145 15 L133.5 18.5 L130 30 L126.5 18.5 L115 15 L126.5 11.5 Z" fill="#ffffff" />
      <path class="coach-spark-b" d="M84 12 L87 20 L95 23 L87 26 L84 34 L81 26 L73 23 L81 20 Z" fill="#f0abfc" />
      <path class="coach-spark-c" d="M176 12 L179 20 L187 23 L179 26 L176 34 L173 26 L165 23 L173 20 Z" fill="#67e8f9" />
      <path class="coach-spark-a" d="M32 62 L34.8 69.2 L42 72 L34.8 74.8 L32 82 L29.2 74.8 L22 72 L29.2 69.2 Z" fill="#c084fc" />
      <path class="coach-spark-b" d="M228 62 L230.8 69.2 L238 72 L230.8 74.8 L228 82 L225.2 74.8 L218 72 L225.2 69.2 Z" fill="#38bdf8" />
      <path class="coach-spark-c" d="M22 152 L24.2 157.8 L30 160 L24.2 162.2 L22 168 L19.8 162.2 L14 160 L19.8 157.8 Z" fill="#f0abfc" />
      <path class="coach-spark-a" d="M238 152 L240.2 157.8 L246 160 L240.2 162.2 L238 168 L235.8 162.2 L230 160 L235.8 157.8 Z" fill="#67e8f9" />
      <!-- Fine stardust constellation dots -->
      <circle class="coach-spark-b" cx="106" cy="10" r="2.2" fill="#fde047" />
      <circle class="coach-spark-c" cx="154" cy="10" r="2.2" fill="#fde047" />
      <circle class="coach-spark-a" cx="56" cy="36" r="2.4" fill="#38bdf8" />
      <circle class="coach-spark-b" cx="204" cy="36" r="2.4" fill="#e879f9" />
      <circle class="coach-spark-c" cx="242" cy="112" r="2.0" fill="#ffffff" />
      <circle class="coach-spark-a" cx="18" cy="112" r="2.0" fill="#ffffff" />
    </g>

    <!-- 4. SOUL LEFT: Luminous spectral ghost spirit & eerie mist rising cleanly from top of circle -->
    <g id="coachOuterSoul" class="hidden" filter="url(#coachOuterGlow)">
      <!-- Cool spectral halo ring -->
      <circle cx="130" cy="130" r="99" fill="none" stroke="#38bdf8" stroke-width="3.2" opacity="0.44" />
      <g class="coach-soul-wisp">
        <!-- Soft luminous cyan aura behind the ghost so it pops cleanly on dark & light backgrounds -->
        <ellipse cx="132" cy="24" rx="22" ry="22" fill="url(#coachSoulAuraG)" />
        <!-- Rising vapor tail connecting crown to floating ghost -->
        <path d="M126 45 Q130 39 132 35 Q134 39 138 45" stroke="#bae6fd" stroke-width="3.5" fill="none" stroke-linecap="round" opacity="0.58" />
        <!-- Crisp translucent pearlescent ghost silhouette -->
        <path d="M116 37 C115 17, 121 3, 132 2 C143 1, 151 14, 148 30 C146 37, 142 39, 139 44 C136 39, 133 42, 130 45 C127 40, 122 42, 116 37 Z" fill="url(#coachSoulWispG)" stroke="#bae6fd" stroke-width="1.3" />
        <circle cx="127.5" cy="19.5" r="1.9" fill="#0369a1" opacity="0.78" />
        <circle cx="136.5" cy="19.5" r="1.9" fill="#0369a1" opacity="0.78" />
        <ellipse cx="132" cy="25.5" rx="1.6" ry="2.0" fill="#0369a1" opacity="0.56" />
      </g>
      <circle class="coach-spark-a" cx="106" cy="34" r="2.6" fill="#bae6fd" opacity="0.88" />
      <circle class="coach-spark-b" cx="158" cy="26" r="2.2" fill="#e0f2fe" opacity="0.85" />
      <circle class="coach-spark-c" cx="96" cy="48" r="1.8" fill="#7dd3fc" opacity="0.72" />
      <circle class="coach-spark-a" cx="166" cy="44" r="1.8" fill="#7dd3fc" opacity="0.72" />
    </g>

    <!-- 5. CROWNED: Sleek Golden Victory Crown perched atop the circle + celebratory stars -->
    <g id="coachOuterCrown" class="hidden" filter="url(#coachOuterGlow)">
      <g class="coach-crown-bob">
        <path d="M101 39 L96 14 L115 26 L130 6 L145 26 L164 14 L159 39 Z" fill="url(#coachCrownGoldG)" stroke="#b45309" stroke-width="1.8" stroke-linejoin="round" />
        <rect x="101" y="36" width="58" height="6.5" rx="3" fill="#f59e0b" stroke="#b45309" stroke-width="1.4" />
        <circle cx="130" cy="24" r="3.2" fill="#38bdf8" stroke="#ffffff" stroke-width="1" />
        <circle cx="114" cy="30" r="2.4" fill="#81b64c" stroke="#ffffff" stroke-width="0.9" />
        <circle cx="146" cy="30" r="2.4" fill="#81b64c" stroke="#ffffff" stroke-width="0.9" />
        <circle cx="96" cy="13" r="2.6" fill="#fef08a" />
        <circle cx="130" cy="5.5" r="3.0" fill="#fef08a" />
        <circle cx="164" cy="13" r="2.6" fill="#fef08a" />
      </g>
      <path class="coach-spark-a" d="M62 42 L64.5 48.5 L71 51 L64.5 53.5 L62 60 L59.5 53.5 L53 51 L59.5 48.5 Z" fill="#fde047" />
      <path class="coach-spark-b" d="M198 42 L200.5 48.5 L207 51 L200.5 53.5 L198 60 L195.5 53.5 L189 51 L195.5 48.5 Z" fill="#81b64c" />
      <path class="coach-spark-c" d="M230 120 L232 125 L237 127 L232 129 L230 134 L228 129 L223 127 L228 125 Z" fill="#fde047" />
      <path class="coach-spark-a" d="M30 120 L32 125 L37 127 L32 129 L30 134 L28 129 L23 127 L28 125 Z" fill="#81b64c" />
    </g>`;
}

export class CoachAvatarController {
  constructor() {
    this.currentEmotionKey = 'calm';
    this.currentEmotionLabel = 'Chill';
    this.isSpeaking = false;
    this.blinkTimer = null;
  }

  mount(customImageDataUrl = '') {
    const svg = document.getElementById('coachAvatarSvg');
    if (svg) svg.innerHTML = buildCoachAvatarInnerHtml(customImageDataUrl);
    const outerSvg = document.getElementById('coachOuterFxSvg');
    if (outerSvg) outerSvg.innerHTML = buildCoachOuterFxHtml();
    this.scheduleBlink();
  }

  parseUserAdvantagePawns(evalStr, userColor) {
    if (!evalStr) return 0;
    if (evalStr === '#1-0') return userColor === 'w' ? 99 : -99;
    if (evalStr === '#0-1') return userColor === 'b' ? 99 : -99;
    if (evalStr.includes('M')) {
      const whiteMate = evalStr.startsWith('+');
      return (userColor === 'w') === whiteMate ? 99 : -99;
    }
    const n = parseFloat(evalStr);
    if (Number.isNaN(n)) return 0;
    return userColor === 'w' ? n : -n;
  }

  chooseEmotion({ move, prevWinPct = 50, gameContext = null, userColor, retryState, pvPreview, currentPly = 0, totalPlies = 0, result = '*' }) {
    if (retryState) {
      const misses = retryState.wrongCount || 0;
      if (retryState.solved) {
        if (retryState.allCleared) return { key: 'crowned', label: 'Clean Sweep!' };
        if (misses >= 5) return { key: 'mindblown', label: 'Miracle!' };
        if (misses >= 3) return { key: 'amused', label: 'Finally!' };
        if (misses >= 1) return { key: 'impressed', label: 'Got It!' };
        return { key: 'brilliant', label: 'First Try!' };
      }
      if (misses >= 6) return { key: 'soul_left', label: 'Soul Left' };
      if (misses === 5) return { key: 'unhinged', label: 'Losing It!' };
      if (misses === 4) return { key: 'shocked', label: 'Seriously?!' };
      if (misses === 3) return { key: 'stern', label: 'Focus Up!' };
      if (misses === 2) return { key: 'wince', label: 'Getting Warm?' };
      if (misses === 1) return { key: 'skeptical', label: 'Not Quite' };
      return { key: 'calculating', label: 'Your Move' };
    }
    if (pvPreview) {
      const san = pvPreview.movesSan[pvPreview.stepIndex] || '';
      if (san.endsWith('#')) return { key: 'brilliant', label: 'Checkmate Line' };
      if (san.includes('x') || san.includes('+')) return { key: 'impressed', label: 'Tactical Line' };
      return { key: 'calculating', label: 'Studying Line' };
    }
    if (!move) return { key: 'calm', label: 'Chill' };

    const isEndOfGame = totalPlies > 0 && currentPly === totalPlies;
    const wpSwing = Math.abs((move.wp ?? 50) - prevWinPct);
    const motifs = move.motifs || [];
    const ctx = gameContext || { winnerAcc: 75, totalBlunders: 0, userBlunders: 0, hadComeback: false };
    const isMateIn1Against = (move.ea === '+M1' && move.c === 'b') || (move.ea === '-M1' && move.c === 'w');
    const hungQueenBlunder = move.cl === 'blunder' && move.piece === 'Q' && motifs.includes('hung_moved_piece');
    const isBigSacrifice = move.cl === 'brilliant' && (move.piece === 'Q' || move.piece === 'R');

    // Neutral Study / Spectating Mode
    if (userColor !== 'w' && userColor !== 'b') {
      const whiteAdv = this.parseUserAdvantagePawns(move.ea, 'w');
      const absAdv = Math.abs(whiteAdv);
      const isMateLine = absAdv >= 90 || move.s.endsWith('#');

      if (isEndOfGame) {
        if (result === '1/2-1/2') {
          if (ctx.totalBlunders >= 2) return { key: 'wince', label: 'Wild Draw' };
          return { key: 'approving', label: 'Solid Draw' };
        }
        if (ctx.hadComeback) return { key: 'dominating', label: 'Epic Comeback' };
        if (move.s.endsWith('#') || ctx.winnerAcc >= 88) return { key: 'crowned', label: move.s.endsWith('#') ? 'Clinical Mate' : 'Masterclass' };
        if (ctx.totalBlunders >= 3) return { key: 'shocked', label: 'Chaotic Finish' };
        return { key: 'impressed', label: 'Decisive Win' };
      }

      if (move.cl === 'book') return { key: 'book', label: 'In Theory' };
      if (isBigSacrifice || (move.cl === 'brilliant' && wpSwing >= 38)) return { key: 'mindblown', label: 'Mind Blown!' };
      if (move.cl === 'brilliant') return { key: 'brilliant', label: 'Brilliant!' };
      if (move.cl === 'great') return wpSwing >= 42 ? { key: 'mindblown', label: 'Insane Find!' } : { key: 'impressed', label: 'Sharp Find' };
      if (move.cl === 'blunder') {
        if (hungQueenBlunder || isMateIn1Against) return { key: 'soul_left', label: 'Soul Left' };
        if (wpSwing >= 30 || motifs.includes('walked_into_mate')) return { key: 'unhinged', label: 'Pure Chaos' };
        if (wpSwing >= 20 || motifs.includes('hung_moved_piece')) return { key: 'shocked', label: 'Huge Blunder' };
        return { key: 'stern', label: 'Blunder' };
      }
      if (move.cl === 'miss') return { key: 'wince', label: 'Missed Chance' };
      if (move.cl === 'mistake') return wpSwing >= 16 ? { key: 'wince', label: 'Costly Slip' } : { key: 'skeptical', label: 'Dubious' };
      if (move.cl === 'inaccuracy') return { key: 'skeptical', label: 'Questionable' };
      if (isMateLine || absAdv >= 9) return { key: 'dominating', label: 'On Fire' };
      if (move.cl === 'best') {
        if (motifs.includes('won_piece') || move.s.includes('+')) return { key: 'impressed', label: 'Razor Sharp' };
        return move.p % 2 === 0 ? { key: 'approving', label: 'Accurate' } : { key: 'calculating', label: 'Precise' };
      }
      if (move.cl === 'excellent') return move.n <= 6 ? { key: 'calm', label: 'Solid' } : { key: 'approving', label: 'Clean Play' };
      return move.n <= 5 ? { key: 'calm', label: 'Chill' } : { key: 'calculating', label: 'Locked In' };
    }

    // Player Perspective Mode (White or Black)
    const myAdv = this.parseUserAdvantagePawns(move.ea, userColor);
    const myWinPct = userColor === 'w' ? move.wp : (100 - move.wp);
    const myPrevWinPct = userColor === 'w' ? prevWinPct : (100 - prevWinPct);
    const isForcedMateForMe = myAdv >= 90 || (move.s.endsWith('#') && move.c === userColor);
    const isForcedMateAgainstMe = myAdv <= -90 || (move.s.endsWith('#') && move.c !== userColor);
    const userWon = (userColor === 'w' && result === '1-0') || (userColor === 'b' && result === '0-1');
    const userLost = (userColor === 'w' && result === '0-1') || (userColor === 'b' && result === '1-0');

    if (isEndOfGame) {
      if (userWon) {
        if (ctx.hadComeback) return { key: 'dominating', label: 'Epic Comeback!' };
        if (move.s.endsWith('#') || (ctx.winnerAcc >= 88 && ctx.userBlunders === 0)) {
          return { key: 'crowned', label: move.s.endsWith('#') ? 'Checkmate!' : 'Masterclass!' };
        }
        if (ctx.winnerAcc >= 80 && ctx.userBlunders === 0) return { key: 'brilliant', label: 'Clean Victory!' };
        if (ctx.totalBlunders >= 3) return { key: 'amused', label: 'Wild Win!' };
        return { key: 'impressed', label: 'Victory!' };
      }
      if (userLost) {
        if (ctx.userBlunders >= 2 && myPrevWinPct >= 68) return { key: 'soul_left', label: 'Soul Left' };
        if (ctx.userBlunders >= 2 || myPrevWinPct >= 62) return { key: 'unhinged', label: 'Heartbreaker' };
        return { key: 'dejected', label: 'Defeat' };
      }
      if (ctx.totalBlunders >= 2) return { key: 'wince', label: 'Wild Draw' };
      return { key: 'approving', label: 'Solid Draw' };
    }

    if (move.cl === 'book') return { key: 'book', label: 'In Theory' };

    // User's own move
    if (move.c === userColor) {
      if (move.cl === 'blunder') {
        if (hungQueenBlunder || isMateIn1Against) return { key: 'soul_left', label: 'Soul Left' };
        if (myPrevWinPct >= 65 || wpSwing >= 32 || motifs.includes('walked_into_mate')) {
          return { key: 'unhinged', label: 'Losing It' };
        }
        if (motifs.includes('hung_moved_piece') || wpSwing >= 20) return { key: 'shocked', label: 'Wait What?!' };
        return { key: 'stern', label: 'Tilted' };
      }
      if (isForcedMateAgainstMe || myWinPct <= 14 || myAdv <= -6.0) return { key: 'dejected', label: 'Crushed' };
      if (move.cl === 'miss') return { key: 'wince', label: motifs.includes('missed_mate') ? 'Missed Mate' : 'Painful Miss' };
      if (move.cl === 'mistake') return wpSwing >= 16 ? { key: 'wince', label: 'Costly Slip' } : { key: 'skeptical', label: 'Loose Move' };
      if (move.cl === 'inaccuracy') return { key: 'skeptical', label: 'Questionable' };

      if (isBigSacrifice || (move.cl === 'brilliant' && wpSwing >= 38)) return { key: 'mindblown', label: 'Mind Blown!' };
      if (move.cl === 'brilliant') return { key: 'brilliant', label: 'Awakened!' };
      if (move.cl === 'great') {
        if (wpSwing >= 42) return { key: 'mindblown', label: 'Insane Find!' };
        return isForcedMateForMe ? { key: 'brilliant', label: 'Masterstroke' } : { key: 'impressed', label: 'Sharp Find' };
      }
      if (isForcedMateForMe || myAdv >= 9) return { key: 'dominating', label: 'On Fire' };
      if (move.cl === 'best') {
        if (motifs.includes('won_piece') || move.s.includes('+')) return { key: 'impressed', label: 'Clinical' };
        return { key: 'approving', label: 'Best Move' };
      }
      if (myAdv >= 3.8 || myWinPct >= 80) return { key: 'dominating', label: 'On Fire' };
      if (myWinPct <= 24) return { key: 'stern', label: 'Critical Spot' };
      if (myWinPct <= 38) return { key: 'wince', label: 'Under Pressure' };
      if (move.cl === 'excellent') return move.n <= 6 ? { key: 'calm', label: 'Solid' } : { key: 'approving', label: 'Clean Play' };
      return move.n <= 5 ? { key: 'calm', label: 'Chill' } : { key: 'calculating', label: 'Locked In' };
    }

    // Opponent's move
    if (isForcedMateAgainstMe || myWinPct <= 14 || myAdv <= -6.0) return { key: 'dejected', label: 'Outplayed' };
    if (move.cl === 'blunder') {
      if (hungQueenBlunder || isMateIn1Against) return { key: 'unhinged', label: 'Did They Just?!' };
      if (wpSwing >= 32 || motifs.includes('walked_into_mate')) return { key: 'unhinged', label: 'Did They Just?!' };
      if (isForcedMateForMe || myAdv >= 10) return { key: 'dominating', label: 'On Fire' };
      return { key: 'amused', label: 'Oh Really?' };
    }
    if (move.cl === 'miss' || move.cl === 'mistake') {
      return { key: 'amused', label: move.cl === 'miss' ? 'Let Off Hook' : 'Opening Up' };
    }
    if (move.cl === 'inaccuracy') return { key: 'skeptical', label: 'Passive' };
    if (move.cl === 'brilliant' || move.cl === 'great') return { key: 'shocked', label: 'Tough Reply' };
    if (isForcedMateForMe || myAdv >= 9) return { key: 'dominating', label: 'On Fire' };
    if (myAdv >= 4.0 || myWinPct >= 80) return { key: 'approving', label: 'Winning Edge' };
    if (myWinPct <= 24) return { key: 'stern', label: 'Under Fire' };
    if (myWinPct <= 38) return { key: 'wince', label: 'Pressure' };
    return move.n <= 4 ? { key: 'calm', label: 'Chill' } : { key: 'calculating', label: 'Locked In' };
  }

  setMouthOpen(amount) {
    const wrap = document.getElementById('coachMouthCustom');
    const fill = document.getElementById('coachMouthFill');
    const teeth = document.getElementById('coachTeeth');
    const hi = document.getElementById('coachMouthHighlight');
    const line = document.getElementById('coachMouthLine');
    if (!wrap || !fill || !line) return;

    const emo = COACH_EMOTIONS[this.currentEmotionKey] || COACH_EMOTIONS.calm;
    const a = Math.max(0, Math.min(1, amount));
    if (hi) hi.setAttribute('opacity', '0');

    if (a < 0.08) {
      if (!emo.customMouthIdle) {
        wrap.setAttribute('opacity', '0');
        return;
      }
      wrap.setAttribute('opacity', '1');
      fill.setAttribute('opacity', '0');
      if (teeth) teeth.setAttribute('opacity', '0');
      if (hi) hi.setAttribute('opacity', '0.68');

      const m = emo.mouthMode;
      if (m === 'soft_smile') {
        line.setAttribute('d', 'M86 112.5 Q100 118 114 112.5');
        if (hi) hi.setAttribute('d', 'M93 117.4 Q100 119.2 107 117.4');
      } else if (m === 'warm_nod') {
        line.setAttribute('d', 'M82 111.2 Q100 120.5 118 111.2');
        if (hi) hi.setAttribute('d', 'M92 118.4 Q100 120.6 108 118.4');
      } else if (m === 'thinking_side') {
        line.setAttribute('d', 'M89.5 114.4 Q101 112.4 112 113.8');
        if (hi) hi.setAttribute('d', 'M94 116.8 Q101 117.6 108 116.6');
      } else if (m === 'skeptical_flat') {
        line.setAttribute('d', 'M85 115.6 Q100 113.8 114 112.0');
        if (hi) hi.setAttribute('d', 'M92 117.8 Q100 117.4 108 116.2');
      } else if (m === 'knowing_smirk') {
        fill.setAttribute('d', 'M96 115.2 Q110 116.8 121 105.5 Q111 112 96 115.2 Z');
        fill.setAttribute('opacity', '0.82');
        if (teeth) {
          teeth.setAttribute('d', 'M101 114.4 Q110.5 113.2 118.5 107.6 L117 111.0 Q109.5 115.2 101 114.4 Z');
          teeth.setAttribute('opacity', '0.94');
        }
        line.setAttribute('d', 'M84 115.2 Q103 119.2 121 105.5');
        if (hi) hi.setAttribute('d', 'M94 118.4 Q104 119.0 112 115.0');
      } else if (m === 'impressed_open') {
        fill.setAttribute('d', 'M81 109.8 Q100 124.2 119 109.8 Q100 112.2 81 109.8 Z');
        fill.setAttribute('opacity', '0.86');
        if (teeth) {
          teeth.setAttribute('d', 'M84.5 110.4 Q100 113.0 115.5 110.4 L113.8 114.6 Q100 116.6 86.2 114.6 Z');
          teeth.setAttribute('opacity', '0.98');
        }
        line.setAttribute('d', 'M81 109.8 Q100 124.2 119 109.8');
        if (hi) hi.setAttribute('d', 'M92 120.4 Q100 122.2 108 120.4');
      } else if (m === 'grimace_wince') {
        fill.setAttribute('d', 'M82 114.0 Q100 110.8 118 113.4 L116.8 118.0 Q100 116.8 83.2 118.4 Z');
        fill.setAttribute('opacity', '0.80');
        if (teeth) {
          teeth.setAttribute('d', 'M84.2 114.4 Q100 112.2 115.8 113.8 L115.2 117.0 Q100 116.0 84.8 117.4 Z');
          teeth.setAttribute('opacity', '0.96');
        }
        line.setAttribute('d', 'M81.5 116.0 Q100 113.6 118.5 115.2');
        if (hi) hi.setAttribute('opacity', '0');
      } else if (m === 'shocked_gasp') {
        fill.setAttribute('d', 'M89.5 115.0 Q100 106.2 110.5 115.0 Q100 124.5 89.5 115.0 Z');
        fill.setAttribute('opacity', '0.88');
        if (teeth) {
          teeth.setAttribute('d', 'M92.8 112.0 Q100 109.6 107.2 112.0 L106.4 114.0 Q100 113.0 93.6 114.0 Z');
          teeth.setAttribute('opacity', '0.94');
        }
        line.setAttribute('d', 'M89.5 115.0 Q100 106.2 110.5 115.0 Q100 124.5 89.5 115.0 Z');
        if (hi) hi.setAttribute('d', 'M95 122.4 Q100 123.6 105 122.4');
      } else if (m === 'clenched_stern') {
        fill.setAttribute('d', 'M83 113.5 Q100 109.8 117 113.5 L116 118.0 Q100 116.2 84 118.0 Z');
        fill.setAttribute('opacity', '0.82');
        if (teeth) {
          teeth.setAttribute('d', 'M85 114.0 Q100 111.2 115 114.0 L114.2 117.2 Q100 115.6 85.8 117.2 Z');
          teeth.setAttribute('opacity', '0.96');
        }
        line.setAttribute('d', 'M83 116.2 Q100 112.2 117 116.2');
        if (hi) hi.setAttribute('opacity', '0');
      } else if (m === 'resigned_sigh') {
        fill.setAttribute('d', 'M86 117.8 Q100 110.8 114 117.8 Q100 115.8 86 117.8 Z');
        fill.setAttribute('opacity', '0.52');
        line.setAttribute('d', 'M83.5 118.8 Q100 109.4 116.5 118.8');
        if (hi) hi.setAttribute('d', 'M94 119.8 Q100 118.6 106 119.8');
      } else if (m === 'unhinged_grimace') {
        // Clean flat-vector stunned clenched-teeth disbelief grimace
        fill.setAttribute('d', 'M82 112.4 Q100 110.2 118 112.4 Q120.5 116.2 117.5 119.4 Q100 121.2 82.5 119.4 Q79.5 116.2 82 112.4 Z');
        fill.setAttribute('opacity', '0.96');
        fill.setAttribute('fill', '#ffffff');
        if (teeth) {
          teeth.setAttribute('d', 'M82 115.9 Q100 116.5 118 115.9');
          teeth.setAttribute('opacity', '0');
        }
        line.setAttribute('d', 'M82 112.4 Q100 110.2 118 112.4 Q120.5 116.2 117.5 119.4 Q100 121.2 82.5 119.4 Q79.5 116.2 82 112.4 Z M83 116.0 Q100 116.6 117 116.0');
        if (hi) hi.setAttribute('opacity', '0');
      } else if (m === 'brilliant_hype') {
        // Exaggerated ecstatic open-mouth awakened hype grin
        fill.setAttribute('fill', '#8e3b35');
        fill.setAttribute('d', 'M78.5 109.2 Q100 107.6 121.5 109.2 Q119.5 125.2 100 125.6 Q80.5 125.2 78.5 109.2 Z');
        fill.setAttribute('opacity', '0.95');
        if (teeth) {
          teeth.setAttribute('d', 'M81.5 109.8 Q100 108.8 118.5 109.8 L116.5 114.6 Q100 115.6 83.5 114.6 Z');
          teeth.setAttribute('opacity', '0.98');
        }
        line.setAttribute('d', 'M78.5 109.2 Q100 107.6 121.5 109.2 Q119.5 125.2 100 125.6 Q80.5 125.2 78.5 109.2 Z');
        if (hi) { hi.setAttribute('d', 'M90 122.8 Q100 124.8 110 122.8'); hi.setAttribute('opacity', '0.78'); }
      } else if (m === 'fire_grin') {
        // Fierce, locked-in fired-up battle grin
        fill.setAttribute('fill', '#8c3a34');
        fill.setAttribute('d', 'M79.5 111.0 Q100 107.8 120.5 109.5 Q118.5 122.4 100 123.0 Q82.0 122.2 79.5 111.0 Z');
        fill.setAttribute('opacity', '0.94');
        if (teeth) {
          teeth.setAttribute('d', 'M82.2 111.4 Q100 109.0 118.2 110.2 L116.8 115.6 Q100 116.4 83.6 115.8 Z');
          teeth.setAttribute('opacity', '0.98');
        }
        line.setAttribute('d', 'M79.5 111.0 Q100 107.8 120.5 109.5 Q118.5 122.4 100 123.0 Q82.0 122.2 79.5 111.0 Z');
        if (hi) { hi.setAttribute('d', 'M91 120.6 Q100 122.4 109 120.6'); hi.setAttribute('opacity', '0.72'); }
      } else if (m === 'mindblown_awe') {
        // Natural rounded surprised "Whoa!" mouth in 1. Calm's warm coral palette (no sharp grin corners)
        const dRound = 'M100 108.8 C106.5 108.8, 110.8 112.2, 110.5 116.2 C110.2 120.6, 105.8 123.4, 100 123.4 C94.2 123.4, 89.8 120.6, 89.5 116.2 C89.2 112.2, 93.5 108.8, 100 108.8 Z';
        fill.setAttribute('fill', '#9c453f');
        fill.setAttribute('d', dRound);
        fill.setAttribute('opacity', '0.90');
        if (teeth) {
          teeth.setAttribute('d', 'M93.5 110.8 Q100 109.4 106.5 110.8 L105.6 112.9 Q100 112.2 94.4 112.9 Z');
          teeth.setAttribute('opacity', '0.94');
        }
        line.setAttribute('d', dRound);
        if (hi) { hi.setAttribute('d', 'M95 122.6 Q100 124.4 105 122.6'); hi.setAttribute('opacity', '0.72'); }
      } else if (m === 'soul_o') {
        // Tiny frozen comedic "o" stunned mouth
        fill.setAttribute('fill', '#9c453f');
        fill.setAttribute('d', 'M94.5 115.2 Q100 110.5 105.5 115.2 Q100 120.4 94.5 115.2 Z');
        fill.setAttribute('opacity', '0.84');
        if (teeth) teeth.setAttribute('opacity', '0');
        line.setAttribute('d', 'M94.5 115.2 Q100 110.5 105.5 115.2 Q100 120.4 94.5 115.2 Z');
        if (hi) hi.setAttribute('opacity', '0');
      } else if (m === 'crowned_laugh') {
        // Big celebratory laughing victory grin
        fill.setAttribute('fill', '#9c453f');
        fill.setAttribute('d', 'M78 108.2 Q100 110.8 122 108.2 Q119 126.2 100 126.5 Q81 126.2 78 108.2 Z');
        fill.setAttribute('opacity', '0.92');
        if (teeth) {
          teeth.setAttribute('d', 'M81.2 109.0 Q100 111.2 118.8 109.0 L116.8 115.2 Q100 117.0 83.2 115.2 Z');
          teeth.setAttribute('opacity', '0.98');
        }
        line.setAttribute('d', 'M78 108.2 Q100 110.8 122 108.2 Q119 126.2 100 126.5 Q81 126.2 78 108.2 Z');
        if (hi) { hi.setAttribute('d', 'M90 123.6 Q100 125.8 110 123.6'); hi.setAttribute('opacity', '0.78'); }
      }
      if (!['unhinged_grimace', 'brilliant_hype', 'fire_grin', 'mindblown_awe'].includes(m)) fill.setAttribute('fill', '#9c453f');
      return;
    }

    // Active 60fps audio lip-sync mouth opening seamlessly over portrait mouth
    fill.setAttribute('fill', '#9c453f');
    wrap.setAttribute('opacity', '1');
    const yTop = (110.6 - a * 1.2).toFixed(1);
    const yBot = (113.0 + a * 10.0).toFixed(1);
    const xL = (86.2 - a * 2.8).toFixed(1);
    const xR = (113.8 + a * 2.8).toFixed(1);
    const dOpen = `M${xL} ${yTop} Q100 ${yBot} ${xR} ${yTop} Q100 ${(111.8 + a * 1.0).toFixed(1)} ${xL} ${yTop} Z`;
    fill.setAttribute('d', dOpen);
    fill.setAttribute('opacity', String(Math.min(0.94, 0.52 + a * 0.44)));
    if (teeth) {
      teeth.setAttribute('d', `M${(89 - a * 1.0).toFixed(1)} ${yTop} Q100 ${(Number(yTop) + 1.8).toFixed(1)} ${(111 + a * 1.0).toFixed(1)} ${yTop} L109.5 ${(Number(yTop) + 3.2).toFixed(1)} Q100 ${(Number(yTop) + 4.0).toFixed(1)} 90.5 ${(Number(yTop) + 3.2).toFixed(1)} Z`);
      teeth.setAttribute('opacity', String(Math.min(0.94, 0.42 + a * 0.52)));
    }
    line.setAttribute('d', `M${xL} ${yTop} Q100 ${yBot} ${xR} ${yTop}`);
  }

  setSpeaking(active) {
    this.isSpeaking = active;
    const eq = document.getElementById('coachSpeakingEq');
    if (eq) eq.classList.toggle('hidden', !active);
    this.updateRingVisual();
    if (!active) {
      this.setMouthOpen(0);
      const stage = document.getElementById('coachStage');
      if (stage) stage.style.transform = (COACH_EMOTIONS[this.currentEmotionKey] || COACH_EMOTIONS.calm).stageTx;
    }
  }

  updateMouthLevel(level) {
    this.setMouthOpen(level);
    const stage = document.getElementById('coachStage');
    if (stage && this.isSpeaking) {
      const emo = COACH_EMOTIONS[this.currentEmotionKey] || COACH_EMOTIONS.calm;
      const bobY = (-level * 1.2).toFixed(2);
      stage.style.transform = `${emo.stageTx} translateY(${bobY}px)`;
    }
  }

  updateRingVisual() {
    const ring = document.getElementById('coachAvatarRing');
    if (!ring) return;
    const emo = COACH_EMOTIONS[this.currentEmotionKey] || COACH_EMOTIONS.calm;
    ring.style.borderColor = emo.ring;
    ring.style.boxShadow = this.isSpeaking
      ? `0 0 0 4px ${emo.glow}, 0 0 14px ${emo.glow}`
      : (['brilliant', 'dominating', 'mindblown', 'crowned', 'soul_left', 'unhinged', 'stern', 'shocked'].includes(this.currentEmotionKey)
        ? `0 0 0 2px ${emo.glow}, 0 0 11px ${emo.glow}`
        : `0 2px 8px rgba(0,0,0,0.32)`);
  }

  apply(choice) {
    const key = (choice?.key && COACH_EMOTIONS[choice.key]) ? choice.key : 'calm';
    const emo = COACH_EMOTIONS[key] || COACH_EMOTIONS.calm;
    const label = choice?.label || emo.defaultLabel;
    const changed = (key !== this.currentEmotionKey);
    this.currentEmotionKey = key;
    this.currentEmotionLabel = label;

    const pill = document.getElementById('coachMoodPill');
    if (pill) {
      pill.innerHTML = `${MOOD_ICONS[key] || ''}<span>${label}</span>`;
      pill.className = emo.pillCls;
    }

    const stage = document.getElementById('coachStage');
    if (stage) {
      stage.style.transform = emo.stageTx;
      stage.style.filter = emo.filter;
      if (changed && emo.fxClass) {
        stage.classList.remove('fx-nod', 'fx-lean', 'fx-awaken', 'fx-recoil', 'fx-shake', 'fx-exhale', 'fx-command', 'fx-unhinged', 'fx-brilliant', 'fx-mindblown', 'fx-soul', 'fx-crowned');
        void stage.getBoundingClientRect();
        stage.classList.add(emo.fxClass);
      }
    }

    // Eye rig selection: base, normal, wide, starry (Mind Blown), blank (Soul Left), joy (Crowned)
    const eyesRig = document.getElementById('coachEyesRig');
    const wideRig = document.getElementById('coachWideEyesRig');
    const starryRig = document.getElementById('coachStarryEyesRig');
    const blankRig = document.getElementById('coachBlankEyesRig');
    const joyRig = document.getElementById('coachJoyEyesRig');
    if (eyesRig) eyesRig.setAttribute('opacity', emo.eyeRig === 'normal' ? '1' : '0');
    if (wideRig) wideRig.setAttribute('opacity', emo.eyeRig === 'wide' ? '1' : '0');
    if (starryRig) starryRig.setAttribute('opacity', emo.eyeRig === 'starry' ? '1' : '0');
    if (blankRig) blankRig.setAttribute('opacity', emo.eyeRig === 'blank' ? '1' : '0');
    if (joyRig) joyRig.setAttribute('opacity', emo.eyeRig === 'joy' ? '1' : '0');

    // Inner speed-burst / atmospheric rays (Brilliant cyan / On Fire embers / Mind Blown cosmic / Soul Left mist)
    document.getElementById('coachBurstCyan')?.classList.toggle('hidden', emo.burstMode !== 'cyan');
    document.getElementById('coachBurstFire')?.classList.toggle('hidden', emo.burstMode !== 'fire');
    document.getElementById('coachBurstCosmic')?.classList.toggle('hidden', emo.burstMode !== 'cosmic');
    document.getElementById('coachBurstSoul')?.classList.toggle('hidden', emo.burstMode !== 'soul');

    // Outer perimeter halo FX (On Fire ring, Brilliant sparks, Cosmic Mind Blown, Soul Left wisp, Golden Crown)
    const outerSvg = document.getElementById('coachOuterFxSvg');
    const ofx = emo.outerFx || 'none';
    if (outerSvg) {
      outerSvg.classList.toggle('hidden', ofx === 'none');
      document.getElementById('coachOuterFire')?.classList.toggle('hidden', ofx !== 'fire');
      document.getElementById('coachOuterCyan')?.classList.toggle('hidden', ofx !== 'cyan');
      document.getElementById('coachOuterCosmic')?.classList.toggle('hidden', ofx !== 'cosmic');
      document.getElementById('coachOuterSoul')?.classList.toggle('hidden', ofx !== 'soul');
      document.getElementById('coachOuterCrown')?.classList.toggle('hidden', ofx !== 'crown');
    }

    const irisL = document.getElementById('coachIrisL');
    const irisR = document.getElementById('coachIrisR');
    const pupilL = document.getElementById('coachPupilL');
    const pupilR = document.getElementById('coachPupilR');
    const gazeTx = `translate(${emo.gazeX || 0}px, ${emo.gazeY || 0}px)`;
    if (irisL) irisL.style.transform = gazeTx;
    if (irisR) irisR.style.transform = gazeTx;
    const pR = (1.45 * (emo.pupilScale || 1)).toFixed(2);
    if (pupilL) pupilL.setAttribute('r', pR);
    if (pupilR) pupilR.setAttribute('r', pR);

    const wpL = document.getElementById('coachWidePupilL');
    const wpR = document.getElementById('coachWidePupilR');
    const wpRVal = (1.65 * (emo.pupilScale || 0.72)).toFixed(2);
    if (wpL) wpL.setAttribute('r', wpRVal);
    if (wpR) wpR.setAttribute('r', wpRVal);

    // Independent upper & lower eyelids
    const upL = document.getElementById('coachUpperLidL');
    const upR = document.getElementById('coachUpperLidR');
    const loL = document.getElementById('coachLowerLidL');
    const loR = document.getElementById('coachLowerLidR');
    if (upL) upL.style.transform = emo.upL || 'translateY(-6px)';
    if (upR) upR.style.transform = emo.upR || 'translateY(-6px)';
    if (loL) loL.style.transform = emo.loL || 'translateY(5px)';
    if (loR) loR.style.transform = emo.loR || 'translateY(5px)';

    // Iconic glowing eye flares (Cyan for Awakened/Brilliant/Clean Win, Gold for On Fire!)
    const fCyan = document.getElementById('coachEyeFlaresCyan');
    const fGold = document.getElementById('coachEyeFlaresGold');
    if (fCyan) fCyan.classList.toggle('hidden', emo.eyeFlare !== 'cyan');
    if (fGold) fGold.classList.toggle('hidden', emo.eyeFlare !== 'gold');

    // Brows, furrows, forehead creases, smile lines, eyebags, sunken cheeks, pale complexion
    const browsGrp = document.getElementById('coachBrowsCustom');
    const browL = document.getElementById('coachBrowOverlayL');
    const browR = document.getElementById('coachBrowOverlayR');
    if (browsGrp) browsGrp.setAttribute('opacity', emo.customBrows ? '1' : '0');
    if (browL && emo.customBrows) browL.style.transform = emo.browL;
    if (browR && emo.customBrows) browR.style.transform = emo.browR;

    const setOp = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute('opacity', String(val || 0));
    };
    setOp('coachFurrow', emo.furrowOp);
    setOp('coachForeheadLines', emo.foreheadOp);
    setOp('coachSmileLines', emo.smileLinesOp);
    setOp('coachUnderEyeShadow', emo.underEyeOp);
    setOp('coachDeepBags', emo.deepBagsOp);
    setOp('coachDeepCheeks', emo.deepCheeksOp);
    setOp('coachPaleMask', emo.paleMaskOp);
    setOp('coachCheekWarmth', emo.cheekWarmthOp);
    setOp('coachTopShadowRect', emo.topShadowOp);

    const r1 = document.getElementById('coachRimStop1');
    const r2 = document.getElementById('coachRimStop2');
    const r3 = document.getElementById('coachRimStop3');
    const rimRect = document.getElementById('coachRimLightRect');
    if (r1 && r2 && r3 && rimRect) {
      r1.setAttribute('stop-color', emo.rimColor); r1.setAttribute('stop-opacity', String((emo.rimOp * 0.85).toFixed(2)));
      r2.setAttribute('stop-color', emo.rimColor); r2.setAttribute('stop-opacity', String((emo.rimOp * 0.22).toFixed(2)));
      r3.setAttribute('stop-color', emo.rimColor); r3.setAttribute('stop-opacity', '0');
      rimRect.setAttribute('opacity', emo.rimOp > 0 ? '1' : '0');
    }

    const a1 = document.getElementById('coachAuraStop1');
    const a2 = document.getElementById('coachAuraStop2');
    const a3 = document.getElementById('coachAuraStop3');
    if (a1 && a2 && a3) {
      a1.setAttribute('stop-color', emo.auraColor); a1.setAttribute('stop-opacity', '0');
      a2.setAttribute('stop-color', emo.auraColor); a2.setAttribute('stop-opacity', String((emo.auraOp * 0.25).toFixed(2)));
      a3.setAttribute('stop-color', emo.auraColor); a3.setAttribute('stop-opacity', String(emo.auraOp));
    }

    if (!this.isSpeaking) this.setMouthOpen(0);
    this.updateRingVisual();
  }

  scheduleBlink() {
    if (this.blinkTimer) clearTimeout(this.blinkTimer);
    const nextMs = 2800 + Math.random() * 2900;
    this.blinkTimer = setTimeout(() => {
      const emo = COACH_EMOTIONS[this.currentEmotionKey] || COACH_EMOTIONS.calm;
      const l = document.getElementById('coachLidL');
      const r = document.getElementById('coachLidR');
      if (emo.allowBlink && l && r) {
        l.style.transform = 'scaleY(1)';
        r.style.transform = 'scaleY(1)';
        setTimeout(() => {
          l.style.transform = 'scaleY(0)';
          r.style.transform = 'scaleY(0)';
        }, 110);
      }
      this.scheduleBlink();
    }, nextMs);
  }
}
