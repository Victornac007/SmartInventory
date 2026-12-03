with open('src/components/SuperAdminDashboard.tsx', 'r') as f:
    content = f.read()

if 'hasRole' not in content:
    content = content.replace("import { cn }", "import { hasRole } from '../lib/permissions';\nimport { cn }")

content = content.replace("u.role === 'admin'", "hasRole(u, 'admin')")
content = content.replace("u.role === 'superadmin'", "hasRole(u, 'superadmin')")

with open('src/components/SuperAdminDashboard.tsx', 'w') as f:
    f.write(content)
print("Updated SuperAdminDashboard.tsx")
