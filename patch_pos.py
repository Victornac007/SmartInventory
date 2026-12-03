with open('src/components/POSCashRegisterModal.tsx', 'r') as f:
    content = f.read()

if 'hasRole' not in content:
    content = content.replace("hasPermission } from '../lib/permissions'", "hasPermission, hasRole } from '../lib/permissions'")
    # fallback if hasPermission is not imported
    if "import { hasRole" not in content:
        content = content.replace("import { cn }", "import { hasRole } from '../lib/permissions';\nimport { cn }")

content = content.replace("currentUserProfile?.role === 'admin'", "hasRole(currentUserProfile, 'admin')")
content = content.replace("currentUserProfile?.role === 'superadmin'", "hasRole(currentUserProfile, 'superadmin')")

with open('src/components/POSCashRegisterModal.tsx', 'w') as f:
    f.write(content)
print("Updated POSCashRegisterModal.tsx")
