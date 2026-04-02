import { useState, useEffect, useRef, useCallback } from 'react';
import { Home, RotateCcw, Settings, Undo2 } from 'lucide-react';
import { GameSettings } from '../App';
import { GameState, initializeGame, makeMove, Line, Point } from '../utils/gameLogic';
import { lineToString } from '../utils/boxUtils';
import { getAIMove } from '../utils/ai';
import WinScreen from './WinScreen';
import SettingsModal from './SettingsModal';
import ConfirmDialog from './ConfirmDialog';
import { soundManager } from '../utils/soundManager';
import { saveGameSession, startNewSession } from '../utils/gameSession';

interface GameBoardProps {
  settings: GameSettings;
  onBackToMenu: () => void;
  initialGameState?: GameState;
}

const AI_MOVE_DELAY_MS = 400;
const AI_TIMEOUT_MS = 5000;

export default function GameBoard({ settings, onBackToMenu, initialGameState }: GameBoardProps) {
  const [gameState, setGameState] = useState<GameState>(() =>
    initialGameState || initializeGame(settings.gridSize)
  );
  const [previousState, setPreviousState] = useState<GameState | null>(null);
  const [hoveredLine, setHoveredLine] = useState<string | null>(null);
  const [showWinScreen, setShowWinScreen] = useState(false);
  const [dragStart, setDragStart] = useState<Point | null>(null);
  const [dragEnd, setDragEnd] = useState<Point | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [isMusicEnabled, setIsMusicEnabled] = useState(() => soundManager.getMusicEnabled());
  const [isSfxEnabled, setIsSfxEnabled] = useState(() => soundManager.getSfxEnabled());
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'menu' | null>(null);
  const [focusedDot, setFocusedDot] = useState<Point | null>(null);
  const [keyboardAnchor, setKeyboardAnchor] = useState<Point | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const prevScoresRef = useRef({ player1: 0, player2: 0 });
  const boardContainerRef = useRef<HTMLDivElement>(null);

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

  const hasMovesBeenMade = gameState.lines.size > 0;

  useEffect(() => {
    if (gameState.gameOver) {
      soundManager.playGameOver();
      setTimeout(() => setShowWinScreen(true), 500);
    }
  }, [gameState.gameOver]);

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
    if (gameState.gameOver) {
      setIsAIThinking(false);
      return;
    }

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
        setIsAIThinking(true);
        let cancelled = false;

        const computeAIMove = () => {
          return new Promise<void>((resolve) => {
            setTimeout(() => {
              if (cancelled) {
                resolve();
                return;
              }
              const aiMove = getAIMove(gameState, difficulty!);
              if (aiMove && !cancelled) {
                if (gameState.currentPlayer === 1) {
                  soundManager.playPlayer1Move();
                } else {
                  soundManager.playPlayer2Move();
                }
                setGameState(prev => {
                  setPreviousState(prev);
                  return makeMove(prev, aiMove);
                });
              }
              setIsAIThinking(false);
              resolve();
            }, AI_MOVE_DELAY_MS);
          });
        };

        const aiTimeout = setTimeout(() => {
          if (!cancelled) {
            setIsAIThinking(false);
          }
        }, AI_TIMEOUT_MS);

        computeAIMove();

        return () => {
          cancelled = true;
          clearTimeout(aiTimeout);
          setIsAIThinking(false);
        };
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

    if (gameState.currentPlayer === 1) {
      soundManager.playPlayer1Move();
    } else {
      soundManager.playPlayer2Move();
    }

    setPreviousState(gameState);
    const newState = makeMove(gameState, line);
    setGameState(newState);
  };

  const handleUndo = () => {
    if (!previousState || isAITurnNow() || gameState.gameOver) return;
    setGameState(previousState);
    setPreviousState(null);
    setShowWinScreen(false);
  };

  const canUndo = previousState !== null && !isAITurnNow() && !gameState.gameOver && settings.gameMode === 'pvp';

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

  const handleResetClick = () => {
    if (hasMovesBeenMade && !gameState.gameOver) {
      setConfirmAction('reset');
    } else {
      executeReset();
    }
  };

  const handleMenuClick = () => {
    if (hasMovesBeenMade && !gameState.gameOver) {
      setConfirmAction('menu');
    } else {
      onBackToMenu();
    }
  };

  const executeReset = () => {
    startNewSession();
    setGameState(initializeGame(settings.gridSize));
    setPreviousState(null);
    setShowWinScreen(false);
    prevScoresRef.current = { player1: 0, player2: 0 };
    setConfirmAction(null);
  };

  const executeMenu = () => {
    setConfirmAction(null);
    onBackToMenu();
  };

  const handleMusicToggle = (enabled: boolean) => {
    setIsMusicEnabled(enabled);
    soundManager.toggleMusicEnabled(enabled);
  };

  const handleSfxToggle = (enabled: boolean) => {
    setIsSfxEnabled(enabled);
    soundManager.toggleSfxEnabled(enabled);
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showSettings || showWinScreen || confirmAction) return;
      if (gameState.gameOver || isAITurnNow()) return;

      const maxIdx = settings.gridSize;

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        setFocusedDot(prev => {
          const current = prev || { row: 0, col: 0 };
          let newRow = current.row;
          let newCol = current.col;

          if (e.key === 'ArrowUp') newRow = Math.max(0, current.row - 1);
          if (e.key === 'ArrowDown') newRow = Math.min(maxIdx, current.row + 1);
          if (e.key === 'ArrowLeft') newCol = Math.max(0, current.col - 1);
          if (e.key === 'ArrowRight') newCol = Math.min(maxIdx, current.col + 1);

          if (keyboardAnchor) {
            const line = createLineFromPoints(keyboardAnchor, { row: newRow, col: newCol });
            if (line && isValidLine(line) && !isLineDrawn(line)) {
              handleLineClick(line);
              setKeyboardAnchor(null);
              return { row: newRow, col: newCol };
            }
          }

          return { row: newRow, col: newCol };
        });
      }

      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!focusedDot) {
          setFocusedDot({ row: 0, col: 0 });
          return;
        }

        if (!keyboardAnchor) {
          setKeyboardAnchor(focusedDot);
        } else {
          const line = createLineFromPoints(keyboardAnchor, focusedDot);
          if (line && isValidLine(line) && !isLineDrawn(line)) {
            handleLineClick(line);
          }
          setKeyboardAnchor(null);
        }
      }

      if (e.key === 'Escape') {
        setKeyboardAnchor(null);
        setFocusedDot(null);
      }

      if (e.key === 'z' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (canUndo) handleUndo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [focusedDot, keyboardAnchor, gameState, showSettings, showWinScreen, confirmAction, canUndo, settings.gridSize]);

  const isLastMove = (lineStr: string): boolean => {
    return gameState.lastMove === lineStr;
  };

  const isNewlyCaptured = (row: number, col: number): boolean => {
    return gameState.newlyCapturedBoxes.some(b => b.row === row && b.col === col);
  };

  const renderDots = () => {
    const dots = [];
    for (let row = 0; row <= settings.gridSize; row++) {
      for (let col = 0; col <= settings.gridSize; col++) {
        const x = padding + col * horizontalSpacing;
        const y = padding + row * verticalSpacing;
        const point = { row, col };
        const isFocused = focusedDot?.row === row && focusedDot?.col === col;
        const isAnchor = keyboardAnchor?.row === row && keyboardAnchor?.col === col;
        dots.push(
          <g key={`dot-${row}-${col}`}>
            <circle
              cx={x}
              cy={y}
              r={dotSize + 4}
              fill={isAnchor ? 'rgba(253, 224, 71, 0.4)' : 'rgba(6, 182, 212, 0.2)'}
              filter="blur(4px)"
            />
            {isFocused && (
              <circle
                cx={x}
                cy={y}
                r={dotSize + 8}
                fill="none"
                stroke="#fde047"
                strokeWidth={2}
                opacity={0.8}
                style={{ filter: 'drop-shadow(0 0 6px rgba(253, 224, 71, 0.8))' }}
              />
            )}
            <circle
              cx={x}
              cy={y}
              r={dotSize}
              fill={isAnchor ? '#fde047' : '#06b6d4'}
              className="cursor-pointer hover:fill-cyan-300 transition-colors"
              style={{
                filter: isAnchor
                  ? 'drop-shadow(0 0 12px rgba(253, 224, 71, 0.9))'
                  : 'drop-shadow(0 0 8px rgba(6, 182, 212, 0.8))'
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

  const renderDrawnLine = (key: string, x1: number, y1: number, x2: number, y2: number, color: string, isLast: boolean) => {
    return (
      <g key={key}>
        <line
          x1={x1} y1={y1} x2={x2} y2={y2}
          stroke={color}
          strokeWidth={12}
          strokeLinecap="round"
          opacity={0.3}
          filter="blur(6px)"
        />
        <line
          x1={x1} y1={y1} x2={x2} y2={y2}
          stroke={isLast ? '#fde047' : color}
          strokeWidth={6}
          strokeLinecap="round"
          className={isLast ? 'animate-lastMovePulse' : ''}
          style={{
            filter: isLast
              ? 'drop-shadow(0 0 12px rgba(253, 224, 71, 0.9)) drop-shadow(0 0 6px rgba(253, 224, 71, 0.6))'
              : `drop-shadow(0 0 8px ${color}) drop-shadow(0 0 4px ${color})`
          }}
        />
      </g>
    );
  };

  const renderUndrawnLine = (key: string, x1: number, y1: number, x2: number, y2: number, line: Line, lineStr: string) => {
    const isHovered = hoveredLine === lineStr;
    return (
      <line
        key={key}
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={isHovered ? '#fde047' : 'transparent'}
        strokeWidth={10}
        strokeLinecap="round"
        className="cursor-pointer transition-all"
        opacity={isHovered ? 0.6 : 0}
        onClick={() => handleLineClick(line)}
        onMouseEnter={() => setHoveredLine(lineStr)}
        onMouseLeave={() => setHoveredLine(null)}
        style={isHovered ? { filter: 'drop-shadow(0 0 6px rgba(253, 224, 71, 0.8))' } : {}}
      />
    );
  };

  const renderLines = () => {
    const lines = [];

    for (let row = 0; row <= settings.gridSize; row++) {
      for (let col = 0; col < settings.gridSize; col++) {
        const line: Line = { from: { row, col }, to: { row, col: col + 1 } };
        const lineStr = lineToString(line);
        const isDrawn = isLineDrawn(line);
        const owner = getLineOwner(line);
        const x1 = padding + col * horizontalSpacing;
        const y1 = padding + row * verticalSpacing;
        const x2 = padding + (col + 1) * horizontalSpacing;
        const y2 = y1;

        if (isDrawn && owner) {
          lines.push(renderDrawnLine(`h-line-${row}-${col}`, x1, y1, x2, y2, getPlayerColor(owner), isLastMove(lineStr)));
        } else {
          lines.push(renderUndrawnLine(`h-line-${row}-${col}`, x1, y1, x2, y2, line, lineStr));
        }
      }
    }

    for (let row = 0; row < settings.gridSize; row++) {
      for (let col = 0; col <= settings.gridSize; col++) {
        const line: Line = { from: { row, col }, to: { row: row + 1, col } };
        const lineStr = lineToString(line);
        const isDrawn = isLineDrawn(line);
        const owner = getLineOwner(line);
        const x1 = padding + col * horizontalSpacing;
        const y1 = padding + row * verticalSpacing;
        const x2 = x1;
        const y2 = padding + (row + 1) * verticalSpacing;

        if (isDrawn && owner) {
          lines.push(renderDrawnLine(`v-line-${row}-${col}`, x1, y1, x2, y2, getPlayerColor(owner), isLastMove(lineStr)));
        } else {
          lines.push(renderUndrawnLine(`v-line-${row}-${col}`, x1, y1, x2, y2, line, lineStr));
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
            x1={startX} y1={startY} x2={endX} y2={endY}
            stroke={color}
            strokeWidth={6}
            strokeLinecap="round"
            opacity={0.8}
            strokeDasharray="8,4"
            className="pointer-events-none"
            style={{ filter: `drop-shadow(0 0 6px ${color})` }}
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
          const justCaptured = isNewlyCaptured(row, col);

          boxes.push(
            <g key={`box-${row}-${col}`} className={justCaptured ? 'animate-boxCapture' : 'animate-fadeIn'}>
              <rect x={x} y={y} width={width} height={height} fill={color} opacity={0.15} filter="blur(4px)" />
              <rect
                x={x} y={y} width={width} height={height}
                fill={color}
                opacity={justCaptured ? 0.6 : 0.4}
                style={{ filter: `drop-shadow(0 0 ${justCaptured ? '20px' : '10px'} ${color})` }}
              />
              {justCaptured && (
                <rect
                  x={x - 2} y={y - 2} width={width + 4} height={height + 4}
                  fill="none"
                  stroke={color}
                  strokeWidth={2}
                  opacity={0.8}
                  rx={4}
                  style={{ filter: `drop-shadow(0 0 8px ${color})` }}
                />
              )}
            </g>
          );
        }
      }
    }
    return boxes;
  };

  const currentPlayerName = gameState.currentPlayer === 1 ? settings.player1Name : settings.player2Name;

  return (
    <div className="h-screen arcade-bg flex flex-col overflow-hidden relative" ref={boardContainerRef} tabIndex={-1}>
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
            onClick={handleMenuClick}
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

        <div className="flex items-center gap-2">
          {canUndo && (
            <button
              onClick={handleUndo}
              className="flex items-center gap-2 px-4 py-2 bg-yellow-500/80 hover:bg-yellow-400 text-white rounded-xl transition-all shadow-lg hover:shadow-yellow-500/50 hover:scale-105 pixel-text text-xs backdrop-blur-sm"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 size={16} />
              Undo
            </button>
          )}
          <button
            onClick={handleResetClick}
            className="flex items-center gap-2 px-4 py-2 bg-pink-500/80 hover:bg-pink-400 text-white rounded-xl transition-all shadow-lg hover:shadow-pink-500/50 hover:scale-105 pixel-text text-xs backdrop-blur-sm"
          >
            <RotateCcw size={16} />
            Reset
          </button>
        </div>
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
                {isAIThinking ? (
                  <span className="animate-pulse">{currentPlayerName} thinking...</span>
                ) : (
                  <span>{currentPlayerName}'s Turn</span>
                )}
              </div>
            )}
            {focusedDot && !gameState.gameOver && !isAITurnNow() && (
              <div className="pixel-text text-[8px] text-gray-400 text-center">
                {keyboardAnchor ? 'Arrow to connect, Esc to cancel' : 'Enter to select dot, Arrows to move'}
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
          onPlayAgain={() => {
            executeReset();
            setShowWinScreen(false);
          }}
          onBackToMenu={onBackToMenu}
        />
      )}

      {showSettings && (
        <SettingsModal
          isMusicEnabled={isMusicEnabled}
          isSfxEnabled={isSfxEnabled}
          onMusicToggle={handleMusicToggle}
          onSfxToggle={handleSfxToggle}
          onClose={() => setShowSettings(false)}
        />
      )}

      {confirmAction === 'reset' && (
        <ConfirmDialog
          title="RESET GAME?"
          message="Your current game progress will be lost."
          confirmLabel="RESET"
          cancelLabel="CANCEL"
          onConfirm={executeReset}
          onCancel={() => setConfirmAction(null)}
        />
      )}

      {confirmAction === 'menu' && (
        <ConfirmDialog
          title="LEAVE GAME?"
          message="Your current game progress will be lost."
          confirmLabel="LEAVE"
          cancelLabel="STAY"
          onConfirm={executeMenu}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
}
