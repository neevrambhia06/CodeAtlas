'use client';
import { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const hasDarkClass = document.documentElement.classList.contains('dark');
    setIsDark(hasDarkClass);
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    }
  };

  if (!mounted) {
    return (
      <div className={`w-9 h-9 rounded-xl border border-bordercolor flex items-center justify-center opacity-40 ${className}`}>
        <Sun size={16} />
      </div>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className={`w-9 h-9 rounded-xl border border-bordercolor hover:border-borderstrong bg-surface hover:bg-surfaceraised text-textmuted hover:text-textmain flex items-center justify-center transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none ${className}`}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <Sun size={16} className="text-accent animate-fade-in" />
      ) : (
        <Moon size={16} className="text-primary animate-fade-in" />
      )}
    </button>
  );
}
