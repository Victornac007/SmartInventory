import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import { cn } from '../../lib/utils';

interface SearchBarProps {
  id?: string;
  searchTerm: string;
  onSearchChange: (value: string) => void;
  isDark: boolean;
  placeholder?: string;
}

export function SearchBar({ id, searchTerm, onSearchChange, isDark, placeholder = "Buscar..." }: SearchBarProps) {
  const [localValue, setLocalValue] = useState(searchTerm);

  useEffect(() => {
    setLocalValue(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    const handler = setTimeout(() => {
      onSearchChange(localValue);
    }, 200);

    return () => clearTimeout(handler);
  }, [localValue, onSearchChange]);

  return (
    <div className="relative flex-1 w-full">
      <Search className={cn("absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none", isDark ? "text-slate-300" : "text-slate-600")} size={18} aria-hidden="true" />
      <input 
        id={id}
        type="text" 
        aria-label={placeholder}
        placeholder={placeholder}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        className={cn(
          "w-full pl-12 pr-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-brand-gold/20 transition-all",
          isDark 
            ? "bg-brand-blue-dark border-white/10 text-white placeholder:text-slate-400" 
            : "bg-gray-50 border-gray-200 text-gray-900 placeholder:text-slate-500"
        )}
      />
    </div>
  );
}
