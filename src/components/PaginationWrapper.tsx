import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../lib/utils';

interface PaginationWrapperProps<T> {
  data: T[];
  itemsPerPage?: number;
  render: (paginatedData: T[]) => React.ReactNode;
  isDark: boolean;
}

export function PaginationWrapper<T>({ data, itemsPerPage = 20, render, isDark }: PaginationWrapperProps<T>) {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(data.length / itemsPerPage);

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const startIdx = (currentPage - 1) * itemsPerPage;
  const currentData = data.slice(startIdx, startIdx + itemsPerPage);

  return (
    <div className="flex flex-col gap-4">
      {render(currentData)}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-4 mt-2 px-2 dark:border-white/10">
          <p className={cn("text-xs font-bold uppercase tracking-widest hidden sm:block", isDark ? "text-gray-300" : "text-gray-600")}>
            Mostrando {startIdx + 1} - {Math.min(startIdx + itemsPerPage, data.length)} de {data.length}
          </p>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className={cn(
                "p-2 rounded-lg transition-colors font-bold",
                currentPage === 1 
                  ? "opacity-40 cursor-not-allowed" 
                  : isDark ? "hover:bg-white/10 active:bg-white/20 text-white" : "hover:bg-gray-100 active:bg-gray-200 text-gray-800"
              )}
            >
              <ChevronLeft size={18} />
            </button>
            <span className={cn("text-sm font-bold", isDark ? "text-gray-200" : "text-gray-700")}>
              Página {currentPage} de {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className={cn(
                "p-2 rounded-lg transition-colors font-bold",
                currentPage === totalPages 
                  ? "opacity-50 cursor-not-allowed" 
                  : isDark ? "hover:bg-white/10 active:bg-white/20" : "hover:bg-gray-100 active:bg-gray-200"
              )}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
