import re

with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

# Add auditLogs state
content = re.sub(
    r'const \[accessLogs, setAccessLogs\] = useState<AccessLog\[\]>\(\[\]\);',
    r'const [accessLogs, setAccessLogs] = useState<AccessLog[]>([]);\n  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);',
    content
)

# Add auditLogs snapshot
content = re.sub(
    r'onSnapshot\(collection\(db, `\$\{tenantPath\}/access_logs`\), \(snap\) => \{\n\s*setAccessLogs\(snap\.docs\.map\(doc => \(\{ id: doc\.id, \.\.\.doc\.data\(\) \}\) as AccessLog\)\);\n\s*\}\)',
    r'''onSnapshot(collection(db, `${tenantPath}/access_logs`), (snap) => {
          setAccessLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }) as AccessLog));
        });
        onSnapshot(collection(db, `${tenantPath}/audit_logs`), (snap) => {
          setAuditLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() }) as AuditLog));
        })''',
    content
)

# Add auditLogs in return
content = re.sub(
    r'accessLogs: accessLogs\.sort\(\(a, b\) => new Date\(b\.timestamp\)\.getTime\(\) - new Date\(a\.timestamp\)\.getTime\(\)\),',
    r'accessLogs: accessLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),\n    auditLogs: auditLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),',
    content
)

# Add addAuditLog
content = re.sub(
    r'const addProduct = async \(product: Product\) => {',
    r'''const addAuditLog = async (action: string, details: string) => {
    if (!currentUserProfile || !currentUserProfile.tenantId) return;
    const logId = 'al_' + Date.now();
    await setDoc(doc(db, `tenants/${currentUserProfile.tenantId}/audit_logs/${logId}`), {
      id: logId,
      userId: currentUserProfile.id,
      userEmail: currentUserProfile.email,
      action,
      details,
      timestamp: new Date().toISOString()
    });
  };

  const addProduct = async (product: Product) => {''',
    content
)

# Add it to the returned object
content = re.sub(
    r'addProduct,',
    r'addAuditLog,\n    addProduct,',
    content
)


with open('src/hooks/useFirebaseSync.ts', 'w') as f:
    f.write(content)
