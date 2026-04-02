import { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

type OptionValue = string | number | boolean;

interface Option {
  value: OptionValue;
  label: string;
}

interface CustomSelectProps {
  options: Option[];
  value: OptionValue;
  onChange: (value: OptionValue) => void;
}

export default function CustomSelect({ options, value, onChange }: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(opt => opt.value === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (selectRef.current && !selectRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative w-full" ref={selectRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 bg-purple-950/50 border-2 border-cyan-500/50 rounded-lg text-cyan-100 flex items-center justify-between hover:border-cyan-400 hover:bg-purple-900/50 transition-all focus:outline-none focus:ring-2 focus:ring-cyan-400 pixel-text text-[10px] shadow-[0_0_10px_rgba(6,182,212,0.3)]"
      >
        <span className="font-bold">{selectedOption?.label}</span>
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-purple-950/95 border-2 border-pink-500/50 rounded-lg shadow-[0_0_30px_rgba(236,72,153,0.5)] overflow-hidden animate-slideDown backdrop-blur-sm">
          {options.map((option) => (
            <button
              key={String(option.value)}
              type="button"
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
              }}
              className={`w-full px-3 py-2 text-left transition-all pixel-text text-[10px] border-b border-purple-800/30 last:border-b-0 ${
                option.value === value
                  ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold shadow-[inset_0_0_10px_rgba(236,72,153,0.5)]'
                  : 'text-cyan-100 hover:bg-purple-800/50 font-semibold hover:text-pink-300'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
