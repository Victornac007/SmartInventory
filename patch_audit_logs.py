import re

with open('src/components/AuditLogsView.tsx', 'r') as f:
    content = f.read()

content = re.sub(
    r'<PaginationWrapper\s*items=\{filteredLogs\}\s*itemsPerPage=\{15\}\s*renderItem=\{\(log\) => \(\s*<tr key=\{log\.id\}.*?</tr>\s*\)\s*\}\s*/>',
    r'''<PaginationWrapper
               data={filteredLogs}
               itemsPerPage={15}
               isDark={isDark}
               render={(paginatedData) => (
                 <>
                   {paginatedData.map((log) => (
                     <tr key={log.id} className={cn("hover:bg-black/5 dark:hover:bg-white/5 transition-colors")}>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-sm">
                            <Clock size={14} className="text-gray-400" />
                            <span className="font-mono">{new Date(log.timestamp).toLocaleString('es-CL')}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-sm">
                            <User size={14} className="text-gray-400" />
                            <span>{log.userEmail}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className={cn(
                            "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                            log.action.includes('DELETE') ? "bg-red-500/10 text-red-500" : "bg-blue-500/10 text-blue-500"
                          )}>
                            {log.action}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2 text-sm max-w-sm truncate" title={log.details}>
                            <FileText size={14} className="text-gray-400 shrink-0" />
                            <span className="truncate">{log.details}</span>
                          </div>
                        </td>
                      </tr>
                   ))}
                 </>
               )}
            />''',
    content, flags=re.DOTALL
)

with open('src/components/AuditLogsView.tsx', 'w') as f:
    f.write(content)
