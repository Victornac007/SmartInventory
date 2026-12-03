import re

with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

old_block = """          const emailLower = u.email?.toLowerCase() || '';
          if (!userDoc.exists()) {
             // New user. Check invitations.
             const invRef = doc(db, 'invitations', emailLower);
             const invDoc = await getDoc(invRef);
             
             if (invDoc.exists()) {
               const invData = invDoc.data();
               const newProfile: any = {
                 id: u.uid,
                 email: u.email || '',
                 role: invData.role,
                 lastLogin: new Date().toISOString(),
                 displayName: u.displayName || '',
                 photoURL: u.photoURL || '',
               };
               if (invData.tenantId) {
                 newProfile.tenantId = invData.tenantId;
               }
               await setDoc(userDocRef, newProfile);
               setCurrentUserProfile(newProfile as UserProfile);
               try { await deleteDoc(invRef); } catch (e) { console.error("Failed to delete invitation", e); }
             } else if (ALLOWED_EMAILS.includes(emailLower)) {
               // Hardcoded superadmins fallback
               const newProfile: UserProfile = {
                 id: u.uid,
                 email: u.email || '',
                 role: 'superadmin',
                 lastLogin: new Date().toISOString(),
                 displayName: u.displayName || '',
                 photoURL: u.photoURL || '',
               };
               await setDoc(userDocRef, newProfile);
               setCurrentUserProfile(newProfile);
             } else {
               // Unknown new user. They are not invited. But we allow them to proceed to multi-tenant creation!
               const newProfile: UserProfile = {
                 id: u.uid,
                 email: u.email || '',
                 role: 'viewer', // They will become admin when they create a tenant
                 lastLogin: new Date().toISOString(),
                 displayName: u.displayName || '',
                 photoURL: u.photoURL || '',
               };
               await setDoc(userDocRef, newProfile);
               setCurrentUserProfile(newProfile);
             }
          } else {
             if (ALLOWED_EMAILS.includes(emailLower) && userDoc.data().role !== 'superadmin') {
                profile.role = 'superadmin';
             }
             if (!userDoc.data().email && u.email) {
                profile.email = u.email;
             }
             await updateDoc(userDocRef, profile);
          }"""

new_block = """          const emailLower = u.email?.toLowerCase() || '';
          
          // ALWAYS check invitations first
          const invRef = doc(db, 'invitations', emailLower);
          const invDoc = await getDoc(invRef);
          let handledByInvite = false;
          
          if (invDoc.exists()) {
             const invData = invDoc.data();
             const newProfile: any = {
               id: u.uid,
               email: u.email || '',
               role: invData.role,
               lastLogin: new Date().toISOString(),
               displayName: u.displayName || '',
               photoURL: u.photoURL || '',
             };
             if (invData.tenantId) {
               newProfile.tenantId = invData.tenantId;
             }
             // Even if userDoc exists, we overwrite their role/tenantId because they accepted an invite
             await setDoc(userDocRef, newProfile, { merge: true });
             setCurrentUserProfile(newProfile as UserProfile);
             try { await deleteDoc(invRef); } catch (e) { console.error("Failed to delete invitation", e); }
             handledByInvite = true;
          }

          if (!handledByInvite) {
            if (!userDoc.exists()) {
               if (ALLOWED_EMAILS.includes(emailLower)) {
                 const newProfile: UserProfile = {
                   id: u.uid,
                   email: u.email || '',
                   role: 'superadmin',
                   lastLogin: new Date().toISOString(),
                   displayName: u.displayName || '',
                   photoURL: u.photoURL || '',
                 };
                 await setDoc(userDocRef, newProfile);
                 setCurrentUserProfile(newProfile);
               } else {
                 const newProfile: UserProfile = {
                   id: u.uid,
                   email: u.email || '',
                   role: 'viewer',
                   lastLogin: new Date().toISOString(),
                   displayName: u.displayName || '',
                   photoURL: u.photoURL || '',
                 };
                 await setDoc(userDocRef, newProfile);
                 setCurrentUserProfile(newProfile);
               }
            } else {
               if (ALLOWED_EMAILS.includes(emailLower) && userDoc.data().role !== 'superadmin') {
                  profile.role = 'superadmin';
               }
               if (!userDoc.data().email && u.email) {
                  profile.email = u.email;
               }
               await updateDoc(userDocRef, profile);
            }
          }"""

if old_block in content:
    content = content.replace(old_block, new_block)
    with open('src/hooks/useFirebaseSync.ts', 'w') as f:
        f.write(content)
    print("Fixed useFirebaseSync.ts")
else:
    print("Code block not found. Checking exact match.")
    print("Length of old block:", len(old_block))
