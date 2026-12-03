with open('src/components/TablesView.tsx', 'r') as f:
    content = f.read()

import re
# Ensure hasRole is imported
if 'hasRole' not in content:
    content = content.replace("hasPermission } from '../lib/permissions'", "hasPermission, hasRole } from '../lib/permissions'")

content = content.replace("userProfile?.role === 'admin'", "hasRole(userProfile, 'admin')")
content = content.replace("userProfile?.role === 'superadmin'", "hasRole(userProfile, 'superadmin')")
content = content.replace("userProfile?.role === 'waiter'", "hasRole(userProfile, 'waiter')")
content = content.replace("userProfile?.role === 'cashier'", "hasRole(userProfile, 'cashier')")

with open('src/components/TablesView.tsx', 'w') as f:
    f.write(content)
print("Updated TablesView.tsx")
