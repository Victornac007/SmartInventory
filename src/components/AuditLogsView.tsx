import React, { useState } from 'react';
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
    <div className={cn("rounded-3xl p-6 md:p-8 shadow-xl min-h-[60vh] flex flex-col", isDark ? "glass-card border border-white/10" : "bg-white border border-gray-200")}>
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
          <button
            onClick={() => setActiveTab('audit')}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all",
              activeTab === 'audit' 
                ? "bg-brand-gold text-brand-blue-dark shadow-sm" 
                : (isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-950")
            )}
          >
            <ShieldAlert size={16} />
            Acciones Críticas ({filteredAuditLogs.length})
          </button>
          <button
            onClick={() => setActiveTab('access')}
            className={cn(
              "px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-all",
              activeTab === 'access' 
                ? "bg-brand-gold text-brand-blue-dark shadow-sm" 
                : (isDark ? "text-slate-300 hover:text-white" : "text-slate-700 hover:text-slate-950")
            )}
          >
            <Activity size={16} />
            Inicios de Sesión ({filteredAccessLogs.length})
          </button>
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

      <div className="flex-1 overflow-x-auto">
        {activeTab === 'audit' ? (
          <>
            <PaginationWrapper 
              data={filteredAuditLogs} 
              itemsPerPage={15} 
              isDark={isDark} 
              render={(paginatedData) => (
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
                            <span className="font-mono">{new Date(log.timestamp).toLocaleString('es-CL')}</span>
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
                            "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                            log.action.includes('DELETE') ? "bg-red-500/15 text-red-700 dark:text-red-400" : "bg-blue-500/15 text-blue-700 dark:text-blue-400"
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
                            <span className="font-mono">{new Date(log.timestamp).toLocaleString('es-CL')}</span>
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
                            "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                            log.role === 'admin' ? "bg-purple-500/15 text-purple-700 dark:text-purple-400" :
                            log.role === 'superadmin' ? "bg-red-500/15 text-red-700 dark:text-red-400" :
                            "bg-slate-500/15 text-slate-700 dark:text-slate-300"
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
              )}
            />
            {filteredAccessLogs.length === 0 && (
              <div className={cn("text-center py-12", isDark ? "text-slate-300" : "text-slate-600")}>
                No se encontraron registros de acceso.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
