with open('src/App.tsx', 'r') as f:
    content = f.read()

content = content.replace("hasPermission } from './lib/permissions'", "hasPermission, hasRole } from './lib/permissions'")

target = """  const role = currentUserProfile?.role || 'readonly';
  const isSuperAdmin = role === 'superadmin';
  const isAdmin = role === 'admin';"""

replacement = """  const role = currentUserProfile?.role || 'readonly';
  const isSuperAdmin = hasRole(currentUserProfile, 'superadmin');
  const isAdmin = hasRole(currentUserProfile, 'admin');"""

if target in content:
    content = content.replace(target, replacement)
    print("Replaced isSuperAdmin/isAdmin")
else:
    print("Not found isSuperAdmin block")

with open('src/App.tsx', 'w') as f:
    f.write(content)
