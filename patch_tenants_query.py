with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

target = """      unsubs.push(onSnapshot(collection(db, 'tenants'), (snap) => {
        setTenants(snap.docs.map(doc => doc.data() as Tenant));
      }, err => handleFirestoreError(err, OperationType.LIST, 'tenants')));"""

replacement = """      const tenantsQuery = currentUserProfile.role === 'superadmin' 
        ? collection(db, 'tenants') 
        : (currentUserProfile.tenantId ? query(collection(db, 'tenants'), where('id', '==', currentUserProfile.tenantId)) : null);
      if (tenantsQuery) {
        unsubs.push(onSnapshot(tenantsQuery, (snap) => {
          setTenants(snap.docs.map(doc => doc.data() as Tenant));
        }, err => handleFirestoreError(err, OperationType.LIST, 'tenants')));
      }"""

if target in content:
    content = content.replace(target, replacement)
    with open('src/hooks/useFirebaseSync.ts', 'w') as f:
        f.write(content)
    print("Replaced!")
else:
    print("Not found")
