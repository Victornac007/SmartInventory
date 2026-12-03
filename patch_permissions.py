import os

with open('src/lib/permissions.ts', 'r') as f:
    content = f.read()

new_content = """import { UserProfile, Permission, DEFAULT_ROLE_PERMISSIONS, UserRole } from '../types';

export function hasPermission(userProfile: UserProfile | null, permission: Permission): boolean {
  if (!userProfile) return false;
  if (userProfile.role === 'superadmin' || userProfile.roles?.includes('superadmin')) return true;
  
  if (userProfile.customPermissions && userProfile.customPermissions.length > 0) {
    return userProfile.customPermissions.includes(permission);
  }
  
  let combinedPermissions: Permission[] = [];
  if (userProfile.roles && userProfile.roles.length > 0) {
    userProfile.roles.forEach(r => {
      combinedPermissions = [...combinedPermissions, ...(DEFAULT_ROLE_PERMISSIONS[r] || [])];
    });
  } else {
    combinedPermissions = DEFAULT_ROLE_PERMISSIONS[userProfile.role] || [];
  }
  
  return combinedPermissions.includes(permission);
}

export function hasRole(userProfile: UserProfile | null, role: UserRole): boolean {
  if (!userProfile) return false;
  return userProfile.role === role || (userProfile.roles || []).includes(role);
}
"""

with open('src/lib/permissions.ts', 'w') as f:
    f.write(new_content)
print("Updated permissions.ts")
