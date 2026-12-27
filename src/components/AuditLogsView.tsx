import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AuditLog, AccessLog } from '../types';
import { Search, ShieldAlert, Clock, User, FileText, Activity } from 'lucide-react';
import { cn } from '../lib/utils';
import { PaginationWrapper } from './PaginationWrapper';

interface AuditLogsViewProps {
  auditLogs: AuditLog[];
  accessLogs?: AccessLog[];
  isDark: boolean;
}

export function AuditLogsView({ auditLogs, accessLogs = [], isDark }: AuditLogsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'audit' | 'access'>('audit');

  const filteredAuditLogs = auditLogs.filter(log =>
    log.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.details.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredAccessLogs = accessLogs.filter(log =>
    log.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (log.userAgent && log.userAgent.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className={cn("rounded-3xl p-6 md:p-8 min-h-[60vh] flex flex-col apple-card", isDark ? "glass-card border border-white/10" : "bg-white border border-gray-200")}>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold font-display flex items-center gap-3">
            <ShieldAlert className="text-brand-gold" size={32} />
            Registros de Auditoría y Acceso
          </h2>
          <p className={cn("mt-2", isDark ? "text-slate-300" : "text-slate-600")}>
            Historial de acciones críticas e inicios de sesión del sistema
          </p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex bg-black/5 dark:bg-white/5 p-1 rounded-xl">
          {(
            [
              { id: 'audit', label: `Acciones Críticas (${filteredAuditLogs.length})`, icon: ShieldAlert },
              { id: 'access', label: `Inicios de Sesión (${filteredAccessLogs.length})`, icon: Activity },
            ] as const
          ).map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer",
                  isActive
                    ? "text-on-accent"
                    : (isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-950")
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="audit-active-tab"
                    aria-hidden="true"
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-brand-gold shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex-1 relative">
          <Search className={cn("absolute left-4 top-1/2 -translate-y-1/2", isDark ? "text-slate-300" : "text-slate-500")} size={20} />
          <input
            type="text"
            placeholder="Buscar por usuario, detalles, rol..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={cn(
              "w-full pl-12 pr-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-brand-gold focus:border-brand-gold transition-all text-sm",
              isDark
                ? "bg-black/20 border-white/10 text-white placeholder-slate-400"
                : "bg-gray-50 border-gray-200 text-gray-900 placeholder-slate-500"
            )}
          />
        </div>
      </div>

      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 12, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1, transitionEnd: { transform: 'none' } }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="flex-1"
      >
        {activeTab === 'audit' ? (
          <>
            <PaginationWrapper 
              data={filteredAuditLogs} 
              itemsPerPage={15} 
              isDark={isDark} 
              render={(paginatedData) => (
                <>
                  {/* Mobile cards */}
                  <div className="grid grid-cols-1 gap-3 md:hidden">
                    {paginatedData.map((log) => (
                      <div
                        key={log.id}
                        className={cn(
                          "p-4 rounded-2xl border space-y-2.5",
                          isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className={cn("text-sm font-semibold truncate", isDark ? "text-white" : "text-slate-900")}>{log.userEmail}</p>
                            <div className={cn("flex items-center gap-1.5 text-xs font-mono tabular-nums mt-0.5", isDark ? "text-slate-400" : "text-slate-500")}>
                              <Clock size={12} className="shrink-0" />
                              <span>{new Date(log.timestamp).toLocaleString('es-CL')}</span>
                            </div>
                          </div>
                          <span className={cn(
                            "text-[11px] font-bold uppercase tracking-wide shrink-0",
                            log.action.includes('DELETE') ? "text-red-600 dark:text-red-400" : "text-blue-700 dark:text-blue-400"
                          )}>
                            {log.action}
                          </span>
                        </div>
                        <p className={cn("text-xs leading-relaxed break-words pt-2 border-t", isDark ? "text-slate-300 border-white/10" : "text-slate-700 border-slate-200")}>
                          {log.details}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[800px]">
                      <thead>
                        <tr className={isDark ? "border-b border-white/10" : "border-b border-gray-200"}>
                          <th className={cn("py-4 px-4 font-bold text-xs uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-600")}>Fecha / Hora</th>
                          <th className={cn("py-4 px-4 font-bold text-xs uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-600")}>Usuario</th>
                          <th className={cn("py-4 px-4 font-bold text-xs uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-600")}>Acción</th>
                          <th className={cn("py-4 px-4 font-bold text-xs uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-600")}>Detalles</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-white/10">
                        {paginatedData.map((log) => (
                          <tr key={log.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2 text-sm">
                                <Clock size={14} className={isDark ? "text-slate-300" : "text-slate-500"} />
                                <span className="font-mono tabular-nums">{new Date(log.timestamp).toLocaleString('es-CL')}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2 text-sm">
                                <User size={14} className={isDark ? "text-slate-300" : "text-slate-500"} />
                                <span className="font-medium">{log.userEmail}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className={cn(
                                "text-[11px] font-bold uppercase tracking-wider",
                                log.action.includes('DELETE') ? "text-red-700 dark:text-red-400" : "text-blue-700 dark:text-blue-400"
                              )}>
                                {log.action}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2 text-sm max-w-sm truncate" title={log.details}>
                                <FileText size={14} className={cn("shrink-0", isDark ? "text-slate-300" : "text-slate-500")} />
                                <span className="truncate">{log.details}</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            />
            {filteredAuditLogs.length === 0 && (
              <div className={cn("text-center py-12", isDark ? "text-slate-300" : "text-slate-600")}>
                No se encontraron registros de auditoría.
              </div>
            )}
          </>
        ) : (
          <>
            <PaginationWrapper 
              data={filteredAccessLogs} 
              itemsPerPage={15} 
              isDark={isDark} 
              render={(paginatedData) => (
                <>
                  {/* Mobile cards */}
                  <div className="grid grid-cols-1 gap-3 md:hidden">
                    {paginatedData.map((log) => (
                      <div
                        key={log.id}
                        className={cn(
                          "p-4 rounded-2xl border space-y-2.5",
                          isDark ? "bg-white/[0.03] border-white/10" : "bg-slate-50 border-slate-200"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className={cn("text-sm font-semibold truncate", isDark ? "text-white" : "text-slate-900")}>{log.displayName}</p>
                            <p className={cn("text-xs truncate", isDark ? "text-slate-400" : "text-slate-600")}>{log.email}</p>
                          </div>
                          <span className={cn(
                            "text-[11px] font-bold uppercase tracking-wide shrink-0",
                            log.role === 'admin' ? "text-purple-700 dark:text-purple-400" :
                            log.role === 'superadmin' ? "text-red-700 dark:text-red-400" :
                            "text-slate-600 dark:text-slate-300"
                          )}>
                            {log.role}
                          </span>
                        </div>
                        <div className={cn("pt-2 border-t flex flex-col gap-1 text-xs", isDark ? "border-white/10 text-slate-400" : "border-slate-200 text-slate-500")}>
                          <div className="flex items-center gap-1.5 font-mono tabular-nums">
                            <Clock size={12} className="shrink-0" />
                            <span>{new Date(log.timestamp).toLocaleString('es-CL')}</span>
                          </div>
                          <p className="text-[11px] line-clamp-2 break-words">{log.userAgent || 'Dispositivo no registrado'}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[800px]">
                      <thead>
                        <tr className={isDark ? "border-b border-white/10" : "border-b border-gray-200"}>
                          <th className={cn("py-4 px-4 font-bold text-xs uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-600")}>Fecha / Hora</th>
                          <th className={cn("py-4 px-4 font-bold text-xs uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-600")}>Usuario</th>
                          <th className={cn("py-4 px-4 font-bold text-xs uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-600")}>Rol</th>
                          <th className={cn("py-4 px-4 font-bold text-xs uppercase tracking-wider", isDark ? "text-slate-300" : "text-slate-600")}>Dispositivo (User Agent)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-white/10">
                        {paginatedData.map((log) => (
                          <tr key={log.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2 text-sm">
                                <Clock size={14} className={isDark ? "text-slate-300" : "text-slate-500"} />
                                <span className="font-mono tabular-nums">{new Date(log.timestamp).toLocaleString('es-CL')}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2 text-sm">
                                <User size={14} className="text-brand-gold" />
                                <div className="flex flex-col">
                                  <span className={cn("font-bold leading-tight", isDark ? "text-white" : "text-slate-900")}>{log.displayName}</span>
                                  <span className={cn("text-xs", isDark ? "text-slate-300" : "text-slate-600")}>{log.email}</span>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className={cn(
                                "text-[11px] font-bold uppercase tracking-wider",
                                log.role === 'admin' ? "text-purple-700 dark:text-purple-400" :
                                log.role === 'superadmin' ? "text-red-700 dark:text-red-400" :
                                "text-slate-700 dark:text-slate-300"
                              )}>
                                {log.role}
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <div className={cn("flex items-center gap-2 text-xs max-w-sm truncate", isDark ? "text-slate-300" : "text-slate-600")} title={log.userAgent}>
                                <span className="truncate">{log.userAgent || 'No registrado'}</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            />
            {filteredAccessLogs.length === 0 && (
              <div className={cn("text-center py-12", isDark ? "text-slate-300" : "text-slate-600")}>
                No se encontraron registros de acceso.
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
