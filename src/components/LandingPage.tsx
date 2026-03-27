import { useState, useEffect } from 'react';
import { Settings, HelpCircle } from 'lucide-react';
import { GameSettings, GameMode, AIDifficulty, getAIName } from '../App';
import CustomSelect from './CustomSelect';
import HowToPlay from './HowToPlay';
import { soundManager } from '../utils/soundManager';

interface LandingPageProps {
  onStartGame: (settings: GameSettings) => void;
}

export default function LandingPage({ onStartGame }: LandingPageProps) {
  const [gameMode, setGameMode] = useState<GameMode>('pvp');
  const [aiDifficulty, setAIDifficulty] = useState<AIDifficulty>('medium');
  const [ai1Difficulty, setAI1Difficulty] = useState<AIDifficulty>('easy');
  const [ai2Difficulty, setAI2Difficulty] = useState<AIDifficulty>('medium');
  const [gridSize, setGridSize] = useState(5);
  const [player1Name, setPlayer1Name] = useState('Player 1');
  const [player2Name, setPlayer2Name] = useState('Player 2');
  const [playerGoesFirst, setPlayerGoesFirst] = useState(true);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isMusicEnabled, setIsMusicEnabled] = useState(true);
  const [isSfxEnabled, setIsSfxEnabled] = useState(true);

  useEffect(() => {
    soundManager.startBackgroundMusic();
  }, []);

  const handleStartGame = () => {
    let p1Name = player1Name;
    let p2Name = player2Name;

    if (gameMode === 'ava') {
      p1Name = getAIName(ai1Difficulty);
      p2Name = getAIName(ai2Difficulty);
    } else if (gameMode === 'pva') {
      if (playerGoesFirst) {
        p1Name = player1Name;
        p2Name = getAIName(aiDifficulty);
      } else {
        p1Name = getAIName(aiDifficulty);
        p2Name = player1Name;
      }
    }

    const settings: GameSettings = {
      gameMode,
      aiDifficulty: gameMode === 'pva' ? aiDifficulty : undefined,
      ai1Difficulty: gameMode === 'ava' ? ai1Difficulty : undefined,
      ai2Difficulty: gameMode === 'ava' ? ai2Difficulty : undefined,
      gridSize,
      player1Name: p1Name,
      player2Name: p2Name,
      playerGoesFirst: gameMode === 'pva' ? playerGoesFirst : undefined,
    };
    onStartGame(settings);
  };

  const gameModeOptions = [
    { value: 'pvp', label: 'PvP' },
    { value: 'pva', label: 'vs AI' },
    { value: 'ava', label: 'AI vs AI' },
  ];

  const difficultyOptions = [
    { value: 'easy', label: 'Earl (Easy)' },
    { value: 'medium', label: 'Maurice (Medium)' },
    { value: 'hard', label: 'Harry (Hard)' },
  ];

  const gridSizeOptions = [
    { value: 3, label: '3x3' },
    { value: 4, label: '4x4' },
    { value: 5, label: '5x5' },
    { value: 6, label: '6x6' },
    { value: 7, label: '7x7' },
    { value: 8, label: '8x8' },
  ];

  const handleMusicToggle = (enabled: boolean) => {
    setIsMusicEnabled(enabled);
    soundManager.toggleMusicEnabled(enabled);
  };

  const handleSfxToggle = (enabled: boolean) => {
    setIsSfxEnabled(enabled);
    soundManager.toggleSfxEnabled(enabled);
  };

  return (
    <div className="min-h-screen arcade-bg flex items-center justify-center p-4 overflow-hidden relative">
      {/* Floating particles and shapes */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(30)].map((_, i) => (
          <div
            key={i}
            className="particle absolute animate-float"
            style={{
              width: i % 5 === 0 ? '15px' : Math.random() * 8 + 4 + 'px',
              height: i % 5 === 0 ? '15px' : Math.random() * 8 + 4 + 'px',
              background: ['#ec4899', '#8b5cf6', '#06b6d4', '#f59e0b'][Math.floor(Math.random() * 4)],
              left: Math.random() * 100 + '%',
              top: Math.random() * 100 + '%',
              animationDelay: Math.random() * 3 + 's',
              animationDuration: Math.random() * 4 + 3 + 's',
              opacity: 0.4,
              borderRadius: i % 3 === 0 ? '0' : '50%',
            }}
          />
        ))}
      </div>

      <div className="max-w-6xl w-full relative">
        {/* Arcade Machine Cabinet */}
        <div className="arcade-cabinet">
          {/* Top Screen Area */}
          <div className="neon-border rounded-t-3xl p-3 md:p-6 arcade-screen relative">
            {/* Lightning decorations */}
            <div className="absolute -left-4 top-12 text-3xl animate-pulse-glow">⚡</div>
            <div className="absolute -right-4 top-12 text-3xl animate-pulse-glow">⚡</div>

            {/* Title */}
            <div className="text-center mb-3 md:mb-4">
              <h1 className="arcade-title text-2xl md:text-5xl font-bold mb-1 md:mb-2 bg-gradient-to-r from-orange-400 via-pink-500 to-cyan-400 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(236,72,153,0.8)]">
                DOTS & BOXES
              </h1>
              <p className="pixel-text text-[7px] md:text-[10px] bg-gradient-to-r from-yellow-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
                Connect Dots, Capture Squares, Win!
              </p>
            </div>

            {/* Game Preview Area */}
            <div className="grid grid-cols-1 lg:grid-cols-[140px_1fr_140px] gap-3 md:gap-4 items-center mb-3 md:mb-4">
              {/* Left Player Display */}
              <div className="hidden lg:block">
                <div className="text-center p-3 bg-purple-900/50 border-2 border-cyan-500 rounded-xl">
                  <div className="w-12 h-12 mx-auto mb-2 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(251,146,60,0.8)]">
                    😎
                  </div>
                  <div className="glow-text-orange pixel-text text-[8px] mb-1">{player1Name}</div>
                  <div className="text-orange-400 text-2xl font-bold pixel-text">12</div>
                </div>
              </div>

              {/* Center: Preview Game Board */}
              <div className="flex justify-center">
                <div className="relative p-3 md:p-4 bg-purple-950/80 border-4 border-pink-500/50 rounded-xl shadow-[0_0_30px_rgba(236,72,153,0.5)]">
                  <svg width="240" height="240" viewBox="0 0 280 280" className="max-w-full">
                    {/* Sample game board preview */}
                    {/* Boxes */}
                    <rect x="40" y="40" width="50" height="50" fill="#ef4444" opacity="0.6" rx="4" />
                    <rect x="100" y="40" width="50" height="50" fill="#ef4444" opacity="0.6" rx="4" />
                    <rect x="40" y="100" width="50" height="50" fill="#3b82f6" opacity="0.6" rx="4" />
                    <rect x="160" y="100" width="50" height="50" fill="#f59e0b" opacity="0.6" rx="4" />
                    <rect x="100" y="160" width="50" height="50" fill="#f59e0b" opacity="0.6" rx="4" />
                    <rect x="40" y="220" width="50" height="50" fill="#3b82f6" opacity="0.6" rx="4" />

                    {/* Animated Lines */}
                    <line
                      x1="40" y1="40" x2="210" y2="40"
                      stroke="#ec4899"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="1000"
                      className="animate-draw-line"
                    />
                    <line
                      x1="40" y1="100" x2="210" y2="100"
                      stroke="#f59e0b"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="1000"
                      className="animate-draw-line"
                      style={{ animationDelay: '0.3s' }}
                    />
                    <line
                      x1="100" y1="160" x2="210" y2="160"
                      stroke="#06b6d4"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="1000"
                      className="animate-draw-line"
                      style={{ animationDelay: '0.6s' }}
                    />
                    <line
                      x1="40" y1="220" x2="210" y2="220"
                      stroke="#8b5cf6"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="1000"
                      className="animate-draw-line"
                      style={{ animationDelay: '0.9s' }}
                    />

                    <line
                      x1="40" y1="40" x2="40" y2="270"
                      stroke="#06b6d4"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="1000"
                      className="animate-draw-line"
                      style={{ animationDelay: '0.2s' }}
                    />
                    <line
                      x1="100" y1="40" x2="100" y2="160"
                      stroke="#ec4899"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="1000"
                      className="animate-draw-line"
                      style={{ animationDelay: '0.5s' }}
                    />
                    <line
                      x1="160" y1="100" x2="160" y2="220"
                      stroke="#f59e0b"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="1000"
                      className="animate-draw-line"
                      style={{ animationDelay: '0.8s' }}
                    />

                    {/* Dots */}
                    {[40, 100, 160, 220].map((x) =>
                      [40, 100, 160, 220, 270].map((y) => (
                        <circle
                          key={`${x}-${y}`}
                          cx={x}
                          cy={y}
                          r="8"
                          fill="#fff"
                          className="drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]"
                        />
                      ))
                    )}
                  </svg>
                  <div className="text-center mt-2">
                    <p className="glow-text-cyan pixel-text text-[8px] md:text-[10px]">Your Turn!</p>
                  </div>
                </div>
              </div>

              {/* Right Player Display */}
              <div className="hidden lg:block">
                <div className="text-center p-3 bg-purple-900/50 border-2 border-cyan-500 rounded-xl">
                  <div className="w-12 h-12 mx-auto mb-2 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-full flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(6,182,212,0.8)]">
                    🤖
                  </div>
                  <div className="glow-text-cyan pixel-text text-[8px] mb-1">{gameMode === 'pvp' ? player2Name : 'CPU'}</div>
                  <div className="text-cyan-400 text-2xl font-bold pixel-text">10</div>
                </div>
              </div>
            </div>

            {/* Centered Settings Controls */}
            <div className="flex flex-col gap-3 items-center px-4">
              {/* Top Row: Mode, Grid, AI Difficulty */}
              <div className="flex flex-wrap justify-center gap-3">
                <div className="flex flex-col items-center min-w-[120px]">
                  <label className="block text-cyan-300 text-[8px] mb-1 pixel-text">Mode</label>
                  <CustomSelect
                    options={gameModeOptions}
                    value={gameMode}
                    onChange={(value) => setGameMode(value as GameMode)}
                  />
                </div>
                <div className="flex flex-col items-center min-w-[120px]">
                  <label className="block text-purple-300 text-[8px] mb-1 pixel-text">Grid</label>
                  <CustomSelect
                    options={gridSizeOptions}
                    value={gridSize}
                    onChange={(value) => setGridSize(Number(value))}
                  />
                </div>
                {gameMode === 'pva' && (
                  <>
                    <div className="flex flex-col items-center min-w-[120px]">
                      <label className="block text-pink-300 text-[8px] mb-1 pixel-text">Difficulty</label>
                      <CustomSelect
                        options={difficultyOptions}
                        value={aiDifficulty}
                        onChange={(value) => setAIDifficulty(value as AIDifficulty)}
                      />
                    </div>
                    <div className="flex flex-col items-center min-w-[120px]">
                      <label className="block text-yellow-300 text-[8px] mb-1 pixel-text">First Move</label>
                      <CustomSelect
                        options={[
                          { value: true, label: 'You' },
                          { value: false, label: 'AI' },
                        ]}
                        value={playerGoesFirst}
                        onChange={(value) => setPlayerGoesFirst(Boolean(value))}
                      />
                    </div>
                  </>
                )}
                {gameMode === 'ava' && (
                  <>
                    <div className="flex flex-col items-center min-w-[120px]">
                      <label className="block text-orange-300 text-[8px] mb-1 pixel-text">AI 1</label>
                      <CustomSelect
                        options={difficultyOptions}
                        value={ai1Difficulty}
                        onChange={(value) => setAI1Difficulty(value as AIDifficulty)}
                      />
                    </div>
                    <div className="flex flex-col items-center min-w-[120px]">
                      <label className="block text-cyan-300 text-[8px] mb-1 pixel-text">AI 2</label>
                      <CustomSelect
                        options={difficultyOptions}
                        value={ai2Difficulty}
                        onChange={(value) => setAI2Difficulty(value as AIDifficulty)}
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Bottom Row: Player Names */}
              {gameMode !== 'ava' && (
                <div className="flex flex-wrap justify-center gap-3">
                  <div className="flex flex-col items-center min-w-[120px]">
                    <label className="block text-orange-300 text-[8px] mb-1 pixel-text">Player 1</label>
                    <input
                      type="text"
                      value={player1Name}
                      onChange={(e) => setPlayer1Name(e.target.value)}
                      className="w-full px-2 py-2 bg-purple-950/50 border-2 border-cyan-500/50 rounded-lg text-cyan-100 placeholder-cyan-300/30 focus:outline-none focus:border-cyan-400 pixel-text text-[10px]"
                      placeholder="Name"
                      maxLength={20}
                    />
                  </div>
                  {gameMode === 'pvp' && (
                    <div className="flex flex-col items-center min-w-[120px]">
                      <label className="block text-cyan-300 text-[8px] mb-1 pixel-text">Player 2</label>
                      <input
                        type="text"
                        value={player2Name}
                        onChange={(e) => setPlayer2Name(e.target.value)}
                        className="w-full px-2 py-2 bg-purple-950/50 border-2 border-cyan-500/50 rounded-lg text-cyan-100 placeholder-cyan-300/30 focus:outline-none focus:border-cyan-400 pixel-text text-[10px]"
                        placeholder="Name"
                        maxLength={20}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Control Panel at Bottom */}
          <div className="bg-gradient-to-b from-gray-900 to-black border-4 border-purple-500/30 rounded-b-3xl p-4 md:p-6 relative">
            {/* Decorative panel texture */}
            <div className="absolute inset-0 opacity-10 bg-gradient-to-b from-transparent via-purple-500/20 to-transparent pointer-events-none"></div>

            <div className="flex items-center justify-center gap-4 md:gap-8 relative z-10">
              {/* Left: Joystick with buttons */}
              <div className="flex flex-col items-center gap-2">
                <div className="joystick">
                  <div className="joystick-ball"></div>
                  <div className="joystick-stick"></div>
                  <div className="joystick-base"></div>
                </div>
                <div className="flex gap-2">
                  <div className="w-7 h-7 md:w-9 md:h-9 rounded-full bg-gradient-to-br from-red-500 to-red-700 arcade-btn-glow-red"></div>
                  <div className="w-7 h-7 md:w-9 md:h-9 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 arcade-btn-glow-yellow"></div>
                </div>
              </div>

              {/* Left Side Button: How to Play */}
              <button
                onClick={() => setShowHowToPlay(true)}
                className="hidden md:flex flex-col items-center justify-center px-5 py-3 bg-gradient-to-b from-blue-600 to-blue-800 hover:from-blue-500 hover:to-blue-700 border-4 border-blue-400/50 rounded-lg transition-all shadow-[0_6px_0_rgba(0,0,0,0.4),0_0_20px_rgba(59,130,246,0.5)] active:translate-y-2 active:shadow-[0_3px_0_rgba(0,0,0,0.4)] min-w-[100px]"
              >
                <HelpCircle size={20} className="text-white mb-1" />
                <span className="pixel-text text-[7px] text-white leading-tight text-center">HOW TO<br/>PLAY</span>
              </button>

              {/* Center: Big Green Play Button */}
              <button
                onClick={handleStartGame}
                className="big-arcade-button bg-gradient-to-br from-green-400 via-green-500 to-green-600 hover:from-green-300 hover:via-green-400 hover:to-green-500 shadow-[0_8px_0_rgba(0,0,0,0.4),0_0_40px_rgba(34,197,94,0.6)] hover:shadow-[0_8px_0_rgba(0,0,0,0.4),0_0_60px_rgba(34,197,94,0.8)] flex flex-col items-center justify-center"
              >
                <span className="pixel-text text-white text-[10px] md:text-xs leading-tight text-center">
                  PLAY<br/>NOW
                </span>
              </button>

              {/* Right Side Button: Settings */}
              <button
                onClick={() => setShowSettings(true)}
                className="hidden md:flex flex-col items-center justify-center px-5 py-3 bg-gradient-to-b from-pink-600 to-pink-800 hover:from-pink-500 hover:to-pink-700 border-4 border-pink-400/50 rounded-lg transition-all shadow-[0_6px_0_rgba(0,0,0,0.4),0_0_20px_rgba(236,72,153,0.5)] active:translate-y-2 active:shadow-[0_3px_0_rgba(0,0,0,0.4)] min-w-[100px]"
              >
                <Settings size={20} className="text-white mb-1" />
                <span className="pixel-text text-[7px] text-white leading-tight text-center">SETTINGS</span>
              </button>

              {/* Right: More arcade buttons */}
              <div className="flex flex-col items-center gap-2">
                <div className="flex gap-2">
                  <div className="w-7 h-7 md:w-9 md:h-9 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 arcade-btn-glow-blue"></div>
                  <div className="w-7 h-7 md:w-9 md:h-9 rounded-full bg-gradient-to-br from-purple-500 to-purple-700 arcade-btn-glow-purple"></div>
                </div>
                <div className="w-7 h-7 md:w-9 md:h-9 rounded-full bg-gradient-to-br from-orange-500 to-orange-700 arcade-btn-glow-orange"></div>
              </div>
            </div>

            {/* Mobile Buttons Below */}
            <div className="md:hidden flex gap-3 mt-4 justify-center">
              <button
                onClick={() => setShowHowToPlay(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 border-2 border-blue-400 rounded text-white pixel-text text-[8px]"
              >
                <HelpCircle size={12} />
                HELP
              </button>
              <button
                onClick={() => setShowSettings(true)}
                className="flex items-center gap-2 px-4 py-2 bg-pink-600 hover:bg-pink-500 border-2 border-pink-400 rounded text-white pixel-text text-[8px]"
              >
                <Settings size={12} />
                SETTINGS
              </button>
            </div>
          </div>
        </div>
      </div>

      {showHowToPlay && <HowToPlay onClose={() => setShowHowToPlay(false)} />}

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
