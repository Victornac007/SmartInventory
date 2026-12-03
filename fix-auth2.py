import re

with open('src/hooks/useFirebaseSync.ts', 'r') as f:
    content = f.read()

pattern = r"const emailLower = u\.email\?\.toLowerCase\(\) \|\| '';.*?\} catch\(error\) \{"
replacement = """const emailLower = u.email?.toLowerCase() || '';
          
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
          }
        } catch(error) {"""

content = re.sub(pattern, replacement, content, flags=re.DOTALL)

with open('src/hooks/useFirebaseSync.ts', 'w') as f:
    f.write(content)
print("Fixed useFirebaseSync.ts using regex")
