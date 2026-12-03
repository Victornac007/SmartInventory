with open('firestore.rules', 'r') as f:
    content = f.read()

old_rule = """    match /invitations/{invitationId} {
      allow read: if request.auth != null && (
        isSuperAdmin() || 
        (existing() != null && existing().tenantId == getUserTenantId()) ||
        invitationId == request.auth.token.email.lower()
      );
      allow write: if request.auth != null && (
        isSuperAdmin() || 
        (getUserRole() == 'admin' && incoming().tenantId == getUserTenantId())
      );
    }"""

new_rule = """    match /invitations/{invitationId} {
      allow read: if request.auth != null && (
        isSuperAdmin() || 
        (existing() != null && existing().tenantId == getUserTenantId()) ||
        invitationId == request.auth.token.email.lower()
      );
      allow create, update: if request.auth != null && (
        isSuperAdmin() || 
        (getUserRole() == 'admin' && incoming().tenantId == getUserTenantId())
      );
      allow delete: if request.auth != null && (
        isSuperAdmin() || 
        (getUserRole() == 'admin' && existing().tenantId == getUserTenantId()) ||
        invitationId == request.auth.token.email.lower()
      );
    }"""

content = content.replace(old_rule, new_rule)

with open('firestore.rules', 'w') as f:
    f.write(content)

print("Fixed firestore.rules for invitations")
