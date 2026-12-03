with open('src/components/FinanceView.tsx', 'r') as f:
    content = f.read()

if 'hasRole' not in content:
    content = content.replace("import { cn }", "import { hasRole } from '../lib/permissions';\nimport { cn }")

content = content.replace("currentUserProfile?.role === 'superadmin'", "hasRole(currentUserProfile, 'superadmin')")

with open('src/components/FinanceView.tsx', 'w') as f:
    f.write(content)
print("Updated FinanceView.tsx")
