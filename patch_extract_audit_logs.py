import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

content = re.sub(
    r'accessLogs = \[\],',
    r'accessLogs = [],\n    auditLogs = [],',
    content
)

with open('src/App.tsx', 'w') as f:
    f.write(content)
