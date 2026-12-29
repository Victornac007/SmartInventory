import { useEffect, useState, useRef, useMemo } from 'react';
import { collection, onSnapshot, setDoc, doc, deleteDoc, updateDoc, getDoc, getDocs, query, where, limit, deleteField, writeBatch, enableNetwork, disableNetwork, getDocFromCache, runTransaction, increment, WriteBatch } from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from '../firebase';
import { Product, Category, Supplier, StockMovement, UserProfile, UserRole, Sale, StoreSettings, Tenant, Order, Table, Permission, AccessLog, AuditLog, SubscriptionPlan, CartItem, CashSession, CashTransaction, OperatingExpense, PrintJob, Customer, CompanyAgreement, AgreementTransaction, LoyaltyCampaign, DisplayScreen } from '../types';
import { defaultPlans } from '../lib/plans';
import { hasRole, hasPermission } from '../lib/permissions';
import { getStarterCatalogForType } from '../lib/starterCatalogs';

const ALLOWED_EMAILS = [
  'carmenvherrera01@gmail.com',
  'victornac38@gmail.com'
];

/** Recursively removes undefined values from plain objects/arrays while preserving Firestore FieldValue sentinels (e.g. deleteField). */
function stripUndefinedDeep<T>(value: T): T {
  if (value === undefined) return value;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (
    value !== null &&
    typeof value === 'object' &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export function useFirebaseSync() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [accessLogs, setAccessLogs] = useState<AccessLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>({ taxPercentage: 19 }); // Default 19%
  const [storeSettingsLoaded, setStoreSettingsLoaded] = useState(false);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [cashSessions, setCashSessions] = useState<CashSession[]>([]);
  const [cashTransactions, setCashTransactions] = useState<CashTransaction[]>([]);
  const [operatingExpenses, setOperatingExpenses] = useState<OperatingExpense[]>([]);
  const [printJobs, setPrintJobs] = useState<PrintJob[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [companyAgreements, setCompanyAgreements] = useState<CompanyAgreement[]>([]);
  const [agreementTransactions, setAgreementTransactions] = useState<AgreementTransaction[]>([]);
  const [loyaltyCampaigns, setLoyaltyCampaigns] = useState<LoyaltyCampaign[]>([]); // Using LoyaltyCampaign type
  const [displayScreens, setDisplayScreens] = useState<DisplayScreen[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPrefetching, setIsPrefetching] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [user, setUser] = useState(auth.currentUser);
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setQuotaExceeded(true);
    };
    window.addEventListener('firestore-quota-exceeded', handleQuotaExceeded);
    if ((window as any).firestoreQuotaExceeded) {
      setQuotaExceeded(true);
    }
    return () => {
      window.removeEventListener('firestore-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  const checkQuotaError = (error: any) => {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const isQuota = errorMessage.toLowerCase().includes('quota exceeded') ||
                    errorMessage.toLowerCase().includes('quota limit exceeded') ||
                    errorMessage.toLowerCase().includes('quota_exceeded');
    if (isQuota) {
      setQuotaExceeded(true);
      (window as any).firestoreQuotaExceeded = true;
    }
  };

  const reconnectionTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    let retryCount = 0;

    const attemptReconnection = async () => {
      try {
        await enableNetwork(db);
        console.log("Firebase network connection re-established successfully.");
        retryCount = 0; // Reset counter on success
      } catch (error) {
        console.error(`Firebase reconnection attempt failed. Retrying...`, error);
        retryCount++;
        // Exponential backoff: 1s, 2s, 4s, 8s, max 30s
        const delay = Math.min(1000 * Math.pow(2, retryCount), 30000);
        reconnectionTimeoutRef.current = setTimeout(attemptReconnection, delay);
      }
    };

    const handleOnline = () => {
      console.log("Network online detected. Attempting to reconnect Firebase...");
      setIsOffline(false);
      attemptReconnection();
    };
    
    const handleOffline = () => {
      console.log("Network offline detected.");
      setIsOffline(true);
      if (reconnectionTimeoutRef.current) {
        clearTimeout(reconnectionTimeoutRef.current);
      }
      disableNetwork(db).catch(err => console.error("Error disabling network:", err));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (reconnectionTimeoutRef.current) {
        clearTimeout(reconnectionTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const unsubAuth = auth.onAuthStateChanged(async u => {
      setUser(u);
      
      if (u) {
        // Sync user login to Firestore
        try {
          const userDocRef = doc(db, 'users', u.uid);
          let userDoc: any = null;
          try {
            userDoc = await getDoc(userDocRef);
          } catch (getErr: any) {
            console.warn("Could not fetch user profile from server, trying cache...", getErr);
            try {
              userDoc = await getDocFromCache(userDocRef);
            } catch (cacheErr) {
              console.warn("Could not fetch user profile from cache either:", cacheErr);
            }
          }
          
          let profile: Partial<UserProfile> = {
            lastLogin: new Date().toISOString(),
            displayName: u.displayName || '',
            photoURL: u.photoURL || '',
          };

          const emailLower = (u.email || '').trim().toLowerCase();
          
          // ALWAYS check invitations first
          const invRef = doc(db, 'invitations', emailLower);
          let invDoc: any = null;
          try {
            invDoc = await getDoc(invRef);
          } catch (getErr: any) {
            console.warn("Could not fetch invitation from server, trying cache...", getErr);
            try {
              invDoc = await getDocFromCache(invRef);
            } catch (cacheErr) {
              console.warn("Could not fetch invitation from cache either:", cacheErr);
            }
          }
          let handledByInvite = false;
          
          if (invDoc && invDoc.exists()) {
             const invData = invDoc.data();
             const existingData = userDoc && userDoc.exists() ? userDoc.data() : {};
             const isProtectedSuperAdmin =
               ALLOWED_EMAILS.includes(emailLower) ||
               existingData.role === 'superadmin' ||
               (Array.isArray(existingData.roles) && existingData.roles.includes('superadmin'));
             if (!isProtectedSuperAdmin) {
               const newProfile: any = {
                 ...existingData,
                 id: u.uid,
                 email: emailLower,
                 role: invData.role,
                 roles: [invData.role],
                 lastLogin: new Date().toISOString(),
                 displayName: u.displayName || existingData.displayName || '',
                 photoURL: u.photoURL || existingData.photoURL || '',
               };
               if (invData.tenantId) {
                 newProfile.tenantId = invData.tenantId;
               }
               // Overwrite their role/tenantId because they accepted an invite
               try {
                 await setDoc(userDocRef, newProfile, { merge: true });
               } catch (setErr) {
                 console.warn("Failed to update user profile with invitation on Firestore (probably offline):", setErr);
               }
               setCurrentUserProfile(newProfile as UserProfile);
               try { await deleteDoc(invRef); } catch (e) { console.error("Failed to delete invitation", e); }
               handledByInvite = true;
             } else {
               // Never downgrade a superadmin; just clean up the stale invitation
               try { await deleteDoc(invRef); } catch (e) { console.error("Failed to delete invitation", e); }
             }
          }

          if (!handledByInvite) {
            if (!userDoc || !userDoc.exists()) {
               if (ALLOWED_EMAILS.includes(emailLower)) {
                 const newProfile: UserProfile = {
                   id: u.uid,
                   email: u.email || '',
                   role: 'superadmin',
                   lastLogin: new Date().toISOString(),
                   displayName: u.displayName || '',
                   photoURL: u.photoURL || '',
                 };
                 try {
                   await setDoc(userDocRef, newProfile);
                 } catch (setErr) {
                   console.warn("Failed to create profile on Firestore (probably offline):", setErr);
                 }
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
                 try {
                   await setDoc(userDocRef, newProfile);
                 } catch (setErr) {
                   console.warn("Failed to create profile on Firestore (probably offline):", setErr);
                 }
                 setCurrentUserProfile(newProfile);
               }
            } else {
               const docData = userDoc.data();
               if (ALLOWED_EMAILS.includes(emailLower) && docData.role !== 'superadmin') {
                  profile.role = 'superadmin';
               }
               if (!docData.email && u.email) {
                  profile.email = u.email;
               }
               try {
                 await updateDoc(userDocRef, profile);
               } catch (updErr) {
                 console.warn("Failed to update profile on Firestore (probably offline):", updErr);
               }
            }
          }
        } catch(error) {
          console.error("Error updating user profile", error);
        }
      } else {
        setLoading(false);
      }
    });
    return unsubAuth;
  }, []);

  // Listen for user profile to get tenant
  useEffect(() => {
    if (!user) {
      setCurrentUserProfile(null);
      return;
    }
    const unsubProfile = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setCurrentUserProfile(docSnap.data() as UserProfile);
      }
      setLoading(false); // Stop loading once profile is fetched
    }, err => {
      console.error("Error fetching own profile", err);
      checkQuotaError(err);
      setLoading(false); // Stop loading even on error to allow graceful offline handling
    });

    return unsubProfile;
  }, [user]);

  // Real-time invitation listener: if an employee is already logged in (or accidentally created an empty local)
  // and the restaurant owner invites their email, immediately sync them into the restaurant's tenant & role.
  useEffect(() => {
    const emailLower = (user?.email || '').trim().toLowerCase();
    if (!user?.uid || !emailLower) return;

    const invRef = doc(db, 'invitations', emailLower);
    const unsubOwnInvite = onSnapshot(invRef, async (invSnap) => {
      if (!invSnap.exists()) return;
      const invData = invSnap.data();
      if (!invData) return;

      // Never downgrade a superadmin account via an invitation document
      if (ALLOWED_EMAILS.includes(emailLower) || currentUserProfile?.role === 'superadmin') {
        try { await deleteDoc(invRef); } catch {}
        return;
      }

      const assignedRole = invData.role || 'waiter';
      const updates: any = {
        id: user.uid,
        email: emailLower,
        role: assignedRole,
        roles: [assignedRole],
        lastLogin: new Date().toISOString(),
        displayName: user.displayName || currentUserProfile?.displayName || '',
        photoURL: user.photoURL || currentUserProfile?.photoURL || '',
      };
      if (invData.tenantId) {
        updates.tenantId = invData.tenantId;
      }

      try {
        await setDoc(doc(db, 'users', user.uid), updates, { merge: true });
        await deleteDoc(invRef);
      } catch (err) {
        console.warn("Error applying real-time invitation to user profile:", err);
      }
    }, () => {
      // Ignore permission errors if no invitation exists
    });

    return () => unsubOwnInvite();
  }, [user?.uid, user?.email, currentUserProfile?.role]);

  const [loggedSession, setLoggedSession] = useState<string | null>(null);

  // Log user logins/session entries to Firestore
  useEffect(() => {
    if (!user || !currentUserProfile?.tenantId) return;

    const sessionKey = `${user.uid}_${currentUserProfile.tenantId}`;
    if (loggedSession === sessionKey) return;
    setLoggedSession(sessionKey);

    const logEntry = async () => {
      const logId = `log_${Date.now()}_${user.uid}`;
      try {
        await setDoc(doc(db, `tenants/${currentUserProfile.tenantId}/access_logs`, logId), {
          id: logId,
          userId: user.uid,
          email: user.email || '',
          displayName: currentUserProfile.displayName || user.displayName || 'Usuario',
          role: currentUserProfile.role || 'viewer',
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent
        });
      } catch (e) {
        console.error("Error creating access log:", e);
      }
    };

    logEntry();
  }, [user, currentUserProfile, loggedSession]);

  // Listen for store settings independently so module toggles dynamically isolate other listeners
  useEffect(() => {
    if (!currentUserProfile?.tenantId) {
      setStoreSettings({ taxPercentage: 19 });
      setStoreSettingsLoaded(false);
      return;
    }

    setStoreSettingsLoaded(false);
    const tenantPath = `tenants/${currentUserProfile.tenantId}`;
    const fallbackTimeout = setTimeout(() => {
      setStoreSettingsLoaded(true);
    }, 1500);

    const unsubSettings = onSnapshot(doc(db, `${tenantPath}/settings`, 'store'), (docSnap) => {
      clearTimeout(fallbackTimeout);
      if (docSnap.exists()) {
        setStoreSettings(docSnap.data() as StoreSettings);
      } else {
        setStoreSettings({ taxPercentage: 19 });
      }
      setStoreSettingsLoaded(true);
    }, err => {
      clearTimeout(fallbackTimeout);
      console.error("Error fetching store settings", err);
      checkQuotaError(err);
      setStoreSettingsLoaded(true);
    });

    return () => {
      clearTimeout(fallbackTimeout);
      unsubSettings();
    };
  }, [currentUserProfile?.tenantId]);

  const disabledModulesKey = (storeSettings?.disabledModules || []).slice().sort().join(',');
  const rolesKey = (currentUserProfile?.roles || []).slice().sort().join(',');
  const customPermissionsKey = (currentUserProfile?.customPermissions || []).slice().sort().join(',');
  const prefetchedTenantIdRef = useRef<string | null>(null);

  // Listen for specific tenant data (isolated per active module)
  useEffect(() => {
    if (!currentUserProfile?.tenantId) {
      prefetchedTenantIdRef.current = null;
      setProducts([]);
      setCategories([]);
      setSuppliers([]);
      setMovements([]);
      setSales([]);
      setTables([]);
      setOrders([]);
      setCashSessions([]);
      setCashTransactions([]);
      setOperatingExpenses([]);
      setPrintJobs([]);
      setCustomers([]);
      setCompanyAgreements([]);
      setAgreementTransactions([]);
      setLoyaltyCampaigns([]);
      setDisplayScreens([]);
      setAccessLogs([]);
      setAuditLogs([]);
      setIsPrefetching(false);
      return;
    }

    const isInitialTenantLoad = prefetchedTenantIdRef.current !== currentUserProfile.tenantId;

    if (!storeSettingsLoaded) {
      if (isInitialTenantLoad) {
        setIsPrefetching(true);
      }
      return;
    }

    const disabledSet = new Set(disabledModulesKey ? disabledModulesKey.split(',') : []);
    const isModOn = (modId: string) => !disabledSet.has(modId);
    const hasDisplayViewerParam = typeof window !== 'undefined' && Boolean(new URLSearchParams(window.location.search).get('display'));

    // Role & permission gating: Garzones, Deliverys y Cocineros jamás ven ni descargan reportes financieros
    const isAdminOrSuper =
      hasRole(currentUserProfile, 'admin') ||
      hasRole(currentUserProfile, 'superadmin') ||
      hasRole(currentUserProfile, 'editor');
    const isCashier = hasRole(currentUserProfile, 'cashier');
    const isWarehouse = hasRole(currentUserProfile, 'warehouse');
    const isFloorOrDeliveryOrKitchenOnly =
      !isAdminOrSuper &&
      !isCashier &&
      !isWarehouse &&
      (hasRole(currentUserProfile, 'waiter') ||
        hasRole(currentUserProfile, 'delivery') ||
        hasRole(currentUserProfile, 'kitchen'));

    const canViewDashboard = !isFloorOrDeliveryOrKitchenOnly && hasPermission(currentUserProfile, 'module_dashboard');
    const canViewFinances = !isFloorOrDeliveryOrKitchenOnly && hasPermission(currentUserProfile, 'module_finances');
    const canEditInventory = !isFloorOrDeliveryOrKitchenOnly && hasPermission(currentUserProfile, 'module_inventory');
    const canUsePOS = hasPermission(currentUserProfile, 'module_pos');
    const canViewOrderFlow =
      hasPermission(currentUserProfile, 'module_tables') ||
      hasPermission(currentUserProfile, 'module_mostrador') ||
      hasRole(currentUserProfile, 'delivery') ||
      hasRole(currentUserProfile, 'waiter') ||
      hasRole(currentUserProfile, 'kitchen');

    const needsSuppliers = isModOn('suppliers') && (canEditInventory || canViewDashboard || isAdminOrSuper);
    const needsMovements = (isModOn('inventory') || isModOn('dashboard')) && (canEditInventory || canViewDashboard || isAdminOrSuper);
    // Garzones, Deliverys y Cocineros jamás descargan historial de ventas ni reportes financieros
    const needsSales =
      !isFloorOrDeliveryOrKitchenOnly &&
      (canViewDashboard || canViewFinances || canUsePOS || isCashier || isAdminOrSuper);
    const needsOrderFlow = (isModOn('tables') || isModOn('mostrador') || isModOn('monitor') || isModOn('kitchen')) && canViewOrderFlow;
    const needsCashSessions = (canViewFinances || canUsePOS || isCashier || isAdminOrSuper) && !hasRole(currentUserProfile, 'delivery') && !hasRole(currentUserProfile, 'kitchen');
    const needsCashTransactions = !isFloorOrDeliveryOrKitchenOnly && (canViewFinances || canUsePOS || isCashier || isAdminOrSuper);
    const needsOpex = !isFloorOrDeliveryOrKitchenOnly && isModOn('finances') && (canViewFinances || isAdminOrSuper);
    // Keep print_jobs active whenever printers module is enabled (except for delivery mobile devices)
    const needsPrintJobs = isModOn('printers') && !hasRole(currentUserProfile, 'delivery');
    const isWarehouseOnly =
      isWarehouse && !isAdminOrSuper && !isCashier && !canUsePOS;
    const needsCustomers =
      (isModOn('customers') || isModOn('loyalty') || isModOn('tables') || isModOn('mostrador') || isModOn('pos')) &&
      !hasRole(currentUserProfile, 'kitchen') &&
      !isWarehouseOnly;
    const needsCompanyAgreements = isModOn('agreements') && (canUsePOS || canViewOrderFlow || isAdminOrSuper) && !hasRole(currentUserProfile, 'kitchen') && !hasRole(currentUserProfile, 'delivery');
    const needsAgreementTransactions = !isFloorOrDeliveryOrKitchenOnly && isModOn('agreements') && (canViewFinances || isCashier || isAdminOrSuper);
    const needsLoyalty = isModOn('loyalty') && (canUsePOS || isAdminOrSuper) && !hasRole(currentUserProfile, 'kitchen') && !hasRole(currentUserProfile, 'delivery');
    const needsSignage = (isModOn('signage') && isAdminOrSuper) || hasDisplayViewerParam;
    const needsAuditLogs = isAdminOrSuper && isModOn('auditLogs');

    if (isInitialTenantLoad) {
      setIsPrefetching(true);
    }
    let loadedCount = 0;
    // OPTIMIZATION 3: Instant startup - only wait for products & categories (2 collections) before rendering UI; financial/report collections stream in background
    const requiredCollections = 2;

    // Fast safety timeout (1.5s) to prevent waiting on slow mobile networks
    const prefetchTimeout = setTimeout(() => {
      prefetchedTenantIdRef.current = currentUserProfile.tenantId || null;
      setIsPrefetching(false);
    }, 1500);

    const checkPrefetch = () => {
      loadedCount++;
      if (loadedCount >= requiredCollections) {
        prefetchedTenantIdRef.current = currentUserProfile.tenantId || null;
        setIsPrefetching(false);
        clearTimeout(prefetchTimeout);
      }
    };

    const tenantPath = `tenants/${currentUserProfile.tenantId}`;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoStr = thirtyDaysAgo.toISOString();

    // OPTIMIZATION 2: Use a 36-hour rolling window for orders so overnight shifts never lose open tables at midnight
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfTodayMs = startOfToday.getTime();
    const orderWindowStartStr = new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString();

    const unsubs: (() => void)[] = [
      onSnapshot(query(collection(db, `${tenantPath}/products`), limit(1500)), (snap) => {
        setProducts(snap.docs.map(doc => doc.data() as Product));
        checkPrefetch();
      }, err => { handleFirestoreError(err, OperationType.LIST, 'products'); checkPrefetch(); }),

      onSnapshot(query(collection(db, `${tenantPath}/categories`), limit(200)), (snap) => {
        setCategories(snap.docs.map(doc => doc.data() as Category));
        checkPrefetch();
      }, err => { handleFirestoreError(err, OperationType.LIST, 'categories'); checkPrefetch(); }),
    ];

    if (needsSuppliers) {
      unsubs.push(
        onSnapshot(query(collection(db, `${tenantPath}/suppliers`), limit(300)), (snap) => {
          setSuppliers(snap.docs.map(doc => doc.data() as Supplier));
        }, err => { handleFirestoreError(err, OperationType.LIST, 'suppliers'); })
      );
    } else {
      setSuppliers([]);
    }

    if (needsMovements) {
      unsubs.push(
        // OPTIMIZATION: Listen only to stock movements from the last 30 days (bounded)
        onSnapshot(query(collection(db, `${tenantPath}/movements`), where('date', '>=', thirtyDaysAgoStr), limit(1000)), (snap) => {
          setMovements(snap.docs.map(doc => doc.data() as StockMovement));
        }, err => { handleFirestoreError(err, OperationType.LIST, 'movements'); })
      );
    } else {
      setMovements([]);
    }

    if (needsSales) {
      unsubs.push(
        // OPTIMIZATION: Listen only to sales from the last 30 days (bounded, never loaded for waiters/delivery/kitchen)
        onSnapshot(query(collection(db, `${tenantPath}/sales`), where('date', '>=', thirtyDaysAgoStr), limit(1000)), (snap) => {
          setSales(snap.docs.map(doc => doc.data() as Sale));
        }, err => { handleFirestoreError(err, OperationType.LIST, 'sales'); })
      );
    } else {
      setSales([]);
    }

    if (needsOrderFlow) {
      unsubs.push(
        onSnapshot(query(collection(db, `${tenantPath}/tables`), limit(200)), (snap) => {
          const allTables = snap.docs.map(doc => doc.data() as Table).filter(t => {
            if (!t.isTakeaway) return true; // Keep all salon tables
            // Keep only recent virtual takeaway tables (takeaway_<timestamp>)
            const match = t.id.match(/^takeaway_(\d+)/);
            if (match) {
              const ts = parseInt(match[1], 10);
              if (!isNaN(ts)) return ts >= startOfTodayMs - 12 * 60 * 60 * 1000;
            }
            return true;
          });
          setTables(allTables);
        }, err => handleFirestoreError(err, OperationType.LIST, 'tables')),
        // OPTIMIZATION 2: Load orders from rolling 36h window (supports overnight shifts safely)
        onSnapshot(query(collection(db, `${tenantPath}/orders`), where('createdAt', '>=', orderWindowStartStr), limit(500)), (snap) => {
          setOrders(snap.docs.map(d => ({ ...(d.data() as Order), id: d.id })));
        }, err => handleFirestoreError(err, OperationType.LIST, 'orders'))
      );
    } else {
      setTables([]);
      setOrders([]);
    }

    if (needsCashSessions) {
      unsubs.push(
        onSnapshot(
          isFloorOrDeliveryOrKitchenOnly
            ? query(collection(db, `${tenantPath}/cash_sessions`), where('status', '==', 'open'), limit(50))
            : query(collection(db, `${tenantPath}/cash_sessions`), limit(500)),
          (snap) => {
            setCashSessions(snap.docs.map(doc => ({ ...(doc.data() as CashSession), id: doc.id })));
          },
          err => handleFirestoreError(err, OperationType.LIST, 'cash_sessions')
        )
      );
    } else {
      setCashSessions([]);
    }

    if (needsCashTransactions) {
      unsubs.push(
        onSnapshot(query(collection(db, `${tenantPath}/cash_transactions`), limit(500)), (snap) => {
          setCashTransactions(snap.docs.map(doc => doc.data() as CashTransaction));
        }, err => handleFirestoreError(err, OperationType.LIST, 'cash_transactions'))
      );
    } else {
      setCashTransactions([]);
    }

    if (needsOpex) {
      unsubs.push(
        onSnapshot(query(collection(db, `${tenantPath}/operating_expenses`), limit(500)), (snap) => {
          setOperatingExpenses(snap.docs.map(doc => doc.data() as OperatingExpense));
        }, err => handleFirestoreError(err, OperationType.LIST, 'operating_expenses'))
      );
    } else {
      setOperatingExpenses([]);
    }

    if (needsPrintJobs) {
      unsubs.push(
        // OPTIMIZATION: CRITICAL - Listen ONLY to pending print jobs instead of downloading the whole historical list
        onSnapshot(query(collection(db, `${tenantPath}/print_jobs`), where('status', '==', 'pending')), (snap) => {
          setPrintJobs(snap.docs.map(doc => doc.data() as PrintJob));
        }, err => handleFirestoreError(err, OperationType.LIST, 'print_jobs'))
      );
    } else {
      setPrintJobs([]);
    }

    if (needsCustomers) {
      unsubs.push(
        onSnapshot(query(collection(db, `${tenantPath}/customers`), limit(1000)), (snap) => {
          setCustomers(snap.docs.map(doc => doc.data() as Customer));
        }, err => handleFirestoreError(err, OperationType.LIST, 'customers'))
      );
    } else {
      setCustomers([]);
    }

    if (needsCompanyAgreements) {
      unsubs.push(
        onSnapshot(query(collection(db, `${tenantPath}/company_agreements`), limit(200)), (snap) => {
          setCompanyAgreements(snap.docs.map(doc => doc.data() as CompanyAgreement));
        }, err => handleFirestoreError(err, OperationType.LIST, 'company_agreements'))
      );
    } else {
      setCompanyAgreements([]);
    }

    if (needsAgreementTransactions) {
      unsubs.push(
        onSnapshot(query(collection(db, `${tenantPath}/agreement_transactions`), limit(500)), (snap) => {
          setAgreementTransactions(snap.docs.map(doc => doc.data() as AgreementTransaction));
        }, err => handleFirestoreError(err, OperationType.LIST, 'agreement_transactions'))
      );
    } else {
      setAgreementTransactions([]);
    }

    if (needsLoyalty) {
      unsubs.push(
        onSnapshot(query(collection(db, `${tenantPath}/loyalty_campaigns`), limit(100)), (snap) => {
          setLoyaltyCampaigns(snap.docs.map(doc => doc.data() as LoyaltyCampaign));
        }, err => handleFirestoreError(err, OperationType.LIST, 'loyalty_campaigns'))
      );
    } else {
      setLoyaltyCampaigns([]);
    }

    if (needsSignage) {
      unsubs.push(
        onSnapshot(query(collection(db, `${tenantPath}/display_screens`), limit(50)), (snap) => {
          setDisplayScreens(snap.docs.map(doc => doc.data() as DisplayScreen));
        }, err => handleFirestoreError(err, OperationType.LIST, 'display_screens'))
      );
    } else {
      setDisplayScreens([]);
    }

    if (needsAuditLogs) {
      unsubs.push(
        // OPTIMIZATION: Only load bounded logs from the last 30 days to avoid UI freezes on large histories
        onSnapshot(query(collection(db, `${tenantPath}/access_logs`), where('timestamp', '>=', thirtyDaysAgoStr), limit(300)), (snap) => {
          setAccessLogs(snap.docs.map(doc => doc.data() as AccessLog));
        }, err => handleFirestoreError(err, OperationType.LIST, 'access_logs')),
        onSnapshot(query(collection(db, `${tenantPath}/audit_logs`), where('timestamp', '>=', thirtyDaysAgoStr), limit(300)), (snap) => {
          setAuditLogs(snap.docs.map(doc => doc.data() as AuditLog));
        }, err => handleFirestoreError(err, OperationType.LIST, 'audit_logs'))
      );
    } else {
      setAccessLogs([]);
      setAuditLogs([]);
    }

    return () => {
      clearTimeout(prefetchTimeout);
      unsubs.forEach(fn => fn());
    };
  }, [currentUserProfile?.tenantId, currentUserProfile?.role, rolesKey, customPermissionsKey, storeSettingsLoaded, disabledModulesKey]);

  // Global collections (users, tenants, etc.)
  useEffect(() => {
    if (!currentUserProfile) return;
    
    const unsubs: (() => void)[] = [];

    // All business users
    // If the user is just a viewer, don't fetch all users to avoid permission denied
    if (currentUserProfile.role !== 'viewer') {
      const usersQuery = hasRole(currentUserProfile, 'superadmin')
        ? query(collection(db, 'users'), limit(1000))
        : (currentUserProfile.tenantId 
            ? query(collection(db, 'users'), where('tenantId', '==', currentUserProfile.tenantId), limit(200))
            : null);
      if (usersQuery) {
        unsubs.push(onSnapshot(usersQuery, (snap) => {
            setUsers(snap.docs.map(doc => doc.data() as UserProfile));
        }, err => handleFirestoreError(err, OperationType.LIST, 'users')));
      }
    }

    if (currentUserProfile.role !== 'viewer') {
      if (hasRole(currentUserProfile, 'superadmin')) {
        unsubs.push(onSnapshot(query(collection(db, 'tenants'), limit(500)), (snap) => {
          setTenants(snap.docs.map(docSnap => ({ ...(docSnap.data() as Tenant), id: docSnap.id })));
        }, err => handleFirestoreError(err, OperationType.LIST, 'tenants')));
      } else if (currentUserProfile.tenantId) {
        unsubs.push(onSnapshot(doc(db, 'tenants', currentUserProfile.tenantId), (docSnap) => {
          if (docSnap.exists()) {
            setTenants([{ ...(docSnap.data() as Tenant), id: docSnap.id }]);
          } else {
            setTenants([]);
          }
        }, err => handleFirestoreError(err, OperationType.LIST, 'tenants')));
      }

      unsubs.push(onSnapshot(query(collection(db, 'plans'), limit(50)), (snap) => {
        setPlans(snap.docs.map(doc => doc.data() as SubscriptionPlan));
      }, err => handleFirestoreError(err, OperationType.LIST, 'plans')));

      if (hasRole(currentUserProfile, 'superadmin')) {
        unsubs.push(onSnapshot(query(collection(db, 'invitations'), limit(500)), (snap) => {
          setInvitations(snap.docs.map(doc => doc.data() as any));
        }, err => handleFirestoreError(err, OperationType.LIST, 'invitations')));
      } else if (currentUserProfile?.tenantId && (hasRole(currentUserProfile, 'admin') || hasPermission(currentUserProfile, 'module_users'))) {
        const invQ = query(collection(db, 'invitations'), where('tenantId', '==', currentUserProfile.tenantId), limit(200));
        unsubs.push(onSnapshot(invQ, (snap) => {
          setInvitations(snap.docs.map(doc => doc.data() as any));
        }, err => handleFirestoreError(err, OperationType.LIST, 'invitations')));
      } else {
        setInvitations([]);
      }
    }

    return () => unsubs.forEach(fn => fn());
  }, [currentUserProfile?.role, currentUserProfile?.tenantId]);

  const sortedAccessLogs = useMemo(
    () => [...accessLogs].sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || '')),
    [accessLogs]
  );
  const sortedAuditLogs = useMemo(
    () => [...auditLogs].sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || '')),
    [auditLogs]
  );

  const commitChunkedBatch = async (ops: ((batch: WriteBatch) => void)[], chunkSize = 450) => {
    for (let i = 0; i < ops.length; i += chunkSize) {
      const chunk = ops.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach(op => op(batch));
      await batch.commit();
    }
  };

  const buildStockDeductionOps = (
    prefix: string,
    cartData: CartItem[],
    allProducts: Product[],
    noteLabel: string,
    idSuffix: string
  ): ((batch: WriteBatch) => void)[] => {
    const ops: ((batch: WriteBatch) => void)[] = [];
    const productById = new Map<string, Product>(allProducts.map(p => [p.id, p]));
    const virtualStock = new Map<string, number>();
    const totalDecrements = new Map<string, number>();
    const nowIso = new Date().toISOString();
    const ts = Date.now();

    cartData.forEach((item, index) => {
      if (item.product.type === 'final' && !item.product.isFixedStock && item.product.recipe) {
        item.product.recipe.forEach((ri, riIndex) => {
          const ing = productById.get(ri.productId);
          if (!ing) return;
          const outQty = item.quantity * ri.quantity;
          const prevStock = virtualStock.has(ing.id) ? virtualStock.get(ing.id)! : ing.currentStock;
          const nextStock = prevStock - outQty;
          virtualStock.set(ing.id, nextStock);
          totalDecrements.set(ing.id, (totalDecrements.get(ing.id) || 0) + outQty);

          const movementRef = doc(db, `${prefix}movements`, `mov_${ts}_${index}_${riIndex}_${ing.id}_${idSuffix}`);
          ops.push(batch => batch.set(movementRef, {
            id: movementRef.id,
            productId: ing.id,
            date: nowIso,
            type: 'Out',
            quantity: outQty,
            previousStock: prevStock,
            newStock: nextStock,
            note: `Insumo consumido por ${noteLabel} (${item.product.name})`
          }));
        });
      } else if (item.product.type !== 'service') {
        const prevStock = virtualStock.has(item.product.id) ? virtualStock.get(item.product.id)! : item.product.currentStock;
        const nextStock = prevStock - item.quantity;
        virtualStock.set(item.product.id, nextStock);
        totalDecrements.set(item.product.id, (totalDecrements.get(item.product.id) || 0) + item.quantity);

        const movementRef = doc(db, `${prefix}movements`, `mov_${ts}_${index}_${item.product.id}_${idSuffix}`);
        ops.push(batch => batch.set(movementRef, {
          id: movementRef.id,
          productId: item.product.id,
          date: nowIso,
          type: 'Out',
          quantity: item.quantity,
          previousStock: prevStock,
          newStock: nextStock,
          note: noteLabel
        }));
      }
    });

    totalDecrements.forEach((qty, prodId) => {
      const prodRef = doc(db, `${prefix}products`, prodId);
      ops.push(batch => batch.update(prodRef, { currentStock: increment(-qty) }));
    });

    return ops;
  };

  const tenantPrefix = currentUserProfile?.tenantId ? `tenants/${currentUserProfile.tenantId}/` : '';

  const api = {
    isOffline,
    quotaExceeded,
    user,
    currentUserProfile,
    loading: loading || (!!currentUserProfile?.tenantId && isPrefetching),
    authError,
    products,
    categories,
    suppliers,
    movements,
    plans,
    users: users.filter(u => hasRole(currentUserProfile, 'superadmin') || u.tenantId === currentUserProfile?.tenantId),
    accessLogs: sortedAccessLogs,
    auditLogs: sortedAuditLogs,
    sales,
    tables,
    orders,
    storeSettings,
    storeSettingsLoaded,
    tenants,
    invitations: invitations.filter(i => hasRole(currentUserProfile, 'superadmin') || i.tenantId === currentUserProfile?.tenantId),
    cashSessions,
    cashTransactions,
    operatingExpenses,
    printJobs,
    customers,
    companyAgreements,
    agreementTransactions,
    currentTenant: tenants.find(t => t.id === currentUserProfile?.tenantId),
    currentPlan: (() => {
      const planId = tenants.find(t => t.id === currentUserProfile?.tenantId)?.planId || 'starter';
      return plans.find(p => p.id === planId) || defaultPlans.find(p => p.id === planId) || defaultPlans[0];
    })(),
    hasTenant: !!currentUserProfile?.tenantId,
    createInvitation: async (email: string, role: string, explicitTenantId?: string) => {
      if(!user) return;
      const tenantId = explicitTenantId !== undefined ? explicitTenantId : (currentUserProfile?.tenantId || '');
      
      if (tenantId) {
        const targetTenant = tenants.find(t => t.id === tenantId);
        if (targetTenant) {
          const planId = targetTenant.planId || 'starter';
          const tenantPlan = plans.find(p => p.id === planId) || defaultPlans.find(p => p.id === planId) || defaultPlans[0];
          let limit = tenantPlan?.maxUsers ?? 2;
          const currentUsersNum = users.filter(u => u.tenantId === tenantId).length;
          const pendingInvitationsNum = invitations.filter(i => i.tenantId === tenantId).length;
          
          if (currentUsersNum + pendingInvitationsNum >= limit) {
             throw new Error(`¡Límite de usuarios alcanzado (${limit}) para tu plan actual! No puedes enviar más invitaciones.`);
          }
        }
      }

      const emailLower = email.trim().toLowerCase();
      await setDoc(doc(db, 'invitations', emailLower), {
        id: emailLower,
        email: emailLower,
        role,
        tenantId,
        createdAt: new Date().toISOString()
      });
    },
    deleteInvitation: async (email: string) => {
      if(!user) return;
      const emailLower = email.trim().toLowerCase();
      await deleteDoc(doc(db, 'invitations', emailLower));
    },
    createTenant: async (
      name: string,
      type: string = 'generic',
      initialSettings?: {
        colorPalette?: StoreSettings['colorPalette'];
        logoUrl?: string;
        logoUpdatedAt?: string;
      },
      options?: {
        ownerEmail?: string;
        planId?: string;
        includeStarterCatalog?: boolean;
      }
    ): Promise<{ tenantId: string; ownerStatus: 'none' | 'assigned' | 'invited' | 'self'; seededProductsCount: number }> => {
      if (!user) throw new Error('Debes iniciar sesión para crear un negocio.');

      const isCreatorSuperAdmin = currentUserProfile?.role === 'superadmin' || hasRole(currentUserProfile, 'superadmin');
      const ownerEmailLower = (options?.ownerEmail || '').trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (ownerEmailLower && !emailRegex.test(ownerEmailLower)) {
        throw new Error('Ingresa un correo electrónico válido para el dueño.');
      }

      const tenantId = `t_${Date.now()}`;
      const selfEmailLower = (user.email || '').trim().toLowerCase();
      let ownerId = user.uid;
      let ownerStatus: 'none' | 'assigned' | 'invited' | 'self' = 'none';
      let matchedUser: UserProfile | undefined;

      if (isCreatorSuperAdmin && ownerEmailLower) {
        if (ownerEmailLower === selfEmailLower) {
          ownerId = user.uid;
          ownerStatus = 'self';
        } else {
          matchedUser = users.find(u => (u.email || '').trim().toLowerCase() === ownerEmailLower);
          if (matchedUser) {
            ownerId = matchedUser.id;
            ownerStatus = 'assigned';
          } else {
            ownerStatus = 'invited';
          }
        }
      }

      const tenantPayload: Record<string, any> = {
        id: tenantId,
        ownerId,
        name,
        type,
        createdAt: new Date().toISOString(),
        status: 'active',
        planId: options?.planId || 'starter',
        paymentDueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        allowJoinByCode: false
      };
      if (isCreatorSuperAdmin && ownerEmailLower) {
        tenantPayload.ownerEmail = ownerEmailLower;
      } else if (!isCreatorSuperAdmin && selfEmailLower) {
        tenantPayload.ownerEmail = selfEmailLower;
      }

      try {
        await setDoc(doc(db, 'tenants', tenantId), tenantPayload);
      } catch (e: any) {
        throw new Error("No se pudo crear el negocio: " + e.message);
      }

      if (!isCreatorSuperAdmin) {
        try {
          await setDoc(doc(db, 'users', user.uid), { tenantId, role: 'admin', roles: ['admin'] }, { merge: true });
        } catch (e: any) {
          throw new Error("No se pudo asignar el usuario al negocio: " + e.message);
        }
      } else if (ownerStatus === 'assigned' && matchedUser) {
        const isTargetSuperAdmin =
          matchedUser.role === 'superadmin' ||
          hasRole(matchedUser, 'superadmin') ||
          ALLOWED_EMAILS.includes(ownerEmailLower);
        if (!isTargetSuperAdmin) {
          try {
            await setDoc(
              doc(db, 'users', matchedUser.id),
              { tenantId, role: 'admin', roles: ['admin'] },
              { merge: true }
            );
          } catch (e: any) {
            throw new Error("Negocio creado, pero no se pudo asignar el dueño: " + e.message);
          }
        }
      } else if (ownerStatus === 'invited' && ownerEmailLower) {
        try {
          await setDoc(doc(db, 'invitations', ownerEmailLower), {
            id: ownerEmailLower,
            email: ownerEmailLower,
            role: 'admin',
            tenantId,
            isOwner: true,
            createdAt: new Date().toISOString()
          });
        } catch (e: any) {
          throw new Error("Negocio creado, pero no se pudo crear la invitación del dueño: " + e.message);
        }
      }

      if (initialSettings && (initialSettings.colorPalette || initialSettings.logoUrl)) {
        const settingsPayload: Record<string, any> = {
          taxPercentage: 19,
        };
        if (initialSettings.colorPalette) {
          settingsPayload.colorPalette = initialSettings.colorPalette;
        }
        if (initialSettings.logoUrl) {
          settingsPayload.logoUrl = initialSettings.logoUrl;
          settingsPayload.logoUpdatedAt = initialSettings.logoUpdatedAt || new Date().toISOString();
        }
        try {
          await setDoc(doc(db, `tenants/${tenantId}/settings`, 'store'), settingsPayload, { merge: true });
        } catch (e) {
          console.warn("Initial store settings save skipped:", e);
        }
      }

      let seededProductsCount = 0;
      if (options?.includeStarterCatalog) {
        const starterCatalog = getStarterCatalogForType(type);
        if (starterCatalog) {
          try {
            const ops: ((batch: WriteBatch) => void)[] = [];
            starterCatalog.categories.forEach((cat) => {
              const catPayload: Record<string, any> = {
                id: cat.id,
                name: cat.name,
              };
              if (typeof cat.sortOrder === 'number') {
                catPayload.sortOrder = cat.sortOrder;
              }
              ops.push((batch) =>
                batch.set(doc(db, `tenants/${tenantId}/categories`, cat.id), catPayload)
              );
            });
            starterCatalog.products.forEach((prod) => {
              const prodPayload: Record<string, any> = {
                id: prod.id,
                name: prod.name,
                categoryId: prod.categoryId,
                type: prod.type,
                unit: prod.unit,
                minStock: prod.minStock,
                currentStock: prod.currentStock,
                supplierId: prod.supplierId || '',
              };
              if (prod.barcode) prodPayload.barcode = prod.barcode;
              if (typeof prod.cost === 'number') prodPayload.cost = prod.cost;
              if (typeof prod.price === 'number') prodPayload.price = prod.price;
              if (prod.imageUrl) prodPayload.imageUrl = prod.imageUrl;
              if (prod.saleByWeight) prodPayload.saleByWeight = prod.saleByWeight;
              if (typeof prod.requiresPrescription === 'boolean') {
                prodPayload.requiresPrescription = prod.requiresPrescription;
              }
              if (prod.activeIngredient) prodPayload.activeIngredient = prod.activeIngredient;
              if (prod.laboratory) prodPayload.laboratory = prod.laboratory;
              ops.push((batch) =>
                batch.set(doc(db, `tenants/${tenantId}/products`, prod.id), prodPayload)
              );
            });
            await commitChunkedBatch(ops);
            seededProductsCount = starterCatalog.products.length;
          } catch (e) {
            console.warn("Initial starter catalog seeding skipped:", e);
          }
        }
      }

      return { tenantId, ownerStatus, seededProductsCount };
    },
    assignTenantOwner: async (tenantId: string, ownerEmail: string): Promise<'assigned' | 'invited' | 'self'> => {
      if (!user || !hasRole(currentUserProfile, 'superadmin')) {
        throw new Error('Solo el SuperAdmin puede asignar el dueño de un negocio.');
      }
      const emailLower = ownerEmail.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailLower)) {
        throw new Error('Ingresa un correo electrónico válido.');
      }

      const targetTenant = tenants.find(t => t.id === tenantId);
      if (!targetTenant) {
        throw new Error('No se encontró el negocio seleccionado.');
      }

      // Clean up any previous pending owner invitation tied to this tenant if switching email
      const prevOwnerEmail = (targetTenant.ownerEmail || '').trim().toLowerCase();
      if (prevOwnerEmail && prevOwnerEmail !== emailLower) {
        const oldInv = invitations.find(
          i => (i.email || '').trim().toLowerCase() === prevOwnerEmail && i.tenantId === tenantId && i.isOwner
        );
        if (oldInv) {
          try {
            await deleteDoc(doc(db, 'invitations', prevOwnerEmail));
          } catch (err) {
            console.warn('Could not clean up previous owner invitation:', err);
          }
        }
      }

      const selfEmailLower = (user.email || '').trim().toLowerCase();
      if (emailLower === selfEmailLower) {
        await updateDoc(doc(db, 'tenants', tenantId), {
          ownerId: user.uid,
          ownerEmail: emailLower
        });
        return 'self';
      }

      const matchedUser = users.find(u => (u.email || '').trim().toLowerCase() === emailLower);
      if (matchedUser) {
        await updateDoc(doc(db, 'tenants', tenantId), {
          ownerId: matchedUser.id,
          ownerEmail: emailLower
        });
        const isTargetSuperAdmin =
          matchedUser.role === 'superadmin' ||
          hasRole(matchedUser, 'superadmin') ||
          ALLOWED_EMAILS.includes(emailLower);
        if (!isTargetSuperAdmin) {
          await setDoc(
            doc(db, 'users', matchedUser.id),
            { tenantId, role: 'admin', roles: ['admin'] },
            { merge: true }
          );
        }
        // Clean up any stale pending invite for this user & tenant
        const staleInv = invitations.find(
          i => (i.email || '').trim().toLowerCase() === emailLower && i.tenantId === tenantId
        );
        if (staleInv) {
          try { await deleteDoc(doc(db, 'invitations', emailLower)); } catch {}
        }
        return 'assigned';
      }

      await updateDoc(doc(db, 'tenants', tenantId), {
        ownerEmail: emailLower
      });
      await setDoc(doc(db, 'invitations', emailLower), {
        id: emailLower,
        email: emailLower,
        role: 'admin',
        tenantId,
        isOwner: true,
        createdAt: new Date().toISOString()
      });
      return 'invited';
    },
    updateTenant: async (tenantId: string, updates: Partial<Tenant>) => {
      if (!user || !tenantId) return;
      try {
        const tenantRef = doc(db, 'tenants', tenantId);
        await updateDoc(tenantRef, updates);
      } catch (e: any) {
        const msg = e instanceof Error ? e.message : String(e);
        if (e?.code === 'not-found' || msg.includes('No document to update')) {
          setTenants(prev => prev.filter(t => t.id !== tenantId));
          return;
        }
        handleFirestoreError(e, OperationType.UPDATE, 'tenants');
      }
    },
    deleteTenant: async (tenantId: string) => {
      if (!user || currentUserProfile?.role !== 'superadmin' || !tenantId) return;
      setTenants(prev => prev.filter(t => t.id !== tenantId));
      try { 
        await deleteDoc(doc(db, 'tenants', tenantId)); 
      } 
      catch (e) { 
        handleFirestoreError(e, OperationType.DELETE, 'tenants');
        throw e;
      }
    },
    joinTenant: async (tenantId: string, desiredRole?: UserRole) => {
      if (!user) return;
      const cleanId = tenantId.trim();
      if (!cleanId) {
        throw new Error("Ingresa un código de local válido.");
      }

      let targetTenant = tenants.find(t => t.id === cleanId);
      if (!targetTenant) {
        try {
          const snap = await getDoc(doc(db, 'tenants', cleanId));
          if (snap.exists()) {
            targetTenant = { ...(snap.data() as Tenant), id: snap.id };
          }
        } catch (err) {
          console.warn("Error validating tenant code:", err);
        }
      }

      if (!targetTenant) {
        throw new Error("El código de local no es válido o el ingreso por código está desactivado. Solicita una invitación a tu correo.");
      }

      if (targetTenant.allowJoinByCode !== true) {
        throw new Error("Este local solo permite ingresar por invitación al correo. Solicita acceso al administrador.");
      }

      const planId = targetTenant.planId || 'starter';
      const tenantPlan = plans.find(p => p.id === planId) || defaultPlans.find(p => p.id === planId) || defaultPlans[0];
      const limit = tenantPlan?.maxUsers ?? 2;
      const currentUsersNum = users.filter(u => u.tenantId === cleanId && u.id !== user.uid).length;
      if (currentUsersNum >= limit) {
        throw new Error(`¡Acceso denegado! El negocio ${targetTenant.name} ha alcanzado su límite de usuarios (${limit}).`);
      }

      // When joining a business via access code, always assign 'waiter' role so staff cannot carry elevated roles across tenants
      const currentRole = currentUserProfile?.role;
      const isSameTenant = currentUserProfile?.tenantId === cleanId;
      const resolvedRole: UserRole = desiredRole
        ? desiredRole
        : (!isSameTenant || !currentRole || currentRole === 'viewer')
          ? 'waiter'
          : currentRole;

      await setDoc(doc(db, 'users', user.uid), {
        tenantId: cleanId,
        role: resolvedRole,
        roles: [resolvedRole],
        lastLogin: new Date().toISOString()
      }, { merge: true });
    },
    assignUserToTenant: async (userId: string, tenantId: string) => {
      if (!user || currentUserProfile?.role !== 'superadmin') return;
      if (tenantId) {
        const targetTenant = tenants.find(t => t.id === tenantId);
        if (targetTenant) {
          const tenantPlan = plans.find(p => p.id === targetTenant.planId);
          let limit = tenantPlan?.maxUsers ?? 2; // Default to Starter limit if no plan
          const currentUsersNum = users.filter(u => u.tenantId === tenantId && u.id !== userId).length;
          const pendingInvitationsNum = invitations.filter(i => i.tenantId === tenantId).length;
          
          if (currentUsersNum + pendingInvitationsNum >= limit) {
             throw new Error(`Límite de usuarios alcanzado (${limit}) para el plan actual del negocio ${targetTenant.name}. Actualice el plan del negocio.`);
          }
        }
      }
      await updateDoc(doc(db, 'users', userId), { tenantId });
    },
    updateStoreSettings: async (val: Partial<StoreSettings>): Promise<boolean> => {
      if (!user || !tenantPrefix) return false;
      const cleanLocal: Partial<StoreSettings> = stripUndefinedDeep({ ...val });
      const firestorePayload: Record<string, any> = stripUndefinedDeep({ ...val });
      if (val.logoUrl === '') {
        cleanLocal.logoUrl = undefined;
        firestorePayload.logoUrl = deleteField();
      }
      if (val.logoUpdatedAt === '') {
        cleanLocal.logoUpdatedAt = undefined;
        firestorePayload.logoUpdatedAt = deleteField();
      }
      let previousSettings: StoreSettings | null = null;
      setStoreSettings(prev => {
        previousSettings = prev;
        return { ...prev, ...cleanLocal };
      });
      try {
        await setDoc(doc(db, `${tenantPrefix}settings`, 'store'), firestorePayload, { merge: true });
        return true;
      } catch (e) {
        console.error("Error updating settings", e);
        if (previousSettings) {
          const rollback = previousSettings;
          setStoreSettings(rollback);
        }
        return false;
      }
    },
    updateUserRole: async (id: string, role: UserRole) => {
      if(!user) return;
      try { await updateDoc(doc(db, 'users', id), { role }); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'users'); }
    },
    updateUserPermissions: async (id: string, customPermissions: Permission[] | null) => {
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
    },
    updateUserProfile: async (val: Partial<UserProfile>) => {
      if(!user) return;
      try { await updateDoc(doc(db, 'users', user.uid), val); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'users'); }
    },
    deleteUser: async (id: string) => {
      if(!user) return;
      try { await deleteDoc(doc(db, 'users', id)); }
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'users'); }
    },
    addAuditLog: async (action: string, details: string) => {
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
    addProduct: async (val: Product) => {
      if(!user || !tenantPrefix) return;
      const targetTenant = tenants.find(t => t.id === currentUserProfile?.tenantId);
      if (targetTenant) {
        const tenantPlan = plans.find(p => p.id === targetTenant.planId);
        const limit = tenantPlan?.maxProducts ?? 500;
        if (products.length >= limit) {
           throw new Error(`Límite de catálogo (${limit} productos) alcanzado para el plan actual. Actualice su plan para añadir más productos.`);
        }
      }
      try { await setDoc(doc(db, `${tenantPrefix}products`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'products'); }
    },
    updateProduct: async (id: string, val: Partial<Product>) => {
      if(!user || !tenantPrefix) return;
      const payload: Record<string, any> = { ...val };
      if (val.imageUrl === '') {
        payload.imageUrl = deleteField();
      }
      try { await updateDoc(doc(db, `${tenantPrefix}products`, id), payload); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'products'); }
    },
    deleteProduct: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try {
        const prod = products.find(p => p.id === id);
        await deleteDoc(doc(db, `${tenantPrefix}products`, id));
        if (prod && api.addAuditLog) {
          api.addAuditLog('DELETE_PRODUCT', `Eliminó el producto: ${prod.name} (ID: ${id})`);
        }
      } catch (e) { handleFirestoreError(e, OperationType.DELETE, 'products'); }
    },
    
    addCategory: async (val: Category) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}categories`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'categories'); }
    },
    updateCategory: async (id: string, val: Partial<Category>) => {
      if(!user || !tenantPrefix) return;
      try { await updateDoc(doc(db, `${tenantPrefix}categories`, id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'categories'); }
    },
    deleteCategory: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try { await deleteDoc(doc(db, `${tenantPrefix}categories`, id)); } 
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'categories'); }
    },
    bulkImportStarterItems: async (
      categoriesToAdd: Category[],
      productsToAdd: Product[]
    ): Promise<{ addedCategories: number; addedProducts: number }> => {
      if (!user || !tenantPrefix) {
        throw new Error('Debes iniciar sesión en un negocio activo para importar productos.');
      }
      if (productsToAdd.length === 0 && categoriesToAdd.length === 0) {
        return { addedCategories: 0, addedProducts: 0 };
      }

      const targetTenant = tenants.find(t => t.id === currentUserProfile?.tenantId);
      if (targetTenant && productsToAdd.length > 0) {
        const tenantPlan = plans.find(p => p.id === targetTenant.planId);
        const limit = tenantPlan?.maxProducts ?? 500;
        if (products.length + productsToAdd.length > limit) {
          const remaining = Math.max(0, limit - products.length);
          throw new Error(
            remaining === 0
              ? `Límite de catálogo (${limit} productos) alcanzado para el plan actual.`
              : `Solo puedes agregar ${remaining} producto(s) más con tu plan actual (límite: ${limit}).`
          );
        }
      }

      const ops: ((batch: WriteBatch) => void)[] = [];
      categoriesToAdd.forEach((cat) => {
        const cleanCat: Record<string, any> = stripUndefinedDeep({
          id: cat.id,
          name: cat.name,
          ...(typeof cat.sortOrder === 'number' ? { sortOrder: cat.sortOrder } : {}),
        });
        ops.push((batch) =>
          batch.set(doc(db, `${tenantPrefix}categories`, cat.id), cleanCat, { merge: true })
        );
      });

      productsToAdd.forEach((prod) => {
        const cleanProd: Record<string, any> = stripUndefinedDeep({
          id: prod.id,
          name: prod.name,
          categoryId: prod.categoryId,
          type: prod.type,
          unit: prod.unit,
          minStock: typeof prod.minStock === 'number' ? prod.minStock : 0,
          currentStock: typeof prod.currentStock === 'number' ? prod.currentStock : 0,
          supplierId: prod.supplierId || '',
          ...(prod.barcode ? { barcode: prod.barcode } : {}),
          ...(typeof prod.cost === 'number' ? { cost: prod.cost } : {}),
          ...(typeof prod.price === 'number' ? { price: prod.price } : {}),
          ...(prod.imageUrl ? { imageUrl: prod.imageUrl } : {}),
          ...(prod.saleByWeight ? { saleByWeight: prod.saleByWeight } : {}),
          ...(typeof prod.requiresPrescription === 'boolean'
            ? { requiresPrescription: prod.requiresPrescription }
            : {}),
          ...(prod.activeIngredient ? { activeIngredient: prod.activeIngredient } : {}),
          ...(prod.laboratory ? { laboratory: prod.laboratory } : {}),
        });
        ops.push((batch) =>
          batch.set(doc(db, `${tenantPrefix}products`, prod.id), cleanProd, { merge: true })
        );
      });

      try {
        await commitChunkedBatch(ops);
        if (api.addAuditLog && productsToAdd.length > 0) {
          api.addAuditLog(
            'BULK_IMPORT_CATALOG',
            `Importó ${productsToAdd.length} producto(s) y ${categoriesToAdd.length} categoría(s) desde el Catálogo Base.`
          );
        }
        return {
          addedCategories: categoriesToAdd.length,
          addedProducts: productsToAdd.length,
        };
      } catch (e) {
        handleFirestoreError(e, OperationType.CREATE, 'bulk_import_starter_items');
        throw e;
      }
    },

    addSupplier: async (val: Supplier) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}suppliers`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'suppliers'); }
    },
    updateSupplier: async (id: string, val: Partial<Supplier>) => {
      if(!user || !tenantPrefix) return;
      try { await updateDoc(doc(db, `${tenantPrefix}suppliers`, id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'suppliers'); }
    },
    deleteSupplier: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try {
        const sup = suppliers.find(s => s.id === id);
        await deleteDoc(doc(db, `${tenantPrefix}suppliers`, id));
        if (sup && api.addAuditLog) {
          api.addAuditLog('DELETE_SUPPLIER', `Eliminó el proveedor: ${sup.name} (ID: ${id})`);
        }
      } catch (e) { handleFirestoreError(e, OperationType.DELETE, 'suppliers'); }
    },

    addMovement: async (val: StockMovement) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}movements`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'movements'); }
    },

    processSaleTransaction: async (sale: Sale, cartData: CartItem[], allProducts: Product[], ordersToMarkPaid?: Order[]) => {
      if(!user || !tenantPrefix) return;
      try {
        const ops: ((batch: WriteBatch) => void)[] = [];
        const saleRef = doc(db, `${tenantPrefix}sales`, sale.id);
        ops.push(batch => batch.set(saleRef, sale));

        if (ordersToMarkPaid && ordersToMarkPaid.length > 0) {
          const nowIso = new Date().toISOString();
          ordersToMarkPaid.forEach(order => {
            const paidOrder: Order = { ...order, status: 'paid', updatedAt: nowIso };
            const cleanOrder = Object.fromEntries(Object.entries(paidOrder).filter(([, v]) => v !== undefined));
            ops.push(batch => batch.set(doc(db, `${tenantPrefix}orders`, paidOrder.id), cleanOrder, { merge: true }));
          });
        }

        const deductionOps = buildStockDeductionOps(
          tenantPrefix,
          cartData,
          allProducts,
          `Venta POS #${sale.ticketNumber}`,
          `sale_${sale.ticketNumber}`
        );
        ops.push(...deductionOps);

        await commitChunkedBatch(ops);
      } catch (e) {
        handleFirestoreError(e, OperationType.CREATE, 'sales transaction');
      }
    },

    addSale: async (val: Sale) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}sales`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'sales'); }
    },

    addTable: async (val: Table) => {
      if (!user || !tenantPrefix) return;
      const cleanVal = stripUndefinedDeep(val);
      setTables(prev => (prev.some(t => t.id === cleanVal.id) ? prev.map(t => (t.id === cleanVal.id ? { ...t, ...cleanVal } : t)) : [...prev, cleanVal]));
      try { await setDoc(doc(db, `${tenantPrefix}tables`, cleanVal.id), cleanVal as any); }
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'tables'); }
    },
    updateTable: async (val: Table) => {
      if (!user || !tenantPrefix) return;
      const cleanVal = stripUndefinedDeep(val);
      let previousTable: Table | undefined;
      setTables(prev => {
        previousTable = prev.find(t => t.id === cleanVal.id);
        return previousTable
          ? prev.map(t => (t.id === cleanVal.id ? { ...t, ...cleanVal } : t))
          : [...prev, cleanVal];
      });
      try {
        await setDoc(doc(db, `${tenantPrefix}tables`, cleanVal.id), cleanVal as any, { merge: true });
      } catch (e) {
        if (previousTable) {
          const rollbackTable = previousTable;
          setTables(prev => prev.map(t => (t.id === rollbackTable.id ? rollbackTable : t)));
        }
        handleFirestoreError(e, OperationType.UPDATE, 'tables');
      }
    },
    deleteTable: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try { await deleteDoc(doc(db, `${tenantPrefix}tables`, id)); } 
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'tables'); }
    },

    addOrder: async (val: Order) => {
      if (!user || !tenantPrefix) return;
      const cleanVal = stripUndefinedDeep(val);
      setOrders(prev => (prev.some(o => o.id === cleanVal.id) ? prev.map(o => (o.id === cleanVal.id ? { ...o, ...cleanVal } : o)) : [cleanVal, ...prev]));
      try { await setDoc(doc(db, `${tenantPrefix}orders`, cleanVal.id), cleanVal as any); }
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'orders'); }
    },
    updateOrder: async (val: Order) => {
      if (!user || !tenantPrefix) {
        throw new Error('Sesión o local no sincronizado. Recarga la aplicación e intenta nuevamente.');
      }
      const cleanVal = stripUndefinedDeep(val);
      let previousOrder: Order | undefined;
      // Optimistic local state update so mobile delivery UI reacts immediately even on slow networks
      setOrders(prev => {
        previousOrder = prev.find(o => o.id === cleanVal.id);
        const exists = Boolean(previousOrder);
        return exists ? prev.map(o => (o.id === cleanVal.id ? { ...o, ...cleanVal } : o)) : [cleanVal, ...prev];
      });
      try {
        await setDoc(doc(db, `${tenantPrefix}orders`, cleanVal.id), cleanVal as any, { merge: true });
      } catch (e) {
        if (previousOrder) {
          const rollbackOrder = previousOrder;
          setOrders(prev => prev.map(o => (o.id === rollbackOrder.id ? rollbackOrder : o)));
        }
        handleFirestoreError(e, OperationType.UPDATE, 'orders');
        throw e;
      }
    },

    addCashSession: async (val: CashSession) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}cash_sessions`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'cash_sessions'); }
    },
    updateCashSession: async (val: CashSession) => {
      if(!user || !tenantPrefix) return;
      const existingSession = (cashSessions || []).find(s => s.id === val.id);
      const isTransitioningToClosed = val.status === 'closed' && existingSession?.status !== 'closed';
      if (isTransitioningToClosed) {
        const openOrders = (orders || []).filter(o => o.status !== 'paid');
        if (openOrders.length > 0) {
          throw new Error(`No se puede cerrar la caja. Aún existen ${openOrders.length} pedido(s) abierto(s) o pendiente(s) de cobro.`);
        }
      }
      try { 
        const cleanVal = Object.fromEntries(Object.entries(val).filter(([, v]) => v !== undefined));
        await updateDoc(doc(db, `${tenantPrefix}cash_sessions`, val.id), cleanVal as any); 
        if (isTransitioningToClosed) {
          const paidOrders = (orders || []).filter(o => o.status === 'paid');
          if (paidOrders.length > 0) {
            await commitChunkedBatch(
              paidOrders.map(order => (batch: WriteBatch) => {
                batch.delete(doc(db, `${tenantPrefix}orders`, order.id));
              })
            );
          }
          console.log(`[useFirebaseSync] Se borraron ${paidOrders.length} pedidos pagados al cerrar la caja.`);
        }
      } 
      catch (e) { 
        handleFirestoreError(e, OperationType.UPDATE, 'cash_sessions'); 
        throw e;
      }
    },
    deletePaidOrders: async () => {
      if(!user || !tenantPrefix) return;
      try {
        const paidOrders = (orders || []).filter(o => o.status === 'paid');
        if (paidOrders.length > 0) {
          await commitChunkedBatch(
            paidOrders.map(order => (batch: WriteBatch) => {
              batch.delete(doc(db, `${tenantPrefix}orders`, order.id));
            })
          );
        }
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, 'orders');
      }
    },
    addCashTransaction: async (val: CashTransaction) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}cash_transactions`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'cash_transactions'); }
    },
    updateCashTransaction: async (val: CashTransaction) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}cash_transactions`, val.id), val, { merge: true }); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'cash_transactions'); }
    },
    deleteCashTransaction: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try { await deleteDoc(doc(db, `${tenantPrefix}cash_transactions`, id)); } 
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'cash_transactions'); }
    },
    addOperatingExpense: async (val: OperatingExpense) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}operating_expenses`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'operating_expenses'); }
    },
    deleteOperatingExpense: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try { await deleteDoc(doc(db, `${tenantPrefix}operating_expenses`, id)); } 
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'operating_expenses'); }
    },
    addPrintJob: async (val: PrintJob) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}print_jobs`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'print_jobs'); }
    },
    claimPrintJob: async (jobId: string, claimantId: string): Promise<boolean> => {
      if (!user || !tenantPrefix) return false;
      try {
        const jobRef = doc(db, `${tenantPrefix}print_jobs`, jobId);
        const claimed = await runTransaction(db, async (tx) => {
          const snap = await tx.get(jobRef);
          if (!snap.exists()) return false;
          const data = snap.data() as PrintJob;
          if (data.status !== 'pending') return false;
          tx.update(jobRef, {
            status: 'printing',
            claimedBy: claimantId,
            claimedAt: new Date().toISOString()
          });
          return true;
        });
        return claimed;
      } catch (e) {
        console.warn('[PrintJob Claim] Could not claim job:', jobId, e);
        return false;
      }
    },
    updatePrintJob: async (val: PrintJob) => {
      if(!user || !tenantPrefix) return;
      try { await updateDoc(doc(db, `${tenantPrefix}print_jobs`, val.id), val as any); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'print_jobs'); }
    },
    deletePrintJob: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try { await deleteDoc(doc(db, `${tenantPrefix}print_jobs`, id)); }
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'print_jobs'); }
    },

    addCustomer: async (val: Customer) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}customers`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'customers'); }
    },
    updateCustomer: async (val: Customer) => {
      if(!user || !tenantPrefix) return;
      try { await updateDoc(doc(db, `${tenantPrefix}customers`, val.id), val as any); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'customers'); }
    },
    deleteCustomer: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try { await deleteDoc(doc(db, `${tenantPrefix}customers`, id)); } 
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'customers'); }
    },


    addCompanyAgreement: async (val: CompanyAgreement) => {
      if(!user || !tenantPrefix) return;
      const clean = Object.fromEntries(Object.entries(val).filter(([, v]) => v !== undefined));
      try { await setDoc(doc(db, `${tenantPrefix}company_agreements`, val.id), clean); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'company_agreements'); }
    },
    updateCompanyAgreement: async (val: CompanyAgreement) => {
      if(!user || !tenantPrefix) return;
      const clean = Object.fromEntries(Object.entries(val).filter(([, v]) => v !== undefined));
      try { await setDoc(doc(db, `${tenantPrefix}company_agreements`, val.id), clean, { merge: true }); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'company_agreements'); }
    },
    deleteCompanyAgreement: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try { await deleteDoc(doc(db, `${tenantPrefix}company_agreements`, id)); } 
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'company_agreements'); }
    },
    addAgreementTransaction: async (val: AgreementTransaction) => {
      if(!user || !tenantPrefix) return;
      const clean = Object.fromEntries(Object.entries(val).filter(([, v]) => v !== undefined));
      try { await setDoc(doc(db, `${tenantPrefix}agreement_transactions`, val.id), clean); }
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'agreement_transactions'); }
    },
    updateAgreementTransaction: async (val: AgreementTransaction) => {
      if(!user || !tenantPrefix) return;
      const clean = Object.fromEntries(Object.entries(val).filter(([, v]) => v !== undefined));
      try { await setDoc(doc(db, `${tenantPrefix}agreement_transactions`, val.id), clean, { merge: true }); }
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'agreement_transactions'); }
    },
    deleteAgreementTransaction: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try { await deleteDoc(doc(db, `${tenantPrefix}agreement_transactions`, id)); }
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'agreement_transactions'); }
    },
    processAgreementCharge: async (params: {
      tx: AgreementTransaction;
      cartData?: CartItem[];
      allProducts?: Product[];
      orderToMarkPaid?: Order;
      excessSale?: Sale;
    }) => {
      if(!user || !tenantPrefix) return;
      try {
        const ops: ((batch: WriteBatch) => void)[] = [];
        const cleanTx = Object.fromEntries(Object.entries(params.tx).filter(([, v]) => v !== undefined));
        ops.push(batch => batch.set(doc(db, `${tenantPrefix}agreement_transactions`, params.tx.id), cleanTx));

        if (params.excessSale) {
          const cleanSale = Object.fromEntries(Object.entries(params.excessSale).filter(([, v]) => v !== undefined));
          ops.push(batch => batch.set(doc(db, `${tenantPrefix}sales`, params.excessSale!.id), cleanSale));
        }

        if (params.orderToMarkPaid) {
          const paidOrder: Order = { ...params.orderToMarkPaid, status: 'paid', updatedAt: new Date().toISOString() };
          const cleanOrder = Object.fromEntries(Object.entries(paidOrder).filter(([, v]) => v !== undefined));
          ops.push(batch => batch.set(doc(db, `${tenantPrefix}orders`, paidOrder.id), cleanOrder, { merge: true }));
        }

        if (params.cartData && params.allProducts && params.cartData.length > 0) {
          ops.push(
            ...buildStockDeductionOps(
              tenantPrefix,
              params.cartData,
              params.allProducts,
              'Convenio',
              'ag'
            )
          );
        }

        await commitChunkedBatch(ops);
      } catch (e) {
        handleFirestoreError(e, OperationType.CREATE, 'agreement_transactions batch');
      }
    },
    addPlan: async (val: SubscriptionPlan) => {
      if(!user || currentUserProfile?.role !== 'superadmin') return;
      try { await setDoc(doc(db, 'plans', val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'plans'); }
    },
    updatePlan: async (val: SubscriptionPlan) => {
      if(!user || currentUserProfile?.role !== 'superadmin') return;
      try { await updateDoc(doc(db, 'plans', val.id), val as any); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'plans'); }
    },
    deletePlan: async (id: string) => {
      if(!user || currentUserProfile?.role !== 'superadmin') return;
      try { await deleteDoc(doc(db, 'plans', id)); } 
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'plans'); }
    },
    loyaltyCampaigns,
    addLoyaltyCampaign: async (val: LoyaltyCampaign) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}loyalty_campaigns`, val.id), val); }
       catch (e) { handleFirestoreError(e, OperationType.CREATE, 'loyalty_campaigns'); }
    },
    updateLoyaltyCampaign: async (val: LoyaltyCampaign) => {
      if(!user || !tenantPrefix) return;
      try { await updateDoc(doc(db, `${tenantPrefix}loyalty_campaigns`, val.id), val as any); }
       catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'loyalty_campaigns'); }
    },
    deleteLoyaltyCampaign: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try { await deleteDoc(doc(db, `${tenantPrefix}loyalty_campaigns`, id)); }
       catch (e) { handleFirestoreError(e, OperationType.DELETE, 'loyalty_campaigns'); }
    },
    displayScreens,
    addDisplayScreen: async (val: DisplayScreen) => {
      if(!user || !tenantPrefix) return;
      try { await setDoc(doc(db, `${tenantPrefix}display_screens`, val.id), val); } 
      catch (e) { handleFirestoreError(e, OperationType.CREATE, 'display_screens'); }
    },
    updateDisplayScreen: async (val: DisplayScreen) => {
      if(!user || !tenantPrefix) return;
      try { await updateDoc(doc(db, `${tenantPrefix}display_screens`, val.id), val as any); } 
      catch (e) { handleFirestoreError(e, OperationType.UPDATE, 'display_screens'); }
    },
    deleteDisplayScreen: async (id: string) => {
      if(!user || !tenantPrefix) return;
      try { await deleteDoc(doc(db, `${tenantPrefix}display_screens`, id)); } 
      catch (e) { handleFirestoreError(e, OperationType.DELETE, 'display_screens'); }
    },
    
    resetSalesData: async () => {
      if(!user || !tenantPrefix || (currentUserProfile?.role !== 'admin' && currentUserProfile?.role !== 'superadmin')) return;
      try {
        const collectionsToDelete = ['sales', 'orders', 'cash_sessions', 'cash_transactions', 'operating_expenses'];
        for (const colName of collectionsToDelete) {
          try {
            const dataToDel = await getDocs(collection(db, `${tenantPrefix}${colName}`));
            const batchChunks = [];
            let currentBatch = writeBatch(db);
            let count = 0;
            dataToDel.forEach((docSnap) => {
              currentBatch.delete(docSnap.ref);
              count++;
              if (count === 500) {
                batchChunks.push(currentBatch);
                currentBatch = writeBatch(db);
                count = 0;
              }
            });
            if (count > 0) batchChunks.push(currentBatch);
            for (const batch of batchChunks) {
              await batch.commit();
            }
          } catch (err) {
            console.error(`Error deleting ${colName}:`, err);
          }
        }
      } catch (e) {
        console.error("Error resetting sales data", e);
      }
    }
  };

  return api;
}
