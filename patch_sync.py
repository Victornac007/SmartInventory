with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

target = """    updateUserPermissions: async (id: string, customPermissions: Permission[] | null) => {
      if(!user) return;
      try { 
        if (customPermissions === null) {
           await updateDoc(doc(db, 'users', id), { customPermissions: deleteField() });
        } else {
           await updateDoc(doc(db, 'users', id), { customPermissions });
        }
      } catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'users'); }
    },"""

replacement = """    updateUserPermissions: async (id: string, customPermissions: Permission[] | null) => {
      if(!user) return;
      try { 
        if (customPermissions === null) {
           await updateDoc(doc(db, 'users', id), { customPermissions: deleteField() });
        } else {
           await updateDoc(doc(db, 'users', id), { customPermissions });
        }
      } catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'users'); }
    },
    updateUserRolesAndPermissions: async (id: string, role: string, roles: string[], customPermissions: Permission[] | null) => {
      if(!user) return;
      try {
        const payload: any = { role, roles };
        if (customPermissions === null) {
           payload.customPermissions = deleteField();
        } else {
           payload.customPermissions = customPermissions;
        }
        await updateDoc(doc(db, 'users', id), payload);
      } catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'users'); }
    },"""

if target in content:
    content = content.replace(target, replacement)
    with open('src/hooks/useFirebaseSync.ts', 'w') as f:
        f.write(content)
    print("Updated useFirebaseSync.ts")
else:
    print("Not found in useFirebaseSync.ts")
