import re

with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

# Add addAuditLog
content = re.sub(
    r'addProduct: async \(val: Product\) => \{',
    r'''addAuditLog: async (action: string, details: string) => {
      if (!user || !currentUserProfile?.tenantId) return;
      const logId = 'al_' + Date.now();
      try {
        await setDoc(doc(db, `tenants/${currentUserProfile.tenantId}/audit_logs`, logId), {
          id: logId,
          userId: currentUserProfile.id,
          userEmail: currentUserProfile.email,
          action,
          details,
          timestamp: new Date().toISOString()
        });
      } catch(e) {
        console.error("Failed to add audit log", e);
      }
    },
    addProduct: async (val: Product) => {''',
    content
)

with open('src/hooks/useFirebaseSync.ts', 'w') as f:
    f.write(content)
