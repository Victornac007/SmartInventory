with open('src/App.tsx', 'r') as f:
    content = f.read()

target = "<AuditLogsView auditLogs={auditLogs} isDark={isDark} />"
replacement = "<AuditLogsView auditLogs={auditLogs} accessLogs={accessLogs} isDark={isDark} />"

if target in content:
    content = content.replace(target, replacement)
    with open('src/App.tsx', 'w') as f:
        f.write(content)
    print("Replaced in App.tsx")
else:
    print("Not found in App.tsx")
