import { X } from 'lucide-react';

interface HowToPlayProps {
  onClose: () => void;
}

export default function HowToPlay({ onClose }: HowToPlayProps) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="arcade-screen rounded-2xl p-8 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto border-4 border-cyan-400/30">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl pixel-text glow-text-cyan">
            How to Play
          </h2>
          <button
            onClick={onClose}
            className="text-cyan-400/60 hover:text-cyan-400 transition-colors"
          >
            <X size={28} />
          </button>
        </div>

        <div className="space-y-6 text-cyan-100">
          <div>
            <h3 className="text-xl pixel-text glow-text-orange mb-3">Objective</h3>
            <p className="leading-relaxed text-sm pixel-text">
              Complete more boxes than your opponent by drawing lines between dots.
              The player with the most boxes at the end wins!
            </p>
          </div>

          <div>
            <h3 className="text-xl pixel-text glow-text-orange mb-3">How to Play</h3>
            <ol className="list-decimal list-inside space-y-2 leading-relaxed text-sm pixel-text">
              <li>Players take turns clicking or dragging lines between dots.</li>
              <li>When you complete the fourth side of a box, you capture it and it gets filled with your color.</li>
              <li>When you complete a box, you get another turn immediately.</li>
              <li>The game continues until all boxes are completed.</li>
              <li>The player with the most boxes wins!</li>
            </ol>
          </div>

          <div>
            <h3 className="text-xl pixel-text glow-text-orange mb-3">Strategy Tips</h3>
            <ul className="list-disc list-inside space-y-2 leading-relaxed text-sm pixel-text">
              <li>Try to avoid giving your opponent the opportunity to complete boxes.</li>
              <li>Plan ahead - sometimes it's better to sacrifice a box to set up bigger chains.</li>
              <li>In the endgame, chains of boxes can be very powerful!</li>
              <li>The player who completes the first box doesn't always win.</li>
            </ul>
          </div>

          <div className="pt-4">
            <button
              onClick={onClose}
              className="w-full bg-cyan-500 hover:bg-cyan-400 text-white pixel-text py-3 px-6 rounded-lg transition-all shadow-lg hover:shadow-cyan-500/50 text-sm"
            >
              Got it!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
