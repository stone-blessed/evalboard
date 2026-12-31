# Skarp

Browser-based chess game review built with Stockfish 19 WebAssembly. Everything runs locally in your browser with no backend, no account, and no game data leaving your machine.

Live site: https://stone-blessed.github.io/skarp/

## What it does

- Import games by pasting a PGN, dropping a `.pgn` file, or fetching recent public matches from Chess.com or Lichess.
- Switch perspectives anytime between White, Black, or neutral Study Mode (Spectating) for analyzing tournament or third-party games.
- Evaluates every move in a Web Worker using Stockfish 19 (`stockfish-19-lite-single.wasm`) at configurable depth (`d14`, `d16`, or `d18`).
- Classifies moves from Brilliant to Blunder, computes Accuracy %, Estimated Rating, and ACPL, and breaks performance down by Opening, Middlegame, and Endgame.
- Detects tactical and positional motifs (forks, pins, skewers, discovered attacks, hanging pieces, mate threats, clean simplifications) with interactive clickable tokens that highlight exact board patterns alongside Stockfish's best-move arrow and live threat view.
- Steps through Stockfish's recommended lines on the board with motif-aware narration (`Show Moves`), lets you retry mistakes and misses (`Retry`), and supports `Think First` active-recall mode to hide spoilers on your errors until you try the move yourself.
- Includes an `Insights` panel with phase precision bars, root-cause error diagnosis, and tailored next-game study focus.
- Animated 17-expression Coach avatar with on-device spoken commentary powered by Kokoro-82M (`kokoro-js`, Apache 2.0) and optional Supertonic 3 ONNX neural TTS with 60fps lip-sync.
- Studio-recorded wooden chessboard acoustics with stereo board panning, ghost capture animations, and on-king game-ending badges.
- Collapsible advantage and move-time charts plus local review history saved in `localStorage`.

## Running locally

No build step is needed, though it must be served over HTTP so ES modules and Web Workers load properly:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000` in your browser.

## Keyboard shortcuts

- `←` / `→`: previous / next move (also steps through Show Moves)
- `Home` / `End`: jump to start / end
- `Space`: play / pause auto-replay
- `R`: replay coach voice line
- `V`: toggle coach voice
- `A`: toggle best-move arrow
- `T`: toggle hanging piece threats
- `Q`: toggle Think First active-recall mode
- `F`: flip board
- `D`: jump to next mistake drill
- `K`: jump to next key moment
- `S`: toggle Show Moves line preview
- `G`: toggle charts
- `Esc`: close modal or exit Show Moves / Retry

## Credits & License

- App code: [MIT License](LICENSE)
- Engine binaries in `engine/`: Stockfish 19 WASM from [nmrugg/stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3.0)
- On-device voice synthesis: Kokoro-82M ONNX via `kokoro-js` (Apache 2.0) and Supertonic 3 ONNX via `onnxruntime-web` (MIT)
- Wooden board & game-over sound effects in `assets/sfx/`: ShareChess (CC0) and Lichess (`lisp` sound theme)
