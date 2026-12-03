import { SubscriptionPlan } from '../types';

export const defaultPlans: SubscriptionPlan[] = [
  {
    id: 'starter',
    name: 'Plan Emprendedor (Básico)',
    description: 'Punto de Venta simple para locales que recién inician o negocios familiares de atención directa.',
    price: 19990,
    maxUsers: 1,
    maxProducts: 150,
    hasTablesMode: false,
    hasKDS: false,
    hasInventoryControl: false,
    hasCashControl: false,
    hasOpexAndCashflow: false,
    hasProAnalytics: false,
    hasElectronicBilling: false,
    targetAudience: 'Food trucks, botillerías pequeñas, almacenes familiares, tiendas de barrio o kioscos de atención única.',
    possibilities: [
      'Punto de Venta (POS) rápido y ágil',
      'Control de caja diario básico',
      'Reporte simple de ventas del día',
      'Catálogo de hasta 150 productos',
      'Acceso para 1 usuario administrador'
    ],
    limitations: [
      'Sin plano de mesas ni comandas interactivas',
      'Sin pantalla digital de cocina (KDS)',
      'Sin recetas o control de existencias de insumos',
      'Sin acceso a múltiples cajeros en turnos paralelos'
    ]
  },
  {
    id: 'pro',
    name: 'Plan Negocio Pro',
    description: 'La gestión total y automatizada para restaurantes, cafés y comercios establecidos.',
    price: 39990,
    maxUsers: 5,
    maxProducts: 1000,
    hasTablesMode: true,
    hasKDS: true,
    hasInventoryControl: true,
    hasCashControl: true,
    hasOpexAndCashflow: true,
    hasProAnalytics: false,
    hasElectronicBilling: false,
    isPopular: true,
    targetAudience: 'Cafeterías, pastelerías, heladerías, restaurantes tradicionales con garzones y tiendas físicas en crecimiento.',
    possibilities: [
      'Plano de Mesas y gestión de comandas en vivo',
      'Pantalla digital de cocina (KDS) para pedidos en tiempo real',
      'Control de inventario de insumos (Recetas integradas)',
      'Control de turnos de cajeros y arqueos de caja rigurosos',
      'Control de gastos operacionales (OPEX) y flujo neto',
      'Acceso para hasta 5 colaboradores independientes',
      'Catálogo para hasta 1.000 productos y variables de menú'
    ],
    limitations: [
      'Sin analíticas corporativas ni estimación predictiva de IVA',
      'Sin boletería y facturación electrónica nativa ilimitada del SII'
    ]
  },
  {
    id: 'premium',
    name: 'Plan Empresa Premium',
    description: 'Control corporativo absoluto, análisis gerencial cruzado, informes fiscales y facturación para empresas de alto rendimiento.',
    price: 69990,
    maxUsers: 999999, // unlimited
    maxProducts: 999999, // unlimited
    hasTablesMode: true,
    hasKDS: true,
    hasInventoryControl: true,
    hasCashControl: true,
    hasOpexAndCashflow: true,
    hasProAnalytics: true,
    hasElectronicBilling: true,
    targetAudience: 'Cadenas de restaurantes, cafeterías con múltiples cajas de cobro, distribuidoras y comercios medianos con alta facturación diaria.',
    possibilities: [
      'Consola de Analítica Avanzada "Pro" (pronósticos y rendimiento cruzado)',
      'Módulo de Facturación Electrónica ilimitada integrado con el SII',
      'Soporte prioritario e implementación guiada por especialistas',
      'Usuarios del sistema ilimitados y personalizables con roles',
      'Acceso inmediato a todas las funciones y actualizaciones futuras',
      'Catálogo y almacén ilimitados sin restricciones de volumen'
    ],
    limitations: [
      'Ninguna limitación técnica. El control absoluto para su negocio.'
    ]
  }
];
