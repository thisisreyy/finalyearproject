interface SettingsModalProps {
  isMusicEnabled: boolean;
  isSfxEnabled: boolean;
  onMusicToggle: (enabled: boolean) => void;
  onSfxToggle: (enabled: boolean) => void;
  onClose: () => void;
}

export default function SettingsModal({
  isMusicEnabled,
  isSfxEnabled,
  onMusicToggle,
  onSfxToggle,
  onClose,
}: SettingsModalProps) {
  return (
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
              onClick={() => onMusicToggle(!isMusicEnabled)}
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
              onClick={() => onSfxToggle(!isSfxEnabled)}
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
          onClick={onClose}
          className="w-full arcade-button bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-[0_0_20px_rgba(236,72,153,0.5)] text-[10px]"
        >
          CLOSE
        </button>
      </div>
    </div>
  );
}
