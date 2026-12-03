with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

target = """    if (currentUserProfile?.role === 'admin' || currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'editor') {
      unsubs.push(
        onSnapshot(collection(db, `${tenantPath}/access_logs`), (snap) => {
          setAccessLogs(snap.docs.map(doc => doc.data() as AccessLog));
        }, err => handleFirestoreError(err, OperationType.LIST, 'access_logs'))
      );
    }"""

replacement = """    if (currentUserProfile?.role === 'admin' || currentUserProfile?.role === 'superadmin' || currentUserProfile?.role === 'editor') {
      unsubs.push(
        onSnapshot(collection(db, `${tenantPath}/access_logs`), (snap) => {
          setAccessLogs(snap.docs.map(doc => doc.data() as AccessLog));
        }, err => handleFirestoreError(err, OperationType.LIST, 'access_logs'))
      );
      unsubs.push(
        onSnapshot(collection(db, `${tenantPath}/audit_logs`), (snap) => {
          setAuditLogs(snap.docs.map(doc => doc.data() as AuditLog));
        }, err => handleFirestoreError(err, OperationType.LIST, 'audit_logs'))
      );
    }"""

if target in content:
    content = content.replace(target, replacement)
    with open('src/hooks/useFirebaseSync.ts', 'w') as f:
        f.write(content)
    print("Replaced!")
else:
    print("Not found!")
