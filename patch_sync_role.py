with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

if 'hasRole' not in content:
    content = content.replace("import { hasPermission } from '../lib/permissions'", "import { hasPermission, hasRole } from '../lib/permissions'")

content = content.replace("currentUserProfile?.role === 'admin'", "hasRole(currentUserProfile, 'admin')")
content = content.replace("currentUserProfile?.role === 'superadmin'", "hasRole(currentUserProfile, 'superadmin')")
content = content.replace("currentUserProfile.role === 'superadmin'", "hasRole(currentUserProfile, 'superadmin')")
content = content.replace("currentUserProfile?.role === 'editor'", "hasRole(currentUserProfile, 'editor')")

with open('src/hooks/useFirebaseSync.ts', 'w') as f:
    f.write(content)
print("Updated useFirebaseSync.ts roles")
