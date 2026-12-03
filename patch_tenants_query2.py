with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

target = """      const tenantsQuery = currentUserProfile.role === 'superadmin' 
        ? collection(db, 'tenants') 
        : (currentUserProfile.tenantId ? query(collection(db, 'tenants'), where('id', '==', currentUserProfile.tenantId)) : null);
      if (tenantsQuery) {
        unsubs.push(onSnapshot(tenantsQuery, (snap) => {
          setTenants(snap.docs.map(doc => doc.data() as Tenant));
        }, err => handleFirestoreError(err, OperationType.LIST, 'tenants')));
      }"""

replacement = """      if (currentUserProfile.role === 'superadmin') {
        unsubs.push(onSnapshot(collection(db, 'tenants'), (snap) => {
          setTenants(snap.docs.map(doc => doc.data() as Tenant));
        }, err => handleFirestoreError(err, OperationType.LIST, 'tenants')));
      } else if (currentUserProfile.tenantId) {
        unsubs.push(onSnapshot(doc(db, 'tenants', currentUserProfile.tenantId), (docSnap) => {
          if (docSnap.exists()) {
            setTenants([docSnap.data() as Tenant]);
          } else {
            setTenants([]);
          }
        }, err => handleFirestoreError(err, OperationType.LIST, 'tenants')));
      }"""

if target in content:
    content = content.replace(target, replacement)
    with open('src/hooks/useFirebaseSync.ts', 'w') as f:
        f.write(content)
    print("Replaced!")
else:
    print("Not found")
