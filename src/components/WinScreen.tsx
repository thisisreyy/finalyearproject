import { Trophy, RotateCcw, Home } from 'lucide-react';

interface WinScreenProps {
  winner: number;
  player1Name: string;
  player2Name: string;
  player1Score: number;
  player2Score: number;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export default function WinScreen({
  winner,
  player1Name,
  player2Name,
  player1Score,
  player2Score,
  onPlayAgain,
  onBackToMenu,
}: WinScreenProps) {
  const isDraw = winner === 0;
  const winnerName = winner === 1 ? player1Name : player2Name;
  const winnerGlow = winner === 1 ? 'glow-text-orange' : 'glow-text-cyan';
  const winnerBg = winner === 1 ? 'bg-orange-500' : 'bg-cyan-500';
  const winnerShadow = winner === 1 ? 'shadow-orange-500/50' : 'shadow-cyan-500/50';

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 animate-fadeIn p-4">
      <div className="arcade-screen rounded-3xl p-6 md:p-12 max-w-2xl w-full shadow-2xl text-center border-4 border-pink-500/40 overflow-hidden">
        {!isDraw && (
          <div className={`w-32 h-32 mx-auto mb-6 ${winnerBg} rounded-full flex items-center justify-center shadow-2xl ${winnerShadow} animate-bounce`}>
            <Trophy size={64} className="text-white" />
          </div>
        )}

        <h2 className={`text-2xl sm:text-3xl md:text-4xl font-bold mb-6 pixel-text break-words px-2 ${isDraw ? 'glow-text-pink' : winnerGlow}`}>
          {isDraw ? "IT'S A DRAW!" : `${winnerName.toUpperCase()} WINS!`}
        </h2>

        <div className="bg-gray-900/70 border-4 border-cyan-400/30 rounded-2xl p-6 md:p-8 mb-8 backdrop-blur-sm">
          <div className="flex justify-between items-center gap-4 mb-6">
            <span className="pixel-text text-orange-300 text-base md:text-xl truncate max-w-[60%]">{player1Name}</span>
            <span className="pixel-text text-orange-500 text-3xl md:text-5xl font-bold glow-text-orange flex-shrink-0">{player1Score}</span>
          </div>
          <div className="h-1 bg-gradient-to-r from-orange-500 via-pink-500 to-cyan-500 rounded-full mb-6"></div>
          <div className="flex justify-between items-center gap-4">
            <span className="pixel-text text-cyan-300 text-base md:text-xl truncate max-w-[60%]">{player2Name}</span>
            <span className="pixel-text text-cyan-500 text-3xl md:text-5xl font-bold glow-text-cyan flex-shrink-0">{player2Score}</span>
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={onPlayAgain}
            className="flex-1 bg-gradient-to-br from-green-500 to-green-600 hover:from-green-400 hover:to-green-500 text-white font-bold py-5 px-8 rounded-xl transition-all transform hover:scale-105 shadow-lg hover:shadow-green-500/50 flex items-center justify-center gap-3 pixel-text text-base border-3 border-black/30"
          >
            <RotateCcw size={24} />
            PLAY AGAIN
          </button>
          <button
            onClick={onBackToMenu}
            className="flex-1 bg-gradient-to-br from-pink-500 to-pink-600 hover:from-pink-400 hover:to-pink-500 text-white font-bold py-5 px-8 rounded-xl transition-all transform hover:scale-105 shadow-lg hover:shadow-pink-500/50 flex items-center justify-center gap-3 pixel-text text-base border-3 border-black/30"
          >
            <Home size={24} />
            MENU
          </button>
        </div>
      </div>
    </div>
  );
}
