import { useState, useEffect, useRef, useCallback } from 'react';
import { Home, RotateCcw, Settings } from 'lucide-react';
import { GameSettings } from '../App';
import { GameState, initializeGame, makeMove, Line, Point } from '../utils/gameLogic';
import { getAIMove } from '../utils/ai';
import PlayerAvatar from './PlayerAvatar';
import WinScreen from './WinScreen';
import { soundManager } from '../utils/soundManager';
import { saveGameSession, startNewSession } from '../utils/gameSession';

interface GameBoardProps {
  settings: GameSettings;
  onBackToMenu: () => void;
  initialGameState?: GameState;
}

export default function GameBoard({ settings, onBackToMenu, initialGameState }: GameBoardProps) {
  const [gameState, setGameState] = useState<GameState>(() =>
    initialGameState || initializeGame(settings.gridSize)
  );
  const [hoveredLine, setHoveredLine] = useState<string | null>(null);
  const [showWinScreen, setShowWinScreen] = useState(false);
  const [dragStart, setDragStart] = useState<Point | null>(null);
  const [dragEnd, setDragEnd] = useState<Point | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [isMusicEnabled, setIsMusicEnabled] = useState(() => soundManager.getMusicEnabled());
  const [isSfxEnabled, setIsSfxEnabled] = useState(() => soundManager.getSfxEnabled());
  const svgRef = useRef<SVGSVGElement>(null);
  const prevScoresRef = useRef({ player1: 0, player2: 0 });

  const getDotSize = () => {
    if (settings.gridSize <= 5) return 10;
    if (settings.gridSize <= 7) return 8;
    if (settings.gridSize <= 9) return 6;
    return 5;
  };
  const dotSize = getDotSize();

  const getSpacing = () => {
    const baseHorizontal = 90;
    const baseVertical = 60;
    const scaleFactor = Math.max(0.6, 1 - (settings.gridSize - 3) * 0.08);
    return {
      horizontal: baseHorizontal * scaleFactor,
      vertical: baseVertical * scaleFactor
    };
  };
  const spacing = getSpacing();
  const horizontalSpacing = spacing.horizontal;
  const verticalSpacing = spacing.vertical;
  const padding = 40;
  const boardWidth = settings.gridSize * horizontalSpacing + padding * 2;
  const boardHeight = settings.gridSize * verticalSpacing + padding * 2;

  useEffect(() => {
    if (gameState.gameOver) {
      soundManager.playGameOver();
      setTimeout(() => setShowWinScreen(true), 500);
    }
  }, [gameState.gameOver]);

  // Detect box captures and play sound
  useEffect(() => {
    const prevScores = prevScoresRef.current;
    if (gameState.player1Score > prevScores.player1 || gameState.player2Score > prevScores.player2) {
      soundManager.playBoxCapture();
    }
    prevScoresRef.current = { player1: gameState.player1Score, player2: gameState.player2Score };
  }, [gameState.player1Score, gameState.player2Score]);

  useEffect(() => {
    saveGameSession(settings, gameState);
  }, [gameState, settings]);

  useEffect(() => {
    if (gameState.gameOver) return;

    const playerGoesFirst = settings.playerGoesFirst ?? true;
    const aiPlayer = playerGoesFirst ? 2 : 1;

    const isAITurn =
      (settings.gameMode === 'pva' && gameState.currentPlayer === aiPlayer) ||
      (settings.gameMode === 'ava');

    if (isAITurn) {
      let difficulty = settings.aiDifficulty;
      if (settings.gameMode === 'ava') {
        difficulty = gameState.currentPlayer === 1 ? settings.ai1Difficulty : settings.ai2Difficulty;
      }

      if (difficulty) {
        const timeoutId = setTimeout(() => {
          const aiMove = getAIMove(gameState, difficulty!);
          if (aiMove) {
            // Play sound for AI player
            if (gameState.currentPlayer === 1) {
              soundManager.playPlayer1Move();
            } else {
              soundManager.playPlayer2Move();
            }
            setGameState(prev => makeMove(prev, aiMove));
          }
        }, 600);

        return () => clearTimeout(timeoutId);
      }
    }
  }, [gameState, settings.gameMode, settings.aiDifficulty, settings.ai1Difficulty, settings.ai2Difficulty, settings.playerGoesFirst]);

  const isAITurnNow = useCallback(() => {
    if (settings.gameMode === 'ava') return true;
    if (settings.gameMode === 'pva') {
      const playerGoesFirst = settings.playerGoesFirst ?? true;
      const aiPlayer = playerGoesFirst ? 2 : 1;
      return gameState.currentPlayer === aiPlayer;
    }
    return false;
  }, [settings.gameMode, settings.playerGoesFirst, gameState.currentPlayer]);

  const handleLineClick = (line: Line) => {
    if (gameState.lines.has(lineToString(line)) || gameState.gameOver || isAITurnNow()) {
      return;
    }

    // Play sound for current player
    if (gameState.currentPlayer === 1) {
      soundManager.playPlayer1Move();
    } else {
      soundManager.playPlayer2Move();
    }

    const newState = makeMove(gameState, line);
    setGameState(newState);
  };

  const handleDotMouseDown = (point: Point) => {
    if (gameState.gameOver || isAITurnNow()) return;
    setDragStart(point);
    setDragEnd(point);
  };

  const handleDotMouseEnter = (point: Point) => {
    if (dragStart && !isAITurnNow()) {
      setDragEnd(point);
    }
  };

  const handleMouseUp = () => {
    if (dragStart && dragEnd && !gameState.gameOver && !isAITurnNow()) {
      const line = createLineFromPoints(dragStart, dragEnd);
      if (line && isValidLine(line)) {
        handleLineClick(line);
      }
    }
    setDragStart(null);
    setDragEnd(null);
  };

  const createLineFromPoints = (from: Point, to: Point): Line | null => {
    const isHorizontal = from.row === to.row && Math.abs(from.col - to.col) === 1;
    const isVertical = from.col === to.col && Math.abs(from.row - to.row) === 1;

    if (!isHorizontal && !isVertical) return null;

    return { from, to };
  };

  const isValidLine = (line: Line): boolean => {
    const isHorizontal = line.from.row === line.to.row;
    const isVertical = line.from.col === line.to.col;

    if (!isHorizontal && !isVertical) return false;

    if (isHorizontal) {
      return Math.abs(line.from.col - line.to.col) === 1;
    } else {
      return Math.abs(line.from.row - line.to.row) === 1;
    }
  };

  const handleReset = () => {
    startNewSession();
    setGameState(initializeGame(settings.gridSize));
    setShowWinScreen(false);
    prevScoresRef.current = { player1: 0, player2: 0 };
  };

  const handleMusicToggle = (enabled: boolean) => {
    setIsMusicEnabled(enabled);
    soundManager.toggleMusicEnabled(enabled);
  };

  const handleSfxToggle = (enabled: boolean) => {
    setIsSfxEnabled(enabled);
    soundManager.toggleSfxEnabled(enabled);
  };

  const lineToString = (line: Line): string => {
    const from = line.from.row <= line.to.row && line.from.col <= line.to.col ? line.from : line.to;
    const to = line.from.row <= line.to.row && line.from.col <= line.to.col ? line.to : line.from;
    return `${from.row},${from.col}-${to.row},${to.col}`;
  };

  const isLineDrawn = (line: Line): boolean => {
    return gameState.lines.has(lineToString(line));
  };

  const getLineOwner = (line: Line): number | undefined => {
    return gameState.lines.get(lineToString(line));
  };

  const getPlayerColor = (player: number): string => {
    return player === 1 ? '#f97316' : '#06b6d4';
  };

  const renderDots = () => {
    const dots = [];
    for (let row = 0; row <= settings.gridSize; row++) {
      for (let col = 0; col <= settings.gridSize; col++) {
        const x = padding + col * horizontalSpacing;
        const y = padding + row * verticalSpacing;
        const point = { row, col };
        dots.push(
          <g key={`dot-${row}-${col}`}>
            <circle
              cx={x}
              cy={y}
              r={dotSize + 4}
              fill="rgba(6, 182, 212, 0.2)"
              filter="blur(4px)"
            />
            <circle
              cx={x}
              cy={y}
              r={dotSize}
              fill="#06b6d4"
              className="cursor-pointer hover:fill-cyan-300 transition-colors"
              style={{
                filter: 'drop-shadow(0 0 8px rgba(6, 182, 212, 0.8))'
              }}
              onMouseDown={() => handleDotMouseDown(point)}
              onMouseEnter={() => handleDotMouseEnter(point)}
            />
          </g>
        );
      }
    }
    return dots;
  };

  const renderLines = () => {
    const lines = [];

    for (let row = 0; row <= settings.gridSize; row++) {
      for (let col = 0; col < settings.gridSize; col++) {
        const line: Line = {
          from: { row, col },
          to: { row, col: col + 1 },
        };
        const lineStr = lineToString(line);
        const isDrawn = isLineDrawn(line);
        const owner = getLineOwner(line);
        const isHovered = hoveredLine === lineStr;

        const x1 = padding + col * horizontalSpacing;
        const y1 = padding + row * verticalSpacing;
        const x2 = padding + (col + 1) * horizontalSpacing;
        const y2 = padding + row * verticalSpacing;

        if (isDrawn && owner) {
          const color = getPlayerColor(owner);
          lines.push(
            <g key={`h-line-${row}-${col}`}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={color}
                strokeWidth={12}
                strokeLinecap="round"
                opacity={0.3}
                filter="blur(6px)"
              />
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={color}
                strokeWidth={6}
                strokeLinecap="round"
                style={{
                  filter: `drop-shadow(0 0 8px ${color}) drop-shadow(0 0 4px ${color})`
                }}
              />
            </g>
          );
        } else {
          lines.push(
            <line
              key={`h-line-${row}-${col}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isHovered ? '#fde047' : 'transparent'}
              strokeWidth={10}
              strokeLinecap="round"
              className="cursor-pointer transition-all"
              opacity={isHovered ? 0.6 : 0}
              onClick={() => handleLineClick(line)}
              onMouseEnter={() => setHoveredLine(lineStr)}
              onMouseLeave={() => setHoveredLine(null)}
              style={isHovered ? {
                filter: 'drop-shadow(0 0 6px rgba(253, 224, 71, 0.8))'
              } : {}}
            />
          );
        }
      }
    }

    for (let row = 0; row < settings.gridSize; row++) {
      for (let col = 0; col <= settings.gridSize; col++) {
        const line: Line = {
          from: { row, col },
          to: { row: row + 1, col },
        };
        const lineStr = lineToString(line);
        const isDrawn = isLineDrawn(line);
        const owner = getLineOwner(line);
        const isHovered = hoveredLine === lineStr;

        const x1 = padding + col * horizontalSpacing;
        const y1 = padding + row * verticalSpacing;
        const x2 = padding + col * horizontalSpacing;
        const y2 = padding + (row + 1) * verticalSpacing;

        if (isDrawn && owner) {
          const color = getPlayerColor(owner);
          lines.push(
            <g key={`v-line-${row}-${col}`}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={color}
                strokeWidth={12}
                strokeLinecap="round"
                opacity={0.3}
                filter="blur(6px)"
              />
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={color}
                strokeWidth={6}
                strokeLinecap="round"
                style={{
                  filter: `drop-shadow(0 0 8px ${color}) drop-shadow(0 0 4px ${color})`
                }}
              />
            </g>
          );
        } else {
          lines.push(
            <line
              key={`v-line-${row}-${col}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isHovered ? '#fde047' : 'transparent'}
              strokeWidth={10}
              strokeLinecap="round"
              className="cursor-pointer transition-all"
              opacity={isHovered ? 0.6 : 0}
              onClick={() => handleLineClick(line)}
              onMouseEnter={() => setHoveredLine(lineStr)}
              onMouseLeave={() => setHoveredLine(null)}
              style={isHovered ? {
                filter: 'drop-shadow(0 0 6px rgba(253, 224, 71, 0.8))'
              } : {}}
            />
          );
        }
      }
    }

    if (dragStart && dragEnd) {
      const startX = padding + dragStart.col * horizontalSpacing;
      const startY = padding + dragStart.row * verticalSpacing;
      const endX = padding + dragEnd.col * horizontalSpacing;
      const endY = padding + dragEnd.row * verticalSpacing;
      const line = createLineFromPoints(dragStart, dragEnd);
      const isValid = line && isValidLine(line) && !isLineDrawn(line);
      const color = isValid ? getPlayerColor(gameState.currentPlayer) : '#ef4444';

      lines.push(
        <g key="drag-preview">
          <line
            x1={startX}
            y1={startY}
            x2={endX}
            y2={endY}
            stroke={color}
            strokeWidth={6}
            strokeLinecap="round"
            opacity={0.8}
            strokeDasharray="8,4"
            className="pointer-events-none"
            style={{
              filter: `drop-shadow(0 0 6px ${color})`
            }}
          />
        </g>
      );
    }

    return lines;
  };

  const renderBoxes = () => {
    const boxes = [];
    for (let row = 0; row < settings.gridSize; row++) {
      for (let col = 0; col < settings.gridSize; col++) {
        const owner = gameState.boxes[row][col];
        if (owner !== 0) {
          const x = padding + col * horizontalSpacing + dotSize;
          const y = padding + row * verticalSpacing + dotSize;
          const width = horizontalSpacing - dotSize * 2;
          const height = verticalSpacing - dotSize * 2;
          const color = owner === 1 ? '#f97316' : '#06b6d4';

          boxes.push(
            <g key={`box-${row}-${col}`} className="animate-fadeIn">
              <rect
                x={x}
                y={y}
                width={width}
                height={height}
                fill={color}
                opacity={0.15}
                filter="blur(4px)"
              />
              <rect
                x={x}
                y={y}
                width={width}
                height={height}
                fill={color}
                opacity={0.4}
                style={{
                  filter: `drop-shadow(0 0 10px ${color})`
                }}
              />
            </g>
          );
        }
      }
    }
    return boxes;
  };

  const currentPlayerName = gameState.currentPlayer === 1 ? settings.player1Name : settings.player2Name;

  return (
    <div className="h-screen arcade-bg flex flex-col overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="particle particle-1"></div>
        <div className="particle particle-2"></div>
        <div className="particle particle-3"></div>
        <div className="particle particle-4"></div>
        <div className="particle particle-5"></div>
        <div className="particle particle-6"></div>
        <div className="particle particle-7"></div>
        <div className="particle particle-8"></div>
      </div>

      <div className="px-6 py-4 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-2">
          <button
            onClick={onBackToMenu}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-500/80 hover:bg-cyan-400 text-white rounded-xl transition-all shadow-lg hover:shadow-cyan-500/50 hover:scale-105 pixel-text text-xs backdrop-blur-sm"
          >
            <Home size={16} />
            Menu
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className="flex items-center justify-center w-10 h-10 bg-pink-500/80 hover:bg-pink-400 text-white rounded-xl transition-all shadow-lg hover:shadow-pink-500/50 hover:scale-105 backdrop-blur-sm"
          >
            <Settings size={16} />
          </button>
        </div>

        <div className="flex items-center gap-4 md:gap-12">
          <div className="flex items-center gap-3 bg-gradient-to-r from-orange-500/20 to-transparent rounded-2xl px-3 md:px-5 py-2 border-2 border-orange-500/40 backdrop-blur-sm max-w-[180px] md:max-w-[220px]">
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/50 flex-shrink-0">
              <span className="pixel-text text-white text-xl md:text-2xl font-bold">{gameState.player1Score}</span>
            </div>
            <div className="text-left min-w-0">
              <div className="pixel-text text-xs md:text-sm text-white font-bold truncate">{settings.player1Name}</div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-gradient-to-l from-cyan-500/20 to-transparent rounded-2xl px-3 md:px-5 py-2 border-2 border-cyan-500/40 backdrop-blur-sm max-w-[180px] md:max-w-[220px]">
            <div className="text-right min-w-0">
              <div className="pixel-text text-xs md:text-sm text-white font-bold truncate">{settings.player2Name}</div>
            </div>
            <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-cyan-500 flex items-center justify-center shadow-lg shadow-cyan-500/50 flex-shrink-0">
              <span className="pixel-text text-white text-xl md:text-2xl font-bold">{gameState.player2Score}</span>
            </div>
          </div>
        </div>

        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-4 py-2 bg-pink-500/80 hover:bg-pink-400 text-white rounded-xl transition-all shadow-lg hover:shadow-pink-500/50 hover:scale-105 pixel-text text-xs backdrop-blur-sm"
        >
          <RotateCcw size={16} />
          Reset
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-4 min-h-0 relative z-10 overflow-auto">
        <div className="arcade-screen rounded-3xl p-8 border-4 border-pink-500/40 shadow-2xl flex items-center justify-center relative max-w-full max-h-full">
          <div className="absolute inset-0 bg-gradient-to-br from-pink-500/10 via-purple-500/10 to-cyan-500/10 pointer-events-none animate-pulse"></div>
          <svg
            ref={svgRef}
            width={boardWidth}
            height={boardHeight}
            className="drop-shadow-2xl relative z-10"
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            {renderBoxes()}
            {renderLines()}
            {renderDots()}
          </svg>
        </div>
      </div>

      <div className="bg-gradient-to-t from-gray-900 via-gray-800 to-gray-800/90 px-6 py-5 border-t-4 border-cyan-400/30 shadow-lg backdrop-blur-sm relative z-10">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className={`arcade-btn-round flex items-center justify-center ${
            gameState.currentPlayer === 1 && !gameState.gameOver ? 'arcade-btn-glow-orange' : ''
          }`} style={{
            background: 'radial-gradient(circle at 35% 35%, #fb923c, #f97316 40%, #ea580c 70%, #c2410c 100%)',
            border: '3px solid rgba(0, 0, 0, 0.3)'
          }}>
            <div className="pixel-text text-white text-lg font-bold">{settings.player1Name.charAt(0).toUpperCase()}</div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="joystick scale-90">
              <div className="joystick-ball"></div>
              <div className="joystick-stick"></div>
              <div className="joystick-base"></div>
            </div>
            {!gameState.gameOver && (
              <div className={`pixel-text text-sm font-bold text-center ${
                gameState.currentPlayer === 1 ? 'glow-text-orange' : 'glow-text-cyan'
              }`}>
                {currentPlayerName}'s Turn
              </div>
            )}
          </div>

          <div className={`arcade-btn-round flex items-center justify-center ${
            gameState.currentPlayer === 2 && !gameState.gameOver ? 'arcade-btn-glow-blue' : ''
          }`} style={{
            background: 'radial-gradient(circle at 35% 35%, #06b6d4, #0891b2 40%, #0e7490 70%, #155e75 100%)',
            border: '3px solid rgba(0, 0, 0, 0.3)'
          }}>
            <div className="pixel-text text-white text-lg font-bold">{settings.player2Name.charAt(0).toUpperCase()}</div>
          </div>
        </div>
      </div>

      {showWinScreen && (
        <WinScreen
          winner={gameState.winner}
          player1Name={settings.player1Name}
          player2Name={settings.player2Name}
          player1Score={gameState.player1Score}
          player2Score={gameState.player2Score}
          onPlayAgain={handleReset}
          onBackToMenu={onBackToMenu}
        />
      )}

      {showSettings && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="neon-border arcade-screen rounded-2xl p-8 max-w-md w-full">
            <h2 className="arcade-title text-xl md:text-2xl font-bold glow-text-pink mb-6 text-center">
              SETTINGS
            </h2>
            <div className="space-y-6 mb-6">
              <div className="flex items-center justify-between">
                <label className="block glow-text-cyan text-[10px] pixel-text">
                  Background Music (BGM)
                </label>
                <button
                  onClick={() => handleMusicToggle(!isMusicEnabled)}
                  className={`relative w-14 h-7 rounded-full transition-all ${
                    isMusicEnabled
                      ? 'bg-gradient-to-r from-green-500 to-green-600 shadow-[0_0_15px_rgba(34,197,94,0.5)]'
                      : 'bg-gray-600'
                  }`}
                >
                  <div
                    className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${
                      isMusicEnabled ? 'translate-x-7' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center justify-between">
                <label className="block glow-text-cyan text-[10px] pixel-text">
                  Sound Effects (SFX)
                </label>
                <button
                  onClick={() => handleSfxToggle(!isSfxEnabled)}
                  className={`relative w-14 h-7 rounded-full transition-all ${
                    isSfxEnabled
                      ? 'bg-gradient-to-r from-green-500 to-green-600 shadow-[0_0_15px_rgba(34,197,94,0.5)]'
                      : 'bg-gray-600'
                  }`}
                >
                  <div
                    className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${
                      isSfxEnabled ? 'translate-x-7' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
            <button
              onClick={() => setShowSettings(false)}
              className="w-full arcade-button bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-[0_0_20px_rgba(236,72,153,0.5)] text-[10px]"
            >
              CLOSE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
