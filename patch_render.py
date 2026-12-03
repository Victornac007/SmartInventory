import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

content = re.sub(
    r"\{activeModule === 'users' && canManageUsers && \(",
    r'''{activeModule === 'auditLogs' && canManageUsers && (
              <motion.div 
                key="auditLogs"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="h-full max-w-[1400px] mx-auto p-4 md:p-8 space-y-6 overflow-y-auto"
              >
                <AuditLogsView auditLogs={auditLogs} isDark={isDark} />
              </motion.div>
            )}

            {activeModule === 'users' && canManageUsers && (''',
    content
)

with open('src/App.tsx', 'w') as f:
    f.write(content)
