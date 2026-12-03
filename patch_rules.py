with open('firestore.rules', 'r') as f:
    content = f.read()

target = """    match /tenants/{tenantId}/access_logs/{logId} {
      allow read: if isSignedIn() && isTenantUser(tenantId) && (getUserRole() in ['admin', 'superadmin', 'editor']);
      allow create: if isSignedIn() && isTenantUser(tenantId) && isValidAccessLog(incoming());
      allow update, delete: if isSuperAdmin();
    }"""

replacement = """    match /tenants/{tenantId}/access_logs/{logId} {
      allow read: if isSignedIn() && isTenantUser(tenantId) && (getUserRole() in ['admin', 'superadmin', 'editor']);
      allow create: if isSignedIn() && isTenantUser(tenantId) && isValidAccessLog(incoming());
      allow update, delete: if isSuperAdmin();
    }
    match /tenants/{tenantId}/audit_logs/{logId} {
      allow read: if isSignedIn() && isTenantUser(tenantId) && (getUserRole() in ['admin', 'superadmin', 'editor']);
      allow create: if isSignedIn() && isTenantUser(tenantId);
      allow update, delete: if isSuperAdmin();
    }"""

if target in content:
    content = content.replace(target, replacement)
    with open('firestore.rules', 'w') as f:
        f.write(content)
    print("Replaced!")
else:
    print("Not found!")
