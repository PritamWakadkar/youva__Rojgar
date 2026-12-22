import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeToggleButton = () => {
  const { isDark, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="h-9 rounded-full inline-flex items-center gap-1 p-1 border transition-all cursor-pointer shrink-0"
      style={{
        backgroundColor: isDark ? '#FFFFFF' : '#111111',
        color: isDark ? '#111111' : '#FFFFFF',
        borderColor: isDark ? '#FFFFFF' : '#111111',
      }}
      aria-label={isDark ? 'Switch to White mode' : 'Switch to Black mode'}
    >
      <span
        className="w-7 h-7 rounded-full flex items-center justify-center"
        style={!isDark ? { backgroundColor: '#FFFFFF', color: '#111111' } : { opacity: 0.55 }}
      >
        <Sun className="w-3.5 h-3.5" />
      </span>
      <span className="text-[11px] font-bold px-1 hidden sm:inline">{isDark ? 'Black' : 'White'}</span>
      <span
        className="w-7 h-7 rounded-full flex items-center justify-center"
        style={isDark ? { backgroundColor: '#111111', color: '#FFFFFF' } : { opacity: 0.55 }}
      >
        <Moon className="w-3.5 h-3.5" />
      </span>
    </button>
  );
};
