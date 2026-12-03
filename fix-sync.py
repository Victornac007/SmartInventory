with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

old_code = """               if (invData.tenantId) {
                 newProfile.tenantId = invData.tenantId;
               }
               await setDoc(userDocRef, newProfile);
               setCurrentUserProfile(newProfile as UserProfile);"""

new_code = """               if (invData.tenantId) {
                 newProfile.tenantId = invData.tenantId;
               }
               await setDoc(userDocRef, newProfile);
               setCurrentUserProfile(newProfile as UserProfile);
               try { await deleteDoc(invRef); } catch (e) { console.error("Failed to delete invitation", e); }"""

if old_code in content:
    content = content.replace(old_code, new_code)
    with open('src/hooks/useFirebaseSync.ts', 'w') as f:
        f.write(content)
    print("Fixed useFirebaseSync.ts")
else:
    print("Code block not found")
