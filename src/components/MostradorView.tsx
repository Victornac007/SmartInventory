import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  ShoppingBag,
  Plus,
  Clock,
  CheckCircle2,
  User as UserIcon,
  DollarSign,
  Utensils,
  Edit2,
  CheckSquare,
  Square,
  Layers,
  X,
  Truck,
  Package,
  Zap,
  MapPin,
  Phone,
  CalendarClock,
  AlertTriangle,
  LayoutGrid,
  BellRing,
  BellOff,
  CheckCheck,
  Volume2,
  Smartphone,
  CreditCard,
  Navigation,
} from 'lucide-react';
import { Table, Order, TakeawayServiceMode, UserProfile } from '../types';
import { hasPermission, hasRole } from '../lib/permissions';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { appToast } from './AppFeedbackProvider';

export interface TakeawayOrderMeta {
  serviceMode?: TakeawayServiceMode;
  scheduledTime?: string;
  deliveryAddress?: string;
  contactPhone?: string;
}

interface DeliveryCountdownAlert {
  key: string;
  orderId: string;
  orderName: string;
  milestone: '15m' | '10m' | '5m' | 'new_delivery';
  scheduledTime: string;
  address?: string;
  diffMins: number | null;
  triggeredAt: number;
}

interface MostradorViewProps {
  tables: Table[];
  orders: Order[];
  onTableClick: (table: Table, activeOrder?: Order) => void;
  onAddTakeaway: (customName?: string, meta?: TakeawayOrderMeta) => void;
  onMergeAndPay?: (tablesToMerge: Table[], ordersToMerge: Order[]) => void;
  onUpdateOrder?: (order: Order) => Promise<void> | void;
  onConfirmDeliveryPayment?: (table: Table, order: Order) => void;
  userProfile?: UserProfile | null;
  paymentMethodsList?: string[];
  isDark: boolean;
}

function getEffectiveServiceMode(order: Order, table?: Table): TakeawayServiceMode {
  if (order.serviceMode) return order.serviceMode;
  if (table?.serviceMode) return table.serviceMode;
  const lowerName = (table?.name || '').toLowerCase();
  if (lowerName.includes('delivery') || lowerName.includes('despacho') || order.deliveryAddress || table?.deliveryAddress) {
    return 'delivery';
  }
  if (lowerName.includes('retiro') || lowerName.includes('retirar') || lowerName.includes('reserva') || order.scheduledTime || table?.scheduledTime) {
    return 'pickup';
  }
  return 'counter';
}

function getEffectiveScheduledTime(order: Order, table?: Table): string {
  return order.scheduledTime || table?.scheduledTime || '';
}

function getEffectiveAddress(order: Order, table?: Table): string {
  return order.deliveryAddress || table?.deliveryAddress || '';
}

function getEffectivePhone(order: Order, table?: Table): string {
  return order.contactPhone || table?.contactPhone || '';
}

function getMinutesUntilScheduled(scheduledTime: string, now: Date): number | null {
  if (!scheduledTime || !/^\d{2}:\d{2}$/.test(scheduledTime)) return null;
  const [hours, minutes] = scheduledTime.split(':').map(Number);
  const target = new Date(now);
  target.setHours(hours, minutes, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 60000);
}

function addMinutesToCurrentTime(minsToAdd: number): string {
  const d = new Date(Date.now() + minsToAdd * 60000);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getTimeSlotLabel(scheduledTime: string): string {
  if (!scheduledTime || !/^\d{2}:\d{2}$/.test(scheduledTime)) return 'Sin Horario';
  const [hh, mm] = scheduledTime.split(':').map(Number);
  const slotMin = mm < 30 ? '00' : '30';
  const nextHour = mm < 30 ? hh : (hh + 1) % 24;
  const nextMin = mm < 30 ? '30' : '00';
  return `${String(hh).padStart(2, '0')}:${slotMin} – ${String(nextHour).padStart(2, '0')}:${nextMin}`;
}

export function MostradorView({
  tables,
  orders,
  onTableClick,
  onAddTakeaway,
  onMergeAndPay,
  onUpdateOrder,
  onConfirmDeliveryPayment,
  userProfile,
  paymentMethodsList = ['Efectivo', 'Tarjeta', 'Transferencia'],
  isDark,
}: MostradorViewProps) {
  // Role & permission checks
  const isDeliveryRole = hasRole(userProfile || null, 'delivery');
  const isAdminOrCashier =
    hasRole(userProfile || null, 'admin') ||
    hasRole(userProfile || null, 'superadmin') ||
    hasRole(userProfile || null, 'cashier');
  const isDeliveryOnlyUser =
    isDeliveryRole && !isAdminOrCashier && !hasRole(userProfile || null, 'waiter');
  const isDeliveryWorkflowUser = isDeliveryRole && !isAdminOrCashier;
  const canCheckout = hasPermission(userProfile || null, 'action_checkout') || isAdminOrCashier;
  const shouldReceiveAlerts = isDeliveryRole || isAdminOrCashier;

  const [filter, setFilter] = useState<'all_active' | 'pending' | 'delivered' | 'paid'>(() =>
    isDeliveryWorkflowUser ? 'pending' : 'all_active'
  );
  const [modeFilter, setModeFilter] = useState<'all' | TakeawayServiceMode>(() =>
    isDeliveryWorkflowUser ? 'delivery' : 'all'
  );
  const hasAppliedDeliveryDefaultsRef = useRef<boolean>(isDeliveryWorkflowUser);
  const [organizeBySchedule, setOrganizeBySchedule] = useState<boolean>(true);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [now, setNow] = useState<Date>(() => new Date());
  const [actionFeedback, setActionFeedback] = useState<{ message: string; tone: 'sky' | 'emerald' } | null>(null);

  useEffect(() => {
    if (isDeliveryWorkflowUser && !hasAppliedDeliveryDefaultsRef.current) {
      hasAppliedDeliveryDefaultsRef.current = true;
      setFilter('pending');
      setModeFilter('delivery');
    }
  }, [isDeliveryWorkflowUser]);

  useEffect(() => {
    if (!actionFeedback) return;
    const t = setTimeout(() => setActionFeedback(null), 4000);
    return () => clearTimeout(t);
  }, [actionFeedback]);

  // Delivery pre-payment modal state (when marking order as Entregado)
  const [orderToMarkDelivered, setOrderToMarkDelivered] = useState<{
    order: Order;
    table: Table;
  } | null>(null);
  const [selectedDeliveryPayMethod, setSelectedDeliveryPayMethod] = useState<string>('Efectivo');

  const deliveryPayOptions = useMemo(() => {
    const base = ['Efectivo', 'Transferencia', 'Tarjeta'];
    paymentMethodsList.forEach(m => {
      if (!base.some(b => b.toLowerCase() === m.toLowerCase())) {
        base.push(m);
      }
    });
    return base;
  }, [paymentMethodsList]);

  // Delivery Notifications Enabled / Muted toggle (persisted per user/device)
  const alertsPrefKey = `si360_delivery_alerts_enabled_${userProfile?.id || 'default'}`;
  const ackStorageKey = `si360_delivery_ack_${userProfile?.id || 'default'}`;

  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(() => {
    return localStorage.getItem(alertsPrefKey) !== 'false';
  });

  useEffect(() => {
    setAlertsEnabled(localStorage.getItem(alertsPrefKey) !== 'false');
  }, [alertsPrefKey]);

  const loadPersistedAck = useCallback((): { keys: Set<string>; orderIds: Set<string> } => {
    const today = new Date().toLocaleDateString('en-CA');
    try {
      const raw = localStorage.getItem(ackStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.date === today) {
          return {
            keys: new Set(Array.isArray(parsed.keys) ? parsed.keys : []),
            orderIds: new Set(Array.isArray(parsed.orderIds) ? parsed.orderIds : []),
          };
        }
      }
    } catch {}
    return { keys: new Set(), orderIds: new Set() };
  }, [ackStorageKey]);

  const savePersistedAck = useCallback(
    (keys: Set<string>, orderIds: Set<string>) => {
      const today = new Date().toLocaleDateString('en-CA');
      try {
        localStorage.setItem(
          ackStorageKey,
          JSON.stringify({
            date: today,
            keys: Array.from(keys).slice(-200),
            orderIds: Array.from(orderIds).slice(-200),
          })
        );
      } catch {}
    },
    [ackStorageKey]
  );

  // Wake Lock ("Modo Turno Activo / Mantener Despierto") + Audio Context Keep-Alive
  const [wakeLockEnabled, setWakeLockEnabled] = useState<boolean>(() => {
    return localStorage.getItem('si360_delivery_wakelock') === 'true';
  });
  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);
  const wakeLockSentinelRef = useRef<any>(null);
  const keepAliveAudioCtxRef = useRef<AudioContext | null>(null);
  const activeChimeCtxsRef = useRef<Set<AudioContext>>(new Set());

  const stopActiveChime = useCallback(() => {
    activeChimeCtxsRef.current.forEach(ctx => {
      try {
        if (ctx.state !== 'closed') {
          ctx.close();
        }
      } catch {}
    });
    activeChimeCtxsRef.current.clear();
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(0);
      } catch {}
    }
  }, []);

  useEffect(() => {
    return () => {
      stopActiveChime();
    };
  }, [stopActiveChime]);

  const closeSystemNotificationsForOrder = useCallback((orderId: string) => {
    try {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then(reg => {
            if (typeof reg.getNotifications === 'function') {
              return reg.getNotifications().then(list => {
                list.forEach(n => {
                  if (n.tag && n.tag.startsWith(`${orderId}_`)) {
                    n.close();
                  }
                });
              });
            }
          })
          .catch(() => {});
      }
    } catch {}
  }, []);

  const playAlertChime = useCallback((urgency: '15m' | '10m' | '5m' | 'new_delivery') => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      activeChimeCtxsRef.current.add(ctx);
      const nowTime = ctx.currentTime;

      const pattern =
        urgency === '5m'
          ? [
              { freq: 987.77, start: 0, dur: 0.16 },
              { freq: 1318.51, start: 0.18, dur: 0.16 },
              { freq: 987.77, start: 0.36, dur: 0.16 },
              { freq: 1318.51, start: 0.54, dur: 0.28 },
              { freq: 987.77, start: 0.9, dur: 0.16 },
              { freq: 1318.51, start: 1.08, dur: 0.32 },
            ]
          : urgency === '10m'
            ? [
                { freq: 783.99, start: 0, dur: 0.18 },
                { freq: 1046.5, start: 0.22, dur: 0.22 },
                { freq: 783.99, start: 0.52, dur: 0.18 },
                { freq: 1046.5, start: 0.74, dur: 0.28 },
              ]
            : [
                { freq: 659.25, start: 0, dur: 0.2 },
                { freq: 880, start: 0.24, dur: 0.24 },
                { freq: 1046.5, start: 0.52, dur: 0.3 },
              ];

      pattern.forEach(note => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = urgency === '5m' ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(note.freq, nowTime + note.start);
        gain.gain.setValueAtTime(0.28, nowTime + note.start);
        gain.gain.exponentialRampToValueAtTime(0.001, nowTime + note.start + note.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(nowTime + note.start);
        osc.stop(nowTime + note.start + note.dur);
      });

      setTimeout(() => {
        activeChimeCtxsRef.current.delete(ctx);
        try {
          if (ctx.state !== 'closed') {
            ctx.close();
          }
        } catch {}
      }, 2000);

      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(
          urgency === '5m' ? [400, 150, 400, 150, 600] : [250, 120, 250, 120, 400]
        );
      }
    } catch (err) {
      console.warn('Could not play delivery alert sound:', err);
    }
  }, []);

  const requestWakeLockAndAudioKeepAlive = useCallback(async () => {
    try {
      // 1. Request Screen Wake Lock so mobile screen stays awake
      if ('wakeLock' in navigator) {
        if (wakeLockSentinelRef.current) {
          try {
            await wakeLockSentinelRef.current.release();
          } catch {}
        }
        wakeLockSentinelRef.current = await (navigator as any).wakeLock.request('screen');
        setWakeLockActive(true);
        wakeLockSentinelRef.current.addEventListener('release', () => {
          setWakeLockActive(false);
        });
      }

      // 2. Start ultra-quiet Web Audio keep-alive oscillator so mobile OS doesn't suspend audio alerts
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx && !keepAliveAudioCtxRef.current) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        gain.gain.value = 0.0001; // Inaudible keep-alive
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        keepAliveAudioCtxRef.current = ctx;
      } else if (keepAliveAudioCtxRef.current?.state === 'suspended') {
        await keepAliveAudioCtxRef.current.resume();
      }

      // 3. Request Native Notification Permission for mobile banner notifications
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    } catch (err) {
      console.warn('WakeLock request info:', err);
    }
  }, []);

  const releaseWakeLockAndAudioKeepAlive = useCallback(async () => {
    if (wakeLockSentinelRef.current) {
      try {
        await wakeLockSentinelRef.current.release();
      } catch {}
      wakeLockSentinelRef.current = null;
    }
    if (keepAliveAudioCtxRef.current) {
      try {
        await keepAliveAudioCtxRef.current.close();
      } catch {}
      keepAliveAudioCtxRef.current = null;
    }
    setWakeLockActive(false);
  }, []);

  const toggleWakeLockMode = async () => {
    const next = !wakeLockEnabled;
    setWakeLockEnabled(next);
    localStorage.setItem('si360_delivery_wakelock', String(next));
    if (next) {
      await requestWakeLockAndAudioKeepAlive();
      playAlertChime('15m');
    } else {
      await releaseWakeLockAndAudioKeepAlive();
    }
  };

  useEffect(() => {
    if (!wakeLockEnabled) return;
    requestWakeLockAndAudioKeepAlive();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && wakeLockEnabled) {
        requestWakeLockAndAudioKeepAlive();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      releaseWakeLockAndAudioKeepAlive();
    };
  }, [wakeLockEnabled, requestWakeLockAndAudioKeepAlive, releaseWakeLockAndAudioKeepAlive]);

  // Modal state for creating a new order with schedule/delivery details
  const [showNewOrderModal, setShowNewOrderModal] = useState(false);
  const [newOrderName, setNewOrderName] = useState('');
  const [newOrderMode, setNewOrderMode] = useState<TakeawayServiceMode>('delivery');
  const [newOrderTime, setNewOrderTime] = useState('');
  const [newOrderAddress, setNewOrderAddress] = useState('');
  const [newOrderPhone, setNewOrderPhone] = useState('');

  // Keep relative countdowns fresh every 15s for accurate 15m / 10m / 5m notifications
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(interval);
  }, []);

  const openNewOrderModal = (defaultMode: TakeawayServiceMode) => {
    setNewOrderMode(defaultMode);
    setNewOrderName('');
    setNewOrderAddress('');
    setNewOrderPhone('');
    if (defaultMode === 'delivery') {
      setNewOrderTime(addMinutesToCurrentTime(45));
    } else if (defaultMode === 'pickup') {
      setNewOrderTime(addMinutesToCurrentTime(30));
    } else {
      setNewOrderTime('');
    }
    setShowNewOrderModal(true);
  };

  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrderIds(prev =>
      prev.includes(orderId) ? prev.filter(id => id !== orderId) : [...prev, orderId]
    );
  };

  const handleConfirmMerge = () => {
    if (!onMergeAndPay || selectedOrderIds.length < 2) return;
    const selectedOrders = takeawayOrders.filter(o => selectedOrderIds.includes(o.id));
    const selectedTables = selectedOrders.map(
      o =>
        takeawayTables.find(t => t.id === o.tableId) || {
          id: o.tableId,
          name: `Pedido #${o.orderNumber || o.id.slice(-4)}`,
          isTakeaway: true,
        }
    );
    onMergeAndPay(selectedTables, selectedOrders);
    setIsSelectionMode(false);
    setSelectedOrderIds([]);
  };

  // All takeaway tables
  const takeawayTables = useMemo(() => tables.filter(t => !!t.isTakeaway), [tables]);
  const tableMap = useMemo(() => {
    const map = new Map<string, Table>();
    takeawayTables.forEach(t => map.set(t.id, t));
    return map;
  }, [takeawayTables]);

  // All takeaway orders (today/recent from Firestore)
  const takeawayOrders = useMemo(() => {
    return orders
      .filter(
        o =>
          tableMap.has(o.tableId) ||
          o.tableId.startsWith('takeaway_') ||
          o.serviceMode === 'delivery' ||
          o.serviceMode === 'pickup' ||
          o.serviceMode === 'counter'
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, tableMap]);

  // Status counts for current modality filter
  const statusCounts = useMemo(() => {
    const modeMatched = takeawayOrders.filter(o => {
      if (modeFilter === 'all') return true;
      const table = tableMap.get(o.tableId);
      return getEffectiveServiceMode(o, table) === modeFilter;
    });
    const pending = modeMatched.filter(
      o => (o.status === 'pending' || o.status === 'preparing') && o.deliveryStatus !== 'delivered'
    ).length;
    const delivered = modeMatched.filter(
      o => (o.status === 'delivered' || o.deliveryStatus === 'delivered') && o.status !== 'paid'
    ).length;
    const paid = modeMatched.filter(o => o.status === 'paid').length;
    return {
      all_active: pending + delivered,
      pending,
      delivered,
      paid,
    };
  }, [takeawayOrders, modeFilter, tableMap]);

  // Status filter first
  const statusFilteredOrders = useMemo(() => {
    return takeawayOrders.filter(o => {
      const isOrderDelivered = o.status === 'delivered' || o.deliveryStatus === 'delivered';
      if (filter === 'all_active') return o.status !== 'paid';
      if (filter === 'pending') return (o.status === 'pending' || o.status === 'preparing') && !isOrderDelivered;
      if (filter === 'delivered') return isOrderDelivered && o.status !== 'paid';
      if (filter === 'paid') return o.status === 'paid';
      return true;
    });
  }, [takeawayOrders, filter]);

  // Counts by modality within current status filter
  const modeCounts = useMemo(() => {
    const counts = { all: statusFilteredOrders.length, delivery: 0, pickup: 0, counter: 0, scheduled: 0 };
    statusFilteredOrders.forEach(o => {
      const table = tableMap.get(o.tableId);
      const mode = getEffectiveServiceMode(o, table);
      counts[mode]++;
      if (getEffectiveScheduledTime(o, table)) {
        counts.scheduled++;
      }
    });
    return counts;
  }, [statusFilteredOrders, tableMap]);

  // Final filtered orders (by status + modality)
  const filteredOrders = useMemo(() => {
    const list = statusFilteredOrders.filter(o => {
      if (modeFilter === 'all') return true;
      const table = tableMap.get(o.tableId);
      return getEffectiveServiceMode(o, table) === modeFilter;
    });

    // If organizing by schedule or viewing deliveries/pickups, sort scheduled orders chronologically
    return [...list].sort((a, b) => {
      const timeA = getEffectiveScheduledTime(a, tableMap.get(a.tableId));
      const timeB = getEffectiveScheduledTime(b, tableMap.get(b.tableId));
      if (timeA && timeB) {
        return timeA.localeCompare(timeB);
      }
      if (timeA && !timeB) return -1;
      if (!timeA && timeB) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [statusFilteredOrders, modeFilter, tableMap]);

  // Group orders by delivery schedule when organizeBySchedule is active
  const scheduleGroups = useMemo(() => {
    if (!organizeBySchedule) return null;

    const urgentOrders: Order[] = [];
    const slotMap = new Map<string, Order[]>();
    const unscheduledOrders: Order[] = [];
    const deliveredOrders: Order[] = [];

    filteredOrders.forEach(order => {
      const isOrderDelivered = order.status === 'delivered' || order.deliveryStatus === 'delivered';
      if (isOrderDelivered && order.status !== 'paid') {
        deliveredOrders.push(order);
        return;
      }

      const table = tableMap.get(order.tableId);
      const schedTime = getEffectiveScheduledTime(order, table);
      if (!schedTime) {
        unscheduledOrders.push(order);
        return;
      }

      const diffMins = getMinutesUntilScheduled(schedTime, now);
      if (order.status !== 'paid' && !isOrderDelivered && diffMins !== null && diffMins <= 15) {
        urgentOrders.push(order);
      } else {
        const slotLabel = getTimeSlotLabel(schedTime);
        const existing = slotMap.get(slotLabel) || [];
        existing.push(order);
        slotMap.set(slotLabel, existing);
      }
    });

    const sortedSlots = Array.from(slotMap.entries()).sort(([slotA], [slotB]) =>
      slotA.localeCompare(slotB)
    );

    return {
      urgentOrders,
      sortedSlots,
      unscheduledOrders,
      deliveredOrders,
    };
  }, [organizeBySchedule, filteredOrders, tableMap, now]);

  const handleSubmitNewOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newOrderName.trim();
    let defaultPrefix = 'Mostrador';
    if (newOrderMode === 'delivery') defaultPrefix = 'Delivery';
    if (newOrderMode === 'pickup') defaultPrefix = 'Retiro';

    const finalName = trimmedName
      ? trimmedName
      : `${defaultPrefix} ${newOrderTime ? newOrderTime : takeawayTables.length + 1}`;

    onAddTakeaway(finalName, {
      serviceMode: newOrderMode,
      scheduledTime: newOrderTime || undefined,
      deliveryAddress: newOrderMode === 'delivery' && newOrderAddress.trim() ? newOrderAddress.trim() : undefined,
      contactPhone: newOrderPhone.trim() ? newOrderPhone.trim() : undefined,
    });

    setShowNewOrderModal(false);
    setNewOrderName('');
    setNewOrderAddress('');
    setNewOrderPhone('');
  };

  // --- 15m, 10m, 5m Scheduled Delivery Alert Engine + New Delivery Order Alert ---
  const [activeAlerts, setActiveAlerts] = useState<DeliveryCountdownAlert[]>([]);
  const firedAlertKeysRef = useRef<Set<string>>(loadPersistedAck().keys);
  const silencedOrderIdsRef = useRef<Set<string>>(loadPersistedAck().orderIds);
  const knownDeliveryOrderIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    const persisted = loadPersistedAck();
    firedAlertKeysRef.current = persisted.keys;
    silencedOrderIdsRef.current = persisted.orderIds;
  }, [loadPersistedAck]);

  const toggleAlertsEnabled = useCallback(() => {
    setAlertsEnabled(prev => {
      const next = !prev;
      localStorage.setItem(alertsPrefKey, String(next));
      if (!next) {
        setActiveAlerts([]);
        stopActiveChime();
      }
      return next;
    });
  }, [alertsPrefKey, stopActiveChime]);

  const silenceOrderAlerts = useCallback(
    (orderId: string) => {
      stopActiveChime();
      closeSystemNotificationsForOrder(orderId);
      silencedOrderIdsRef.current.add(orderId);
      savePersistedAck(firedAlertKeysRef.current, silencedOrderIdsRef.current);
      setActiveAlerts(prev => prev.filter(a => a.orderId !== orderId));
    },
    [stopActiveChime, closeSystemNotificationsForOrder, savePersistedAck]
  );

  const sendSystemNotification = useCallback((title: string, body: string, tag: string) => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    try {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then(reg => {
            reg.showNotification(title, {
              body,
              tag,
              renotify: true,
              vibrate: [300, 150, 300, 150, 500],
            } as any);
          })
          .catch(() => {
            new Notification(title, { body, tag });
          });
      } else {
        new Notification(title, { body, tag });
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!shouldReceiveAlerts) return;

    // 0. Auto-prune any active alert whose order is already on_the_way, delivered, paid, silenced, or removed
    const orderById = new Map<string, Order>();
    takeawayOrders.forEach(o => orderById.set(o.id, o));
    setActiveAlerts(prev => {
      const next = prev.filter(alert => {
        if (silencedOrderIdsRef.current.has(alert.orderId)) return false;
        const ord = orderById.get(alert.orderId);
        if (!ord) return false;
        if (
          ord.status === 'paid' ||
          ord.status === 'delivered' ||
          ord.deliveryStatus === 'delivered' ||
          ord.deliveryStatus === 'on_the_way'
        ) {
          return false;
        }
        return true;
      });
      if (next.length === 0 && prev.length > 0) {
        stopActiveChime();
      }
      return next.length === prev.length ? prev : next;
    });

    // 1. Detect newly created Delivery orders after initial snapshot (only pending dispatch)
    const currentDeliveryOrders = takeawayOrders.filter(
      o =>
        o.status !== 'paid' &&
        o.status !== 'delivered' &&
        o.deliveryStatus !== 'delivered' &&
        o.deliveryStatus !== 'on_the_way' &&
        getEffectiveServiceMode(o, tableMap.get(o.tableId)) === 'delivery'
    );

    if (knownDeliveryOrderIdsRef.current === null) {
      knownDeliveryOrderIdsRef.current = new Set(currentDeliveryOrders.map(o => o.id));
    } else {
      currentDeliveryOrders.forEach(order => {
        if (!knownDeliveryOrderIdsRef.current!.has(order.id)) {
          knownDeliveryOrderIdsRef.current!.add(order.id);
          if (!alertsEnabled || silencedOrderIdsRef.current.has(order.id)) return;
          const table = tableMap.get(order.tableId);
          const orderName = table?.name || `Pedido #${order.orderNumber || order.id.slice(-4)}`;
          const sched = getEffectiveScheduledTime(order, table);
          const addr = getEffectiveAddress(order, table);
          const alertKey = `${order.id}_new_delivery`;
          if (!firedAlertKeysRef.current.has(alertKey)) {
            firedAlertKeysRef.current.add(alertKey);
            savePersistedAck(firedAlertKeysRef.current, silencedOrderIdsRef.current);
            const newAlert: DeliveryCountdownAlert = {
              key: alertKey,
              orderId: order.id,
              orderName,
              milestone: 'new_delivery',
              scheduledTime: sched || 'Inmediato',
              address: addr,
              diffMins: sched ? getMinutesUntilScheduled(sched, now) : null,
              triggeredAt: Date.now(),
            };
            setActiveAlerts(prev => [newAlert, ...prev.filter(a => a.key !== alertKey)]);
            playAlertChime('10m');
            sendSystemNotification(
              `🛵 Nuevo Pedido Delivery: ${orderName}`,
              `${sched ? `Entrega: ${sched} hrs · ` : ''}${addr || 'Revisar comanda en Mostrador'}`,
              alertKey
            );
          }
        }
      });
    }

    if (!alertsEnabled) return;

    // 2. Check 15 min, 10 min, and 5 min thresholds before scheduledTime
    // Skip any order already on_the_way, delivered, paid, or silenced!
    takeawayOrders.forEach(order => {
      if (
        order.status === 'paid' ||
        order.status === 'delivered' ||
        order.deliveryStatus === 'delivered' ||
        order.deliveryStatus === 'on_the_way' ||
        silencedOrderIdsRef.current.has(order.id)
      ) {
        return;
      }
      const table = tableMap.get(order.tableId);
      const effectiveMode = getEffectiveServiceMode(order, table);

      // Al rol de delivery solo le suenan notificaciones de pedidos de Delivery (no Para Retirar ni Mostrador)
      if (isDeliveryRole && !isAdminOrCashier && effectiveMode !== 'delivery') {
        return;
      }

      const schedTime = getEffectiveScheduledTime(order, table);
      if (!schedTime) return;

      const diffMins = getMinutesUntilScheduled(schedTime, now);
      if (diffMins === null) return;

      let milestoneToFire: '15m' | '10m' | '5m' | null = null;
      if (diffMins <= 5 && diffMins >= -5) {
        milestoneToFire = '5m';
      } else if (diffMins <= 10 && diffMins > 5) {
        milestoneToFire = '10m';
      } else if (diffMins <= 15 && diffMins > 10) {
        milestoneToFire = '15m';
      }

      if (!milestoneToFire) return;

      const alertKey = `${order.id}_${schedTime}_${milestoneToFire}`;
      if (firedAlertKeysRef.current.has(alertKey)) return;
      firedAlertKeysRef.current.add(alertKey);
      savePersistedAck(firedAlertKeysRef.current, silencedOrderIdsRef.current);

      const orderName = table?.name || `Pedido #${order.orderNumber || order.id.slice(-4)}`;
      const addr = getEffectiveAddress(order, table);

      const alertObj: DeliveryCountdownAlert = {
        key: alertKey,
        orderId: order.id,
        orderName,
        milestone: milestoneToFire,
        scheduledTime: schedTime,
        address: addr,
        diffMins,
        triggeredAt: Date.now(),
      };

      setActiveAlerts(prev => [alertObj, ...prev.filter(a => a.orderId !== order.id)]);
      playAlertChime(milestoneToFire);

      const titleMap = {
        '15m': `⏰ Faltan 15 min — Preparar Pedido (${orderName})`,
        '10m': `📦 Faltan 10 min — Alistar ${effectiveMode === 'pickup' ? 'Retiro' : 'Entrega'} (${orderName})`,
        '5m': `🚨 ¡Faltan 5 min! ${effectiveMode === 'pickup' ? 'Entrega en Local' : 'Salir a Reparto'} (${orderName})`,
      };
      sendSystemNotification(
        titleMap[milestoneToFire],
        `Hora ${effectiveMode === 'pickup' ? 'retiro' : 'entrega'}: ${schedTime} hrs${addr ? ` · Dir: ${addr}` : ''}`,
        alertKey
      );
    });
  }, [
    takeawayOrders,
    tableMap,
    now,
    shouldReceiveAlerts,
    alertsEnabled,
    isDeliveryRole,
    isAdminOrCashier,
    playAlertChime,
    stopActiveChime,
    sendSystemNotification,
    savePersistedAck,
  ]);

  // Repeat chime every 20s while there is an unacknowledged alert on screen
  useEffect(() => {
    if (activeAlerts.length === 0 || !shouldReceiveAlerts || !alertsEnabled) {
      stopActiveChime();
      return;
    }
    const hasUrgent5m = activeAlerts.some(a => a.milestone === '5m');
    const repeatInterval = setInterval(() => {
      playAlertChime(hasUrgent5m ? '5m' : '10m');
    }, 20000);
    return () => clearInterval(repeatInterval);
  }, [activeAlerts, shouldReceiveAlerts, alertsEnabled, playAlertChime, stopActiveChime]);

  const dismissAlert = (alert: DeliveryCountdownAlert) => {
    firedAlertKeysRef.current.add(alert.key);
    silenceOrderAlerts(alert.orderId);
  };

  const dismissAllAlerts = () => {
    activeAlerts.forEach(a => {
      firedAlertKeysRef.current.add(a.key);
      silencedOrderIdsRef.current.add(a.orderId);
      closeSystemNotificationsForOrder(a.orderId);
    });
    savePersistedAck(firedAlertKeysRef.current, silencedOrderIdsRef.current);
    setActiveAlerts([]);
    stopActiveChime();
  };

  const acknowledgeAndDisableAlerts = () => {
    dismissAllAlerts();
    setAlertsEnabled(false);
    localStorage.setItem(alertsPrefKey, 'false');
  };

  const triggerMarkOnTheWay = useCallback(
    async (order: Order) => {
      if (!onUpdateOrder) return;
      const table = tableMap.get(order.tableId);
      const label = table?.name || `Pedido #${order.orderNumber || order.id.slice(-4)}`;
      const driverName =
        userProfile?.displayName ||
        (userProfile?.email ? userProfile.email.split('@')[0] : 'Repartidor');

      // 1. Immediately stop sound/vibration and silence all future alerts for this order
      silenceOrderAlerts(order.id);
      setActionFeedback({
        message: `En camino con ${label} · Alertas silenciadas`,
        tone: 'sky',
      });

      // 2. Persist status update (optimistic in useFirebaseSync so UI flips immediately)
      try {
        await onUpdateOrder({
          ...order,
          deliveryStatus: 'on_the_way',
          deliveryDriverId: userProfile?.id || '',
          deliveryDriverName: driverName,
          dispatchedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      } catch (err: any) {
        console.warn('Error updating order to on_the_way:', err);
        setActionFeedback(null);
        const msg = err instanceof Error ? err.message : String(err || '');
        const isPerm = msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient');
        appToast(
          isPerm
            ? 'No tienes permisos para actualizar este pedido. Verifica que tu usuario tenga rol Delivery en el local.'
            : 'No se pudo actualizar el pedido a "En camino". Verifica tu conexión e intenta nuevamente.',
          'error'
        );
      }
    },
    [onUpdateOrder, tableMap, userProfile, silenceOrderAlerts]
  );

  const handleMarkOnTheWay = (e: React.MouseEvent, order: Order) => {
    e.stopPropagation();
    void triggerMarkOnTheWay(order);
  };

  const handleOpenDeliveredModal = (e: React.MouseEvent, order: Order, table: Table) => {
    e.stopPropagation();
    setSelectedDeliveryPayMethod(order.reportedPaymentMethod || deliveryPayOptions[0] || 'Efectivo');
    setOrderToMarkDelivered({ order, table });
  };

  const handleConfirmDeliveredWithPayment = async () => {
    if (!orderToMarkDelivered || !onUpdateOrder) return;
    const { order, table } = orderToMarkDelivered;
    const payMethod = selectedDeliveryPayMethod || 'Efectivo';
    const driverName =
      order.deliveryDriverName ||
      userProfile?.displayName ||
      (userProfile?.email ? userProfile.email.split('@')[0] : 'Repartidor');

    // 1. Immediately close modal and stop all sounds, vibrations, and alerts before awaiting network
    setOrderToMarkDelivered(null);
    silenceOrderAlerts(order.id);
    setActionFeedback({
      message: `${table.name} marcado como entregado (${payMethod}) · Listo en Por Cobrar`,
      tone: 'emerald',
    });

    // 2. Persist delivered state (optimistically applied in useFirebaseSync immediately)
    try {
      await onUpdateOrder({
        ...order,
        status: 'delivered',
        deliveryStatus: 'delivered',
        deliveryDriverId: order.deliveryDriverId || userProfile?.id || '',
        deliveryDriverName: driverName,
        deliveredAt: new Date().toISOString(),
        reportedPaymentMethod: payMethod,
        updatedAt: new Date().toISOString(),
      });
    } catch (err: any) {
      console.warn('Error confirming delivered order:', err);
      setActionFeedback(null);
      const msg = err instanceof Error ? err.message : String(err || '');
      const isPerm = msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient');
      appToast(
        isPerm
          ? 'No tienes permisos para marcar este pedido como entregado. Verifica tu rol o recarga la app.'
          : 'No se pudo marcar el pedido como entregado. Verifica tu conexión e intenta nuevamente.',
        'error'
      );
    }
  };

  const renderOrderCard = (order: Order) => {
    const table = tableMap.get(order.tableId) || {
      id: order.tableId,
      name: order.customerName || `Pedido #${order.orderNumber || order.id.slice(-4)}`,
      isTakeaway: true,
    };

    const serviceMode = getEffectiveServiceMode(order, table);
    const scheduledTime = getEffectiveScheduledTime(order, table);
    const deliveryAddress = getEffectiveAddress(order, table);
    const contactPhone = getEffectivePhone(order, table);
    const diffMins = scheduledTime ? getMinutesUntilScheduled(scheduledTime, now) : null;

    const total = order.items.reduce((acc, item) => {
      const modsPrice = item.modifiers?.reduce((mAcc, m) => mAcc + m.priceModifier, 0) || 0;
      return acc + (item.price + modsPrice) * item.quantity;
    }, 0);

    const isPending = order.status === 'pending' || order.status === 'preparing';
    const isOnTheWay = isPending && order.deliveryStatus === 'on_the_way';
    const isDelivered = order.status === 'delivered' || order.deliveryStatus === 'delivered';
    const isPaid = order.status === 'paid';
    const isSelected = selectedOrderIds.includes(order.id);

    const isOverdue = !isPaid && !isDelivered && diffMins !== null && diffMins < 0;
    const isUrgent = !isPaid && !isDelivered && diffMins !== null && diffMins >= 0 && diffMins <= 15;

    return (
      <motion.div
        key={order.id}
        layout
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        whileHover={{ y: -4 }}
        onClick={() => {
          if (isSelectionMode && !isPaid) {
            toggleOrderSelection(order.id);
          } else if (!isSelectionMode) {
            onTableClick(table, order);
          }
        }}
        className={cn(
          'relative rounded-3xl p-5 cursor-pointer border transition-all flex flex-col justify-between overflow-hidden shadow-lg group min-h-[240px]',
          isDark
            ? 'bg-[#0f1a36] hover:bg-[#152347] text-white'
            : 'bg-white hover:bg-slate-50 text-slate-900',
          isSelected
            ? 'ring-4 ring-brand-gold border-brand-gold bg-brand-gold/10'
            : isOnTheWay
              ? 'border-sky-400 ring-2 ring-sky-400/35 shadow-sky-500/15'
              : isOverdue
                ? 'border-red-500 ring-2 ring-red-500/35 shadow-red-500/15'
                : isUrgent
                  ? 'border-amber-500 ring-2 ring-amber-500/25 shadow-amber-500/10'
                  : isPending
                    ? isDark
                      ? 'border-amber-400/40 shadow-amber-500/5'
                      : 'border-amber-400 shadow-amber-500/10'
                    : isDelivered
                      ? isDark
                        ? 'border-emerald-400/50 shadow-emerald-500/10'
                        : 'border-emerald-500 shadow-emerald-500/10'
                      : isDark
                        ? 'border-emerald-400/40'
                        : 'border-emerald-400',
          isSelectionMode && isPaid && 'opacity-40 pointer-events-none'
        )}
      >
        {/* Top Colored Urgency / Status Accent Bar */}
        <div
          className={cn(
            'absolute top-0 left-0 right-0 h-1.5',
            isOnTheWay
              ? 'bg-sky-400'
              : isOverdue
                ? 'bg-red-600'
                : isUrgent
                  ? 'bg-amber-500'
                  : isDelivered && !isPaid
                    ? 'bg-emerald-500'
                    : serviceMode === 'delivery'
                      ? 'bg-sky-600'
                      : serviceMode === 'pickup'
                        ? 'bg-purple-600'
                        : isPending
                          ? 'bg-amber-500'
                          : 'bg-emerald-600'
          )}
        />

        {/* Selection Overlay Checkbox */}
        {isSelectionMode && !isPaid && (
          <div className="absolute top-4 right-4 z-20">
            {isSelected ? (
              <div className="bg-brand-gold text-brand-blue-dark p-1.5 rounded-lg shadow-lg">
                <CheckSquare size={20} strokeWidth={3} />
              </div>
            ) : (
              <div
                className={cn(
                  'p-1.5 rounded-lg border',
                  isDark ? 'bg-slate-900/80 border-white/30 text-white/80' : 'bg-white border-slate-400 text-slate-600'
                )}
              >
                <Square size={20} />
              </div>
            )}
          </div>
        )}

        <div>
          {/* Top Row: Modality Badge + Order Status Badge */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* Modality Badge */}
              {serviceMode === 'delivery' ? (
                <span
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider flex items-center gap-1 border',
                    isDark
                      ? 'bg-sky-500/20 text-sky-200 border-sky-400/40'
                      : 'bg-sky-100 text-sky-900 border-sky-300'
                  )}
                >
                  <Truck size={12} /> Delivery
                </span>
              ) : serviceMode === 'pickup' ? (
                <span
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider flex items-center gap-1 border',
                    isDark
                      ? 'bg-purple-500/25 text-purple-200 border-purple-400/40'
                      : 'bg-purple-100 text-purple-900 border-purple-300'
                  )}
                >
                  <Package size={12} /> Retiro
                </span>
              ) : (
                <span
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-[11px] font-black uppercase tracking-wider flex items-center gap-1 border',
                    isDark
                      ? 'bg-white/15 text-slate-100 border-white/20'
                      : 'bg-slate-200 text-slate-900 border-slate-300'
                  )}
                >
                  <Zap size={12} /> Mostrador
                </span>
              )}

              {/* Order Status Badge */}
              <span
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1 border',
                  isOnTheWay
                    ? isDark
                      ? 'bg-sky-500/30 text-sky-100 border-sky-400'
                      : 'bg-sky-600 text-white border-sky-700'
                    : isPending
                      ? isDark
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                        : 'bg-amber-100 text-amber-950 border-amber-300'
                      : isDelivered && !isPaid
                        ? isDark
                          ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
                          : 'bg-emerald-100 text-emerald-950 border-emerald-400'
                        : isDark
                          ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                          : 'bg-emerald-100 text-emerald-950 border-emerald-300'
                )}
              >
                {isOnTheWay && (
                  <>
                    <Navigation size={11} /> En Camino
                  </>
                )}
                {isPending && !isOnTheWay && (
                  <>
                    <Utensils size={11} /> En Preparación
                  </>
                )}
                {isDelivered && !isPaid && (
                  <>
                    <CheckCircle2 size={11} /> Entregado · Por Cobrar
                  </>
                )}
                {isPaid && (
                  <>
                    <CheckCircle2 size={11} /> Pagado
                  </>
                )}
              </span>
            </div>

            {/* Creation timestamp */}
            {!scheduledTime && (
              <span
                className={cn(
                  'text-[11px] font-mono font-semibold flex items-center gap-1',
                  isDark ? 'text-slate-300' : 'text-slate-600'
                )}
              >
                <Clock size={11} />
                {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>

          {/* Highlighted Scheduled Time Banner (if scheduled) */}
          {scheduledTime && (
            <div
              className={cn(
                'mb-3 px-3 py-2 rounded-2xl border flex items-center justify-between gap-2',
                isOverdue
                  ? isDark
                    ? 'bg-red-950/70 border-red-400/50 text-red-100'
                    : 'bg-red-100 border-red-300 text-red-950'
                  : isUrgent
                    ? isDark
                      ? 'bg-amber-950/60 border-amber-400/50 text-amber-100'
                      : 'bg-amber-100 border-amber-400 text-amber-950'
                    : isDark
                      ? 'bg-brand-gold/15 border-brand-gold/40 text-brand-gold'
                      : 'bg-amber-50 border-amber-300 text-slate-950'
              )}
            >
              <div className="flex items-center gap-2">
                <CalendarClock size={16} className={cn('shrink-0', !isOverdue && !isUrgent && (isDark ? 'text-brand-gold' : 'text-amber-700'))} />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider block opacity-90">
                    {serviceMode === 'delivery' ? 'Hora de Entrega' : 'Hora de Retiro'}
                  </span>
                  <span className="text-base font-black leading-none">{scheduledTime} hrs</span>
                </div>
              </div>

              {!isPaid && diffMins !== null && (
                <span
                  className={cn(
                    'px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0',
                    isOverdue
                      ? 'bg-red-600 text-white animate-pulse'
                      : isUrgent
                        ? 'bg-amber-500 text-brand-blue-dark'
                        : isDark
                          ? 'bg-slate-900 text-white border border-white/15'
                          : 'bg-white text-slate-900 border border-slate-300'
                  )}
                >
                  {diffMins < 0
                    ? `Atrasado ${Math.abs(diffMins)}m`
                    : diffMins === 0
                      ? '¡Ahora!'
                      : diffMins < 60
                        ? `En ${diffMins} min`
                        : `En ${Math.floor(diffMins / 60)}h ${diffMins % 60}m`}
                </span>
              )}
            </div>
          )}

          {/* Customer / Order Title */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <h3 className="text-lg font-bold font-display leading-tight flex items-center gap-2">
              <UserIcon size={16} className="text-brand-gold shrink-0" />
              <span className="truncate">{table.isTakeaway ? (order.customerName || table.name) : (order.customerName ? `${table.name} · ${order.customerName}` : table.name)}</span>
            </h3>
            {order.orderNumber && (
              <span
                className={cn(
                  'text-xs px-2 py-0.5 rounded-md font-mono font-bold shrink-0 border',
                  isDark ? 'bg-white/10 border-white/15 text-slate-100' : 'bg-slate-100 border-slate-200 text-slate-800'
                )}
              >
                #{order.orderNumber}
              </span>
            )}
          </div>

          {/* Delivery Address & Contact Phone */}
          {(deliveryAddress || contactPhone) && (
            <div
              className={cn(
                'mb-3 p-2.5 rounded-xl text-xs space-y-1 border',
                isDark ? 'bg-slate-900/80 border-white/10 text-slate-100' : 'bg-slate-100 border-slate-200 text-slate-800'
              )}
            >
              {deliveryAddress && (
                <div className="flex items-start gap-1.5 font-medium">
                  <MapPin size={13} className={cn('shrink-0 mt-0.5', isDark ? 'text-sky-400' : 'text-sky-700')} />
                  <span className="line-clamp-2 leading-snug">{deliveryAddress}</span>
                </div>
              )}
              {contactPhone && (
                <div className="flex items-center gap-1.5 font-medium">
                  <Phone size={12} className="text-brand-gold shrink-0" />
                  <span className="font-mono">{contactPhone}</span>
                </div>
              )}
            </div>
          )}

          {/* Live Delivery Status Info (En Camino / Entregado + Método de Pago Reportado) */}
          {(isOnTheWay || (isDelivered && !isPaid)) && (
            <div
              className={cn(
                'mb-3 px-3 py-2 rounded-xl border text-xs flex flex-col gap-1',
                isOnTheWay
                  ? isDark
                    ? 'bg-sky-950/70 border-sky-400/40 text-sky-100'
                    : 'bg-sky-50 border-sky-300 text-sky-950'
                  : isDark
                    ? 'bg-emerald-950/70 border-emerald-400/40 text-emerald-100'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-950'
              )}
            >
              {isOnTheWay && (
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="flex items-center gap-1.5 truncate">
                    <Truck size={13} className="shrink-0 text-sky-400" />
                    <span>En reparto: {order.deliveryDriverName || 'Repartidor'}</span>
                  </span>
                  {order.dispatchedAt && (
                    <span className="font-mono text-[10px] opacity-80 shrink-0">
                      Salió {new Date(order.dispatchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
              )}

              {isDelivered && !isPaid && (
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="shrink-0 text-emerald-500" />
                    <span>
                      Entregado{order.deliveryDriverName ? ` por ${order.deliveryDriverName}` : ''}
                    </span>
                  </span>
                  {order.reportedPaymentMethod && (
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-md font-black text-[10px] uppercase tracking-wider border',
                        isDark
                          ? 'bg-brand-gold/20 border-brand-gold/50 text-brand-gold'
                          : 'bg-amber-100 border-amber-400 text-amber-950'
                      )}
                    >
                      Pago: {order.reportedPaymentMethod}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Order Items Preview */}
          <div className="space-y-1 mb-3 max-h-24 overflow-hidden relative">
            {order.items.slice(0, 3).map((item, idx) => (
              <div
                key={idx}
                className={cn(
                  'text-xs flex justify-between items-center font-medium',
                  isDark ? 'text-slate-200' : 'text-slate-700'
                )}
              >
                <span className="truncate pr-2">
                  <strong className="text-brand-gold">{item.quantity}x</strong> {item.name}
                </span>
              </div>
            ))}
            {order.items.length > 3 && (
              <div className="text-[10px] font-bold text-brand-gold italic">
                + {order.items.length - 3} productos más...
              </div>
            )}
          </div>
        </div>

        {/* Footer: Total + Delivery / Cashier Quick Actions */}
        <div
          className={cn(
            'pt-3 border-t flex flex-col gap-2.5 mt-auto',
            isDark ? 'border-white/15' : 'border-slate-200'
          )}
        >
          <div className="flex items-end justify-between">
            <div>
              <span
                className={cn(
                  'text-[10px] uppercase tracking-wider block font-bold',
                  isDark ? 'text-slate-300' : 'text-slate-600'
                )}
              >
                Total Pedido
              </span>
              <span className="text-xl font-black font-mono tabular-nums text-brand-gold">
                ${total.toLocaleString('es-CL')}
              </span>
            </div>

            <div
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-bold transition-all border',
                isDark
                  ? 'bg-white/10 border-white/15 text-white group-hover:bg-brand-gold group-hover:text-brand-blue-dark group-hover:border-brand-gold'
                  : 'bg-slate-100 border-slate-300 text-slate-900 group-hover:bg-brand-gold group-hover:text-brand-blue-dark group-hover:border-brand-gold'
              )}
            >
              {isPaid ? 'Ver Detalle' : 'Ver Comanda →'}
            </div>
          </div>

          {/* Direct Action Buttons for Delivery Driver & Cashier/Admin */}
          {!isPaid && !isSelectionMode && onUpdateOrder && (
            <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
              {/* 1. If Delivery order and not yet on the way or delivered -> "Llevar Pedido (En Camino)" */}
              {serviceMode === 'delivery' && !isOnTheWay && !isDelivered && (
                <button
                  type="button"
                  onClick={e => handleMarkOnTheWay(e, order)}
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-sky-600/20 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Truck size={14} className="shrink-0" />
                  <span>Llevar Pedido</span>
                </button>
              )}

              {/* 2. If not yet delivered -> "Marcar Entregado" (opens pre-payment modal) */}
              {!isDelivered && (serviceMode === 'delivery' || serviceMode === 'pickup' || isDeliveryRole) && (
                <button
                  type="button"
                  onClick={e => handleOpenDeliveredModal(e, order, table)}
                  className={cn(
                    'flex-1 min-h-[42px] px-3 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap',
                    isOnTheWay
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/25'
                      : isDark
                        ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/40'
                        : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-950 border border-emerald-300'
                  )}
                >
                  <CheckCircle2 size={14} className="shrink-0" />
                  <span>Marcar Entregado</span>
                </button>
              )}

              {/* 3. If already Delivered -> Admin/Cashier confirms payment in 1 click */}
              {isDelivered && canCheckout && onConfirmDeliveryPayment && (
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    onConfirmDeliveryPayment(table, order);
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-brand-gold hover:bg-yellow-500 text-brand-blue-dark font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-brand-gold/25 transition-all cursor-pointer whitespace-nowrap"
                >
                  <CreditCard size={15} className="shrink-0" />
                  <span>
                    Confirmar Cobro
                    {order.reportedPaymentMethod ? ` (${order.reportedPaymentMethod})` : ''}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Active Countdown & New Delivery Alert Banner (15m / 10m / 5m) */}
      <AnimatePresence>
        {alertsEnabled && activeAlerts.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className={cn(
              'p-4 rounded-3xl border-2 shadow-2xl space-y-3',
              activeAlerts.some(a => a.milestone === '5m')
                ? isDark
                  ? 'bg-red-950/90 border-red-500 text-white'
                  : 'bg-red-50 border-red-500 text-red-950'
                : isDark
                  ? 'bg-amber-950/90 border-brand-gold text-white'
                  : 'bg-amber-50 border-amber-500 text-slate-950'
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-gold text-brand-blue-dark">
                  <BellRing size={20} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-black text-sm uppercase tracking-wider">
                    Alertas de Preparación y Entrega Activas ({activeAlerts.length})
                  </h3>
                  <p className="text-xs opacity-85">
                    Avisos automáticos a los 15, 10 y 5 minutos antes de la hora de entrega
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={dismissAllAlerts}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-brand-gold text-brand-blue-dark font-black text-xs hover:bg-yellow-500 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <CheckCheck size={15} />
                  <span>Ya Enterado</span>
                </button>
                <button
                  type="button"
                  onClick={acknowledgeAndDisableAlerts}
                  className={cn(
                    'min-h-[40px] px-4 py-2 rounded-xl font-black text-xs border transition-colors cursor-pointer flex items-center gap-1.5',
                    isDark
                      ? 'bg-red-600/85 hover:bg-red-600 text-white border-red-400/60'
                      : 'bg-red-600 hover:bg-red-700 text-white border-red-700'
                  )}
                  title="Marca como enterado y desactiva todas las notificaciones sonoras en este dispositivo"
                >
                  <BellOff size={15} />
                  <span>Enterado y Desactivar</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {activeAlerts.map(alert => {
                const matchedOrder = takeawayOrders.find(o => o.id === alert.orderId);
                const matchedMode = matchedOrder
                  ? getEffectiveServiceMode(matchedOrder, tableMap.get(matchedOrder.tableId))
                  : 'delivery';
                const canTakeOrder =
                  Boolean(matchedOrder && onUpdateOrder) &&
                  matchedMode === 'delivery' &&
                  matchedOrder!.deliveryStatus !== 'on_the_way' &&
                  matchedOrder!.deliveryStatus !== 'delivered' &&
                  matchedOrder!.status !== 'delivered' &&
                  matchedOrder!.status !== 'paid';

                return (
                <div
                  key={alert.key}
                  className={cn(
                    'p-3 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3',
                    isDark ? 'bg-black/35 border-white/15' : 'bg-white border-slate-200 shadow-sm'
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-md text-[10px] font-black uppercase',
                          alert.milestone === '5m'
                            ? 'bg-red-600 text-white'
                            : alert.milestone === '10m'
                              ? 'bg-orange-500 text-white'
                              : alert.milestone === '15m'
                                ? 'bg-amber-500 text-brand-blue-dark'
                                : 'bg-sky-600 text-white'
                        )}
                      >
                        {alert.milestone === '5m'
                          ? '¡5 MIN ANTES! SALIR AHORA'
                          : alert.milestone === '10m'
                            ? '10 MIN ANTES · ALISTAR'
                            : alert.milestone === '15m'
                              ? '15 MIN ANTES · PREPARAR'
                              : 'NUEVO DELIVERY'}
                      </span>
                      <span className="font-mono text-xs font-bold">
                        Entrega: {alert.scheduledTime} hrs
                      </span>
                    </div>
                    <p className="font-bold text-sm truncate mt-1">{alert.orderName}</p>
                    {alert.address && (
                      <p className="text-xs opacity-80 truncate">{alert.address}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {canTakeOrder && matchedOrder && (
                      <button
                        type="button"
                        onClick={() => void triggerMarkOnTheWay(matchedOrder)}
                        className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shrink-0 cursor-pointer flex items-center gap-1.5 shadow-sm whitespace-nowrap"
                      >
                        <Truck size={14} />
                        <span>Llevar Pedido</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => dismissAlert(alert)}
                      className={cn(
                        'min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border shrink-0 cursor-pointer flex items-center gap-1.5 whitespace-nowrap',
                        isDark
                          ? 'bg-white/10 border-white/20 hover:bg-white/20 text-white'
                          : 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-900'
                      )}
                    >
                      <CheckCheck size={14} />
                      <span>Silenciar</span>
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Instant confirmation feedback banner (En Camino / Entregado) */}
      <AnimatePresence>
        {actionFeedback && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={cn(
              'px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-sm font-semibold',
              actionFeedback.tone === 'emerald'
                ? isDark
                  ? 'bg-emerald-950/75 border-emerald-500/50 text-emerald-100'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : isDark
                  ? 'bg-sky-950/75 border-sky-500/50 text-sky-100'
                  : 'bg-sky-50 border-sky-300 text-sky-900'
            )}
          >
            <div className="flex items-center gap-2 min-w-0">
              {actionFeedback.tone === 'emerald' ? (
                <CheckCircle2 size={18} className="shrink-0 text-emerald-500" />
              ) : (
                <Truck size={18} className="shrink-0 text-sky-500" />
              )}
              <span className="truncate">{actionFeedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionFeedback(null)}
              className="p-1 rounded-lg opacity-75 hover:opacity-100 cursor-pointer shrink-0"
              aria-label="Cerrar aviso"
            >
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header & Main Action Bar */}
      <div
        className={cn(
          'flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 p-6 rounded-3xl border shadow-xl backdrop-blur-md',
          isDark ? 'bg-[#0f1a36] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
        )}
      >
        <div>
          <h2 className="text-2xl font-bold font-display flex items-center gap-3">
            <div className="p-3 bg-brand-gold text-brand-blue-dark rounded-2xl shadow-lg shadow-brand-gold/20">
              <ShoppingBag size={24} />
            </div>
            Mostrador, Retiros y Delivery
          </h2>
          <p className={cn('text-sm mt-1', isDark ? 'text-slate-300' : 'text-slate-600')}>
            Organiza tus pedidos inmediatos, reservas para retirar y despachos por horario de entrega
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          {!isSelectionMode ? (
            <>
              {/* Modo Turno Activo + Toggle Desactivar Notificaciones */}
              {shouldReceiveAlerts && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleAlertsEnabled}
                    className={cn(
                      'px-3.5 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 border transition-all text-xs cursor-pointer',
                      alertsEnabled
                        ? isDark
                          ? 'bg-brand-gold/15 border-brand-gold/50 text-brand-gold hover:bg-brand-gold/25'
                          : 'bg-amber-100 border-amber-400 text-amber-950 hover:bg-amber-200'
                        : isDark
                          ? 'bg-red-950/60 border-red-400/50 text-red-200 hover:bg-red-900/70'
                          : 'bg-red-50 border-red-300 text-red-800 hover:bg-red-100'
                    )}
                    title={
                      alertsEnabled
                        ? 'Toca para desactivar todas las notificaciones y sonidos de delivery'
                        : 'Notificaciones desactivadas. Toca para volver a activarlas'
                    }
                  >
                    {alertsEnabled ? <BellRing size={16} /> : <BellOff size={16} />}
                    <span>
                      {alertsEnabled ? 'Notificaciones Activas' : 'Notificaciones Desactivadas'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleWakeLockMode}
                    className={cn(
                      'px-3.5 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 border transition-all text-xs cursor-pointer',
                      wakeLockEnabled
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-600/20'
                        : isDark
                          ? 'border-white/20 text-slate-200 bg-white/5 hover:bg-white/10'
                          : 'border-slate-300 text-slate-800 bg-slate-100 hover:bg-slate-200'
                    )}
                    title="Mantiene el celular despierto (Wake Lock) y con sonido activo para avisar 15, 10 y 5 min antes de cada entrega"
                  >
                    <Smartphone size={16} />
                    <span>
                      {wakeLockEnabled
                        ? `Celular Despierto (${wakeLockActive ? 'Activo' : 'Listo'})`
                        : 'Mantener Celular Despierto'}
                    </span>
                  </button>

                  {alertsEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        requestWakeLockAndAudioKeepAlive();
                        playAlertChime('5m');
                      }}
                      className={cn(
                        'p-3 rounded-2xl border transition-all cursor-pointer',
                        isDark
                          ? 'border-white/20 bg-white/5 hover:bg-white/10 text-brand-gold'
                          : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800'
                      )}
                      title="Probar sonido y vibración de alerta (15/10/5 min)"
                    >
                      <Volume2 size={16} />
                    </button>
                  )}
                </div>
              )}

              {!isDeliveryOnlyUser && onMergeAndPay && takeawayOrders.filter(o => o.status !== 'paid').length >= 2 && (
                <button
                  onClick={() => setIsSelectionMode(true)}
                  className={cn(
                    'px-3.5 py-3 rounded-2xl font-bold flex items-center justify-center gap-2 border transition-all text-xs cursor-pointer',
                    isDark
                      ? 'border-brand-gold/50 text-brand-gold bg-brand-gold/10 hover:bg-brand-gold/20'
                      : 'border-slate-300 text-slate-800 bg-slate-100 hover:bg-slate-200'
                  )}
                >
                  <Layers size={16} />
                  <span>Unir Cuentas</span>
                </button>
              )}

              {/* Nuevo Delivery Programado */}
              <button
                onClick={() => openNewOrderModal('delivery')}
                className="flex-1 sm:flex-initial px-4 py-3 bg-sky-700 hover:bg-sky-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-sky-700/25 hover:scale-[1.02] active:scale-95 transition-all text-sm cursor-pointer"
              >
                <Truck size={18} />
                <span>+ Delivery</span>
              </button>

              {/* Nuevo Para Retirar / Reserva */}
              <button
                onClick={() => openNewOrderModal('pickup')}
                className="flex-1 sm:flex-initial px-4 py-3 bg-purple-700 hover:bg-purple-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-purple-700/25 hover:scale-[1.02] active:scale-95 transition-all text-sm cursor-pointer"
              >
                <Package size={18} />
                <span>+ Para Retirar</span>
              </button>

              {/* Pedido Rápido Mostrador (oculto para rol exclusivo Delivery) */}
              {!isDeliveryOnlyUser && (
                <button
                  onClick={() => onAddTakeaway(undefined, { serviceMode: 'counter' })}
                  className="flex-1 sm:flex-initial px-5 py-3 bg-brand-gold text-brand-blue-dark rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-brand-gold/20 hover:scale-[1.02] active:scale-95 transition-all text-sm cursor-pointer"
                >
                  <Plus size={18} strokeWidth={3} />
                  <span>Pedido Rápido</span>
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs font-bold mr-2 text-brand-gold">
                {selectedOrderIds.length} seleccionados
              </span>
              <button
                onClick={handleConfirmMerge}
                disabled={selectedOrderIds.length < 2}
                className="flex-1 sm:flex-initial px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 hover:scale-[1.02] active:scale-95 transition-all text-sm cursor-pointer"
              >
                <DollarSign size={18} strokeWidth={3} />
                <span>Unir y Pagar</span>
              </button>
              <button
                onClick={() => {
                  setIsSelectionMode(false);
                  setSelectedOrderIds([]);
                }}
                className={cn(
                  'p-3 rounded-2xl font-bold flex items-center justify-center border transition-all cursor-pointer',
                  isDark ? 'border-white/20 bg-white/10 hover:bg-white/20 text-white' : 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-800'
                )}
              >
                <X size={18} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filters & Schedule Organization Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Modality Filter Buttons (Todos / Delivery / Para Retirar / Mostrador) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setModeFilter('all')}
            className={cn(
              'px-4 py-2.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all flex items-center gap-2 border cursor-pointer',
              modeFilter === 'all'
                ? 'bg-brand-gold text-brand-blue-dark border-brand-gold shadow-md'
                : isDark
                  ? 'bg-slate-800/90 border-white/15 text-slate-100 hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
            )}
          >
            <span>Todos</span>
            <span
              className={cn(
                'px-1.5 py-0.5 rounded-md text-[10px] font-black',
                modeFilter === 'all'
                  ? 'bg-brand-blue-dark/15 text-brand-blue-dark'
                  : isDark
                    ? 'bg-white/15 text-white'
                    : 'bg-slate-200 text-slate-900'
              )}
            >
              {modeCounts.all}
            </span>
          </button>

          <button
            onClick={() => {
              setModeFilter('delivery');
              setOrganizeBySchedule(true);
            }}
            className={cn(
              'px-4 py-2.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all flex items-center gap-2 border cursor-pointer',
              modeFilter === 'delivery'
                ? 'bg-sky-700 text-white border-sky-600 shadow-md shadow-sky-700/20'
                : isDark
                  ? 'bg-sky-950/70 border-sky-400/35 text-sky-200 hover:bg-sky-900/70'
                  : 'bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100'
            )}
          >
            <Truck size={15} />
            <span>Delivery</span>
            <span
              className={cn(
                'px-1.5 py-0.5 rounded-md text-[10px] font-black',
                modeFilter === 'delivery'
                  ? 'bg-black/25 text-white'
                  : isDark
                    ? 'bg-sky-400/25 text-sky-100'
                    : 'bg-sky-200 text-sky-950'
              )}
            >
              {modeCounts.delivery}
            </span>
          </button>

          <button
            onClick={() => {
              setModeFilter('pickup');
              setOrganizeBySchedule(true);
            }}
            className={cn(
              'px-4 py-2.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all flex items-center gap-2 border cursor-pointer',
              modeFilter === 'pickup'
                ? 'bg-purple-700 text-white border-purple-600 shadow-md shadow-purple-700/20'
                : isDark
                  ? 'bg-purple-950/70 border-purple-400/35 text-purple-200 hover:bg-purple-900/70'
                  : 'bg-purple-50 border-purple-300 text-purple-900 hover:bg-purple-100'
            )}
          >
            <Package size={15} />
            <span>Para Retirar</span>
            <span
              className={cn(
                'px-1.5 py-0.5 rounded-md text-[10px] font-black',
                modeFilter === 'pickup'
                  ? 'bg-black/25 text-white'
                  : isDark
                    ? 'bg-purple-400/25 text-purple-100'
                    : 'bg-purple-200 text-purple-950'
              )}
            >
              {modeCounts.pickup}
            </span>
          </button>

          <button
            onClick={() => setModeFilter('counter')}
            className={cn(
              'px-4 py-2.5 rounded-xl font-bold text-xs whitespace-nowrap transition-all flex items-center gap-2 border cursor-pointer',
              modeFilter === 'counter'
                ? 'bg-brand-gold text-brand-blue-dark border-brand-gold shadow-md'
                : isDark
                  ? 'bg-slate-800/90 border-white/15 text-slate-100 hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
            )}
          >
            <Zap size={15} />
            <span>Mostrador</span>
            <span
              className={cn(
                'px-1.5 py-0.5 rounded-md text-[10px] font-black',
                modeFilter === 'counter'
                  ? 'bg-brand-blue-dark/15 text-brand-blue-dark'
                  : isDark
                    ? 'bg-white/15 text-white'
                    : 'bg-slate-200 text-slate-900'
              )}
            >
              {modeCounts.counter}
            </span>
          </button>
        </div>

        {/* Right: View Toggle (Organizar por Horario vs Cuadrícula simple) + Status Tabs */}
        <div className="flex flex-wrap items-center gap-2 justify-between md:justify-end">
          <button
            onClick={() => setOrganizeBySchedule(prev => !prev)}
            className={cn(
              'px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 border transition-all cursor-pointer',
              organizeBySchedule
                ? isDark
                  ? 'bg-brand-gold/20 border-brand-gold text-brand-gold shadow-sm'
                  : 'bg-amber-100 border-amber-500 text-amber-950 shadow-sm'
                : isDark
                  ? 'bg-slate-800/90 border-white/15 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
            )}
            title="Agrupar pedidos en bloques según su horario de entrega o retiro"
          >
            {organizeBySchedule ? <CalendarClock size={15} /> : <LayoutGrid size={15} />}
            <span>{organizeBySchedule ? 'Vista por Horario de Entrega' : 'Vista General'}</span>
          </button>

          <div
            className={cn(
              'flex items-center gap-1 p-1 rounded-xl border',
              isDark ? 'bg-slate-900 border-white/15' : 'bg-slate-200/80 border-slate-300'
            )}
          >
            {(isDeliveryWorkflowUser
              ? [
                  { id: 'pending', label: `Por Entregar (${statusCounts.pending})` },
                  { id: 'delivered', label: `Entregados (${statusCounts.delivered})` },
                  { id: 'all_active', label: 'Todos Activos' },
                  { id: 'paid', label: 'Pagados' },
                ]
              : [
                  { id: 'all_active', label: `Activos (${statusCounts.all_active})` },
                  { id: 'pending', label: `En Curso (${statusCounts.pending})` },
                  { id: 'delivered', label: `Por Cobrar (${statusCounts.delivered})` },
                  { id: 'paid', label: 'Pagados' },
                ]
            ).map(tab => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as any)}
                className={cn(
                  'px-3 py-1.5 rounded-lg font-bold text-xs whitespace-nowrap transition-all cursor-pointer tabular-nums',
                  filter === tab.id
                    ? 'bg-brand-gold text-brand-blue-dark shadow-sm'
                    : isDark
                      ? 'text-slate-200 hover:text-white hover:bg-white/10'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-white/80'
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredOrders.length === 0 ? (
        <div
          className={cn(
            'text-center py-16 rounded-3xl border border-dashed',
            isDark ? 'border-white/15 text-slate-300 bg-white/[0.02]' : 'border-slate-300 text-slate-700 bg-white/70'
          )}
        >
          <ShoppingBag size={48} className="mx-auto mb-4 opacity-40" />
          <p className="text-lg font-bold">No hay pedidos en esta vista</p>
          <p className={cn('text-sm mt-1', isDark ? 'text-slate-400' : 'text-slate-600')}>
            Usa los botones "+ Delivery", "+ Para Retirar" o "Pedido Rápido" para comenzar
          </p>
        </div>
      ) : organizeBySchedule && scheduleGroups ? (
        /* Organized by Delivery / Pickup Schedule View */
        <div className="space-y-8">
          {/* 1. Urgent / Overdue Deliveries & Pickups */}
          {scheduleGroups.urgentOrders.length > 0 && (
            <div className="space-y-3">
              <div
                className={cn(
                  'flex items-center justify-between px-4 py-3 rounded-2xl border',
                  isDark
                    ? 'bg-red-950/60 border-red-400/40 text-red-100'
                    : 'bg-red-100 border-red-300 text-red-950'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle size={20} className={cn(isDark ? 'text-red-400' : 'text-red-700')} aria-hidden="true" />
                  <div>
                    <h3 className="font-black text-sm uppercase tracking-wider">
                      Entregas Urgentes / En Hora Límite (≤ 15 min o atrasados)
                    </h3>
                    <p className="text-xs opacity-90">
                      Pedidos que deben salir a reparto o entregarse de inmediato
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-xl bg-red-600 text-white font-black text-xs">
                  {scheduleGroups.urgentOrders.length}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                <AnimatePresence mode="popLayout">
                  {scheduleGroups.urgentOrders.map(order => renderOrderCard(order))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* 2. Chronological Time Slots */}
          {scheduleGroups.sortedSlots.map(([slotLabel, slotOrders]) => (
            <div key={slotLabel} className="space-y-3">
              <div
                className={cn(
                  'flex items-center justify-between px-4 py-2.5 rounded-2xl border',
                  isDark
                    ? 'bg-[#0f1a36] border-brand-gold/40 text-white'
                    : 'bg-amber-100/90 border-amber-400 text-slate-950'
                )}
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-brand-gold text-brand-blue-dark font-black">
                    <CalendarClock size={16} />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-widest font-bold text-brand-gold block">
                      Bloque Horario de Entrega
                    </span>
                    <h3 className="font-black text-base leading-tight">{slotLabel} hrs</h3>
                  </div>
                </div>
                <span
                  className={cn(
                    'px-3 py-1 rounded-xl text-xs font-black border',
                    isDark ? 'bg-white/10 border-white/15 text-brand-gold' : 'bg-white border-amber-300 text-slate-900'
                  )}
                >
                  {slotOrders.length} {slotOrders.length === 1 ? 'pedido' : 'pedidos'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                <AnimatePresence mode="popLayout">
                  {slotOrders.map(order => renderOrderCard(order))}
                </AnimatePresence>
              </div>
            </div>
          ))}

          {/* 3. Unscheduled / Immediate Counter Orders */}
          {scheduleGroups.unscheduledOrders.length > 0 && (
            <div className="space-y-3">
              {(scheduleGroups.urgentOrders.length > 0 || scheduleGroups.sortedSlots.length > 0) && (
                <div
                  className={cn(
                    'flex items-center justify-between px-4 py-2.5 rounded-2xl border',
                    isDark ? 'bg-slate-800/90 border-white/15 text-slate-100' : 'bg-slate-200/80 border-slate-300 text-slate-900'
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Zap size={16} className="text-brand-gold" />
                    <h3 className="font-bold text-sm">
                      Inmediatos / Sin Horario Programado
                    </h3>
                  </div>
                  <span
                    className={cn(
                      'px-2.5 py-0.5 rounded-lg text-xs font-black border',
                      isDark ? 'bg-white/15 border-white/15 text-white' : 'bg-white border-slate-300 text-slate-900'
                    )}
                  >
                    {scheduleGroups.unscheduledOrders.length}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                <AnimatePresence mode="popLayout">
                  {scheduleGroups.unscheduledOrders.map(order => renderOrderCard(order))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* 4. Already Delivered (Pending Cashier Checkout) — separated from urgent/pending */}
          {scheduleGroups.deliveredOrders.length > 0 && (
            <div className="space-y-3">
              <div
                className={cn(
                  'flex items-center justify-between px-4 py-2.5 rounded-2xl border',
                  isDark
                    ? 'bg-emerald-950/50 border-emerald-500/35 text-emerald-100'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                )}
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-500" />
                  <h3 className="font-bold text-sm">
                    Entregados · Pendientes de Cobro en Caja
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-lg text-xs font-black bg-emerald-600 text-white tabular-nums">
                  {scheduleGroups.deliveredOrders.length}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                <AnimatePresence mode="popLayout">
                  {scheduleGroups.deliveredOrders.map(order => renderOrderCard(order))}
                </AnimatePresence>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Standard Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          <AnimatePresence mode="popLayout">
            {filteredOrders.map(order => renderOrderCard(order))}
          </AnimatePresence>
        </div>
      )}

      {/* Floating Action Buttons for Mobile/Tablet */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col gap-3">
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => openNewOrderModal('delivery')}
          className="w-12 h-12 rounded-2xl shadow-xl flex items-center justify-center border bg-sky-700 hover:bg-sky-600 text-white border-sky-500 cursor-pointer"
          title="Nuevo Delivery Programado"
        >
          <Truck size={20} />
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => openNewOrderModal('pickup')}
          className="w-12 h-12 rounded-2xl shadow-xl flex items-center justify-center border bg-purple-700 hover:bg-purple-600 text-white border-purple-500 cursor-pointer"
          title="Nuevo Pedido Para Retirar"
        >
          <Package size={20} />
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => onAddTakeaway(undefined, { serviceMode: 'counter' })}
          className="w-14 h-14 rounded-2xl bg-brand-gold text-brand-blue-dark shadow-2xl shadow-brand-gold/40 flex items-center justify-center border-2 border-brand-blue-dark/15 cursor-pointer"
          title="Pedido Rápido"
        >
          <Plus size={28} strokeWidth={3} />
        </motion.button>
      </div>

      {/* Modal: Nuevo Pedido Reservado / Delivery / Mostrador */}
      <AnimatePresence>
        {showNewOrderModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowNewOrderModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              className={cn(
                'relative w-full max-w-lg p-6 rounded-3xl shadow-2xl z-10 border max-h-[92vh] overflow-y-auto',
                isDark ? 'bg-[#0b132b] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
              )}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold font-display flex items-center gap-2">
                  <CalendarClock className="text-brand-gold" />
                  Nuevo Pedido en Mostrador
                </h3>
                <button
                  type="button"
                  onClick={() => setShowNewOrderModal(false)}
                  className={cn(
                    'p-2 rounded-full transition-colors cursor-pointer',
                    isDark ? 'hover:bg-white/15 text-slate-200' : 'hover:bg-slate-100 text-slate-700'
                  )}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSubmitNewOrder} className="space-y-4">
                {/* 1. Selector de Modalidad */}
                <div>
                  <label
                    className={cn(
                      'text-xs font-bold uppercase tracking-wider block mb-2',
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    )}
                  >
                    Modalidad del Pedido
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNewOrderMode('delivery');
                        if (!newOrderTime) setNewOrderTime(addMinutesToCurrentTime(45));
                      }}
                      className={cn(
                        'p-3 rounded-2xl border font-bold text-xs flex flex-col items-center gap-1.5 transition-all cursor-pointer',
                        newOrderMode === 'delivery'
                          ? 'bg-sky-700 text-white border-sky-500 shadow-lg shadow-sky-700/20'
                          : isDark
                            ? 'bg-slate-800 border-white/15 text-slate-100 hover:bg-slate-700'
                            : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                      )}
                    >
                      <Truck size={20} />
                      <span>Delivery</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNewOrderMode('pickup');
                        if (!newOrderTime) setNewOrderTime(addMinutesToCurrentTime(30));
                      }}
                      className={cn(
                        'p-3 rounded-2xl border font-bold text-xs flex flex-col items-center gap-1.5 transition-all cursor-pointer',
                        newOrderMode === 'pickup'
                          ? 'bg-purple-700 text-white border-purple-500 shadow-lg shadow-purple-700/20'
                          : isDark
                            ? 'bg-slate-800 border-white/15 text-slate-100 hover:bg-slate-700'
                            : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                      )}
                    >
                      <Package size={20} />
                      <span>Para Retirar</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNewOrderMode('counter');
                        setNewOrderTime('');
                      }}
                      className={cn(
                        'p-3 rounded-2xl border font-bold text-xs flex flex-col items-center gap-1.5 transition-all cursor-pointer',
                        newOrderMode === 'counter'
                          ? 'bg-brand-gold text-brand-blue-dark border-brand-gold shadow-lg shadow-brand-gold/20'
                          : isDark
                            ? 'bg-slate-800 border-white/15 text-slate-100 hover:bg-slate-700'
                            : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                      )}
                    >
                      <Zap size={20} />
                      <span>Mostrador</span>
                    </button>
                  </div>
                </div>

                {/* 2. Horario de Entrega / Retiro */}
                <div
                  className={cn(
                    'p-4 rounded-2xl border space-y-2.5',
                    isDark ? 'bg-slate-900/90 border-white/15' : 'bg-amber-50 border-amber-300'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-brand-gold">
                      <Clock size={14} />
                      {newOrderMode === 'delivery' ? 'Horario de Entrega' : 'Horario de Retiro / Entrega'}
                    </label>
                    {newOrderTime && (
                      <button
                        type="button"
                        onClick={() => setNewOrderTime('')}
                        className={cn(
                          'text-[11px] font-bold hover:underline cursor-pointer',
                          isDark ? 'text-red-300 hover:text-red-200' : 'text-red-700 hover:text-red-800'
                        )}
                      >
                        Quitar hora
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <input
                      type="time"
                      value={newOrderTime}
                      onChange={e => setNewOrderTime(e.target.value)}
                      className={cn(
                        'px-4 py-2.5 rounded-xl border font-black text-base outline-none focus:ring-2 focus:ring-brand-gold',
                        isDark ? 'bg-slate-950 border-white/20 text-white' : 'bg-white border-slate-300 text-slate-900'
                      )}
                    />
                    <div className="flex flex-wrap gap-1.5 flex-1">
                      {[
                        { label: '+20m', mins: 20 },
                        { label: '+30m', mins: 30 },
                        { label: '+45m', mins: 45 },
                        { label: '+1h', mins: 60 },
                      ].map(preset => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setNewOrderTime(addMinutesToCurrentTime(preset.mins))}
                          className={cn(
                            'px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer',
                            isDark
                              ? 'bg-slate-800 border-white/20 text-slate-100 hover:bg-brand-gold hover:text-brand-blue-dark'
                              : 'bg-white border-slate-300 text-slate-900 hover:bg-brand-gold hover:text-brand-blue-dark'
                          )}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 3. Nombre del Cliente / Identificador */}
                <div>
                  <label
                    className={cn(
                      'text-xs font-bold uppercase tracking-wider block mb-1.5',
                      isDark ? 'text-slate-300' : 'text-slate-700'
                    )}
                  >
                    Nombre del Cliente / Identificador
                  </label>
                  <input
                    autoFocus
                    type="text"
                    placeholder="Ej: Juan Pérez, Depto 402, Pedido Instagram..."
                    value={newOrderName}
                    onChange={e => setNewOrderName(e.target.value)}
                    className={cn(
                      'w-full px-4 py-3 rounded-xl border outline-none font-bold text-sm focus:ring-2 focus:ring-brand-gold',
                      isDark
                        ? 'bg-slate-900 border-white/20 text-white placeholder:text-slate-400'
                        : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
                    )}
                  />
                </div>

                {/* 4. Dirección de Entrega (cuando es Delivery) */}
                {newOrderMode === 'delivery' && (
                  <div>
                    <label
                      className={cn(
                        'text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 mb-1.5',
                        isDark ? 'text-slate-300' : 'text-slate-700'
                      )}
                    >
                      <MapPin size={13} className={isDark ? 'text-sky-400' : 'text-sky-700'} />
                      Dirección de Entrega
                    </label>
                    <input
                      type="text"
                      placeholder="Ej: Av. Providencia 1234, Depto 502..."
                      value={newOrderAddress}
                      onChange={e => setNewOrderAddress(e.target.value)}
                      className={cn(
                        'w-full px-4 py-3 rounded-xl border outline-none text-sm focus:ring-2 focus:ring-sky-500',
                        isDark
                          ? 'bg-slate-900 border-white/20 text-white placeholder:text-slate-400'
                          : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
                      )}
                    />
                  </div>
                )}

                {/* 5. Teléfono de Contacto */}
                {(newOrderMode === 'delivery' || newOrderMode === 'pickup') && (
                  <div>
                    <label
                      className={cn(
                        'text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 mb-1.5',
                        isDark ? 'text-slate-300' : 'text-slate-700'
                      )}
                    >
                      <Phone size={13} className="text-brand-gold" />
                      Teléfono / WhatsApp (Opcional)
                    </label>
                    <input
                      type="tel"
                      placeholder="Ej: +56 9 8765 4321"
                      value={newOrderPhone}
                      onChange={e => setNewOrderPhone(e.target.value)}
                      className={cn(
                        'w-full px-4 py-3 rounded-xl border outline-none text-sm focus:ring-2 focus:ring-brand-gold',
                        isDark
                          ? 'bg-slate-900 border-white/20 text-white placeholder:text-slate-400'
                          : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-500'
                      )}
                    />
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowNewOrderModal(false)}
                    className={cn(
                      'flex-1 py-3 rounded-xl font-bold text-sm cursor-pointer transition-colors',
                      isDark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-slate-200 text-slate-900 hover:bg-slate-300'
                    )}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-brand-gold text-brand-blue-dark rounded-xl font-bold text-sm shadow-lg shadow-brand-gold/20 hover:scale-[1.01] transition-transform cursor-pointer"
                  >
                    Tomar Productos →
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal: Marcar Pedido Entregado + Pre-seleccionar Método de Pago recibido */}
      <AnimatePresence>
        {orderToMarkDelivered && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOrderToMarkDelivered(null)}
              className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 16 }}
              className={cn(
                'relative w-full max-w-md p-6 rounded-3xl shadow-2xl z-10 border space-y-5',
                isDark ? 'bg-[#0b132b] border-white/15 text-white' : 'bg-white border-slate-200 text-slate-900'
              )}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-500">
                    <CheckCircle2 size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold font-display leading-tight">
                      Confirmar Entrega al Cliente
                    </h3>
                    <p className={cn('text-xs', isDark ? 'text-slate-300' : 'text-slate-600')}>
                      {orderToMarkDelivered.table.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setOrderToMarkDelivered(null)}
                  className={cn(
                    'p-2 rounded-full transition-colors cursor-pointer',
                    isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
                  )}
                >
                  <X size={18} />
                </button>
              </div>

              <div
                className={cn(
                  'p-4 rounded-2xl border flex items-center justify-between',
                  isDark ? 'bg-slate-900/90 border-white/10' : 'bg-slate-50 border-slate-200'
                )}
              >
                <span className="text-xs font-bold uppercase tracking-wider opacity-80">
                  Total a Recibir / Rendir
                </span>
                <span className="text-2xl font-black font-mono tabular-nums text-brand-gold">
                  $
                  {orderToMarkDelivered.order.items
                    .reduce((acc, item) => {
                      const mods = item.modifiers?.reduce((m, x) => m + x.priceModifier, 0) || 0;
                      return acc + (item.price + mods) * item.quantity;
                    }, 0)
                    .toLocaleString('es-CL')}
                </span>
              </div>

              <div>
                <label
                  className={cn(
                    'text-xs font-black uppercase tracking-wider block mb-2.5',
                    isDark ? 'text-slate-200' : 'text-slate-700'
                  )}
                >
                  ¿Con qué método pagó el cliente? (Para rendir en Caja)
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {deliveryPayOptions.map(method => {
                    const active = selectedDeliveryPayMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setSelectedDeliveryPayMethod(method)}
                        className={cn(
                          'min-h-[48px] px-3.5 py-2.5 rounded-2xl border font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer',
                          active
                            ? 'bg-brand-gold text-brand-blue-dark border-brand-gold shadow-lg shadow-brand-gold/20 font-black'
                            : isDark
                              ? 'bg-slate-800/90 border-white/15 text-slate-200 hover:bg-slate-700'
                              : 'bg-slate-100 border-slate-300 text-slate-800 hover:bg-slate-200'
                        )}
                      >
                        <CreditCard size={15} className="shrink-0" />
                        <span className="truncate">{method}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setOrderToMarkDelivered(null)}
                  className={cn(
                    'flex-1 min-h-[46px] py-3 rounded-xl font-bold text-sm cursor-pointer transition-colors',
                    isDark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-slate-200 text-slate-900 hover:bg-slate-300'
                  )}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeliveredWithPayment}
                  className="flex-[1.5] min-h-[46px] py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black text-sm shadow-lg shadow-emerald-600/25 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={18} />
                  <span>Confirmar Entregado</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
