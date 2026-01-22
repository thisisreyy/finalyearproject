import { User } from 'lucide-react';

interface PlayerAvatarProps {
  name: string;
  score: number;
  color: string;
  isActive: boolean;
}

export default function PlayerAvatar({ name, score, color, isActive }: PlayerAvatarProps) {
  return (
    <div
      className={`flex items-center gap-4 px-6 py-4 rounded-2xl transition-all ${
        isActive
          ? 'bg-green-800/50 ring-4 ring-yellow-300 scale-105 shadow-xl'
          : 'bg-green-900/30'
      }`}
    >
      <div className={`${color} w-12 h-12 rounded-full flex items-center justify-center shadow-lg`}>
        <User size={24} className="text-white" />
      </div>
      <div>
        <div className="text-yellow-100 font-bold text-xl chalk-text">{name}</div>
        <div className="text-yellow-100/80 text-lg chalk-text">Score: {score}</div>
      </div>
    </div>
  );
}
