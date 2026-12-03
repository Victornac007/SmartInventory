import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

content = re.sub(
    r"const \[activeModule, setActiveModule\] = useState\<'dashboard' \| 'inventory' \| 'suppliers' \| 'users' \| 'pos' \| 'finances' \| 'tables' \| 'kitchen' \| 'menu' \| 'mostrador' \| 'monitor' \| 'printers' \| 'customers' \| 'landing_preview'\>\('dashboard'\);",
    r"const [activeModule, setActiveModule] = useState<'dashboard' | 'inventory' | 'suppliers' | 'users' | 'pos' | 'finances' | 'tables' | 'kitchen' | 'menu' | 'mostrador' | 'monitor' | 'printers' | 'customers' | 'landing_preview' | 'auditLogs'>('dashboard');",
    content
)

with open('src/App.tsx', 'w') as f:
    f.write(content)
