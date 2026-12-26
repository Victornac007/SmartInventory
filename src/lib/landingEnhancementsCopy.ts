import type { LandingLang } from './landingTranslations';

export interface LandingEnhancementsCopy {
  navComparison: string;
  openMenuAria: string;
  closeMenuAria: string;
  mobileStartCta: string;
  lightboxOpenAria: string;
  lightboxCloseAria: string;
  invoiceDemo: {
    exampleNote: string;
    sourceLabel: string;
    targetLabel: string;
    rows: Array<{ name: string; qty: string; cost: string }>;
  };
  receiptPreview: {
    heading: string;
    logoToggle: string;
    thanksLine: string;
    totalLabel: string;
    taxLabel: string;
    ticketPrefix: string;
    businessModes: Record<
      'restaurante' | 'minimarket' | 'farmacia',
      {
        label: string;
        storeName: string;
        logoInitials: string;
        items: Array<{ qty: string; name: string; price: string }>;
        net: string;
        tax: string;
        total: string;
      }
    >;
  };
  comparison: {
    kicker: string;
    title: string;
    subtitle: string;
    columns: {
      feature: string;
      restaurante: string;
      minimarket: string;
      farmacia: string;
    };
    rows: Array<{
      label: string;
      restaurante: boolean | string;
      minimarket: boolean | string;
      farmacia: boolean | string;
    }>;
  };
}

export const LANDING_ENHANCEMENTS_COPY: Record<LandingLang, LandingEnhancementsCopy> = {
  es: {
    navComparison: 'Comparativa',
    openMenuAria: 'Abrir menú de navegación',
    closeMenuAria: 'Cerrar menú de navegación',
    mobileStartCta: 'Comenzar gratis',
    lightboxOpenAria: 'Ampliar fotografía',
    lightboxCloseAria: 'Cerrar vista ampliada',
    invoiceDemo: {
      exampleNote: 'Ejemplo ilustrativo',
      sourceLabel: 'Factura proveedor',
      targetLabel: 'Stock listo para confirmar',
      rows: [
        { name: 'Aceite maravilla 1L', qty: '+12 u.', cost: '$1.890' },
        { name: 'Arroz grado 1 (1 kg)', qty: '+24 u.', cost: '$1.120' },
        { name: 'Café grano 500 g', qty: '+8 u.', cost: '$4.450' },
      ],
    },
    receiptPreview: {
      heading: 'Vista previa de boleta con tu marca',
      logoToggle: 'Mostrar logo',
      thanksLine: '¡Gracias por su compra!',
      totalLabel: 'TOTAL',
      taxLabel: 'IVA (19%)',
      ticketPrefix: 'Boleta #',
      businessModes: {
        restaurante: {
          label: 'Restaurante',
          storeName: 'Bistró Central',
          logoInitials: 'BC',
          items: [
            { qty: '2x', name: 'Hamburguesa Clásica', price: '$13.000' },
            { qty: '1x', name: 'Papas Artesanales', price: '$3.500' },
          ],
          net: '$13.866',
          tax: '$2.634',
          total: '$16.500',
        },
        minimarket: {
          label: 'Minimarket',
          storeName: 'Mercado Barrio',
          logoInitials: 'MB',
          items: [
            { qty: '0,85 kg', name: 'Pan Masa Madre', price: '$3.145' },
            { qty: '2x', name: 'Leche Entera 1L', price: '$2.380' },
          ],
          net: '$4.643',
          tax: '$882',
          total: '$5.525',
        },
        farmacia: {
          label: 'Farmacia',
          storeName: 'Farmacia Salud+',
          logoInitials: 'S+',
          items: [
            { qty: '1x', name: 'Paracetamol 500 mg', price: '$2.990' },
            { qty: '1x', name: 'Vitamina C Eferv.', price: '$4.500' },
          ],
          net: '$6.294',
          tax: '$1.196',
          total: '$7.490',
        },
      },
    },
    comparison: {
      kicker: 'Comparativa clara',
      title: 'Qué activa cada modo desde el primer minuto',
      subtitle:
        'Un mismo sistema que enciende las herramientas exactas según tu rubro, sin pantallas innecesarias.',
      columns: {
        feature: 'Capacidad',
        restaurante: 'Restaurante',
        minimarket: 'Minimarket',
        farmacia: 'Farmacia',
      },
      rows: [
        { label: 'Punto de venta e impresión de boleta con logo', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Escáner de código de barras con cámara del celular', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Importar facturas de proveedor (foto o PDF)', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Cajas, turnos, gastos y roles con auditoría', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Plano visual de mesas y monitor de cocina (KDS)', restaurante: true, minimarket: false, farmacia: false },
        { label: 'Recetas con descuento automático de insumos', restaurante: true, minimarket: false, farmacia: false },
        { label: 'Venta fraccionada por peso (kg / g)', restaurante: false, minimarket: true, farmacia: false },
        { label: 'Lotes, fecha de vencimiento y principio activo', restaurante: false, minimarket: 'Opcional', farmacia: true },
      ],
    },
  },
  pt: {
    navComparison: 'Comparativo',
    openMenuAria: 'Abrir menu de navegação',
    closeMenuAria: 'Fechar menu de navegação',
    mobileStartCta: 'Começar grátis',
    lightboxOpenAria: 'Ampliar fotografia',
    lightboxCloseAria: 'Fechar visualização ampliada',
    invoiceDemo: {
      exampleNote: 'Exemplo ilustrativo',
      sourceLabel: 'Nota do fornecedor',
      targetLabel: 'Estoque pronto para confirmar',
      rows: [
        { name: 'Azeite de oliva 1L', qty: '+12 un.', cost: 'R$ 29,90' },
        { name: 'Arroz tipo 1 (1 kg)', qty: '+24 un.', cost: 'R$ 6,40' },
        { name: 'Café em grão 500 g', qty: '+8 un.', cost: 'R$ 24,50' },
      ],
    },
    receiptPreview: {
      heading: 'Prévia do cupom com sua marca',
      logoToggle: 'Exibir logo',
      thanksLine: 'Obrigado pela preferência!',
      totalLabel: 'TOTAL',
      taxLabel: 'Impostos',
      ticketPrefix: 'Cupom #',
      businessModes: {
        restaurante: {
          label: 'Restaurante',
          storeName: 'Bistrô Central',
          logoInitials: 'BC',
          items: [
            { qty: '2x', name: 'Hambúrguer Clássico', price: 'R$ 58,00' },
            { qty: '1x', name: 'Batata Artesanal', price: 'R$ 22,00' },
          ],
          net: 'R$ 67,23',
          tax: 'R$ 12,77',
          total: 'R$ 80,00',
        },
        minimarket: {
          label: 'Minimercado',
          storeName: 'Mercado Bairro',
          logoInitials: 'MB',
          items: [
            { qty: '0,85 kg', name: 'Pão Artesanal', price: 'R$ 18,70' },
            { qty: '2x', name: 'Leite Integral 1L', price: 'R$ 11,80' },
          ],
          net: 'R$ 25,63',
          tax: 'R$ 4,87',
          total: 'R$ 30,50',
        },
        farmacia: {
          label: 'Farmácia',
          storeName: 'Farmácia Saúde+',
          logoInitials: 'S+',
          items: [
            { qty: '1x', name: 'Paracetamol 500 mg', price: 'R$ 14,90' },
            { qty: '1x', name: 'Vitamina C Eferv.', price: 'R$ 21,50' },
          ],
          net: 'R$ 30,59',
          tax: 'R$ 5,81',
          total: 'R$ 36,40',
        },
      },
    },
    comparison: {
      kicker: 'Comparativo direto',
      title: 'O que cada modo ativa desde o primeiro minuto',
      subtitle:
        'Um único sistema que habilita exatamente as ferramentas do seu segmento, sem telas desnecessárias.',
      columns: {
        feature: 'Recurso',
        restaurante: 'Restaurante',
        minimarket: 'Minimercado',
        farmacia: 'Farmácia',
      },
      rows: [
        { label: 'PDV e impressão de cupom com logo própria', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Leitor de código de barras pela câmera do celular', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Importar notas de fornecedor (foto ou PDF)', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Caixas, turnos, despesas e funções com auditoria', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Mapa visual de mesas e monitor de cozinha (KDS)', restaurante: true, minimarket: false, farmacia: false },
        { label: 'Receitas com baixa automática de insumos', restaurante: true, minimarket: false, farmacia: false },
        { label: 'Venda fracionada por peso (kg / g)', restaurante: false, minimarket: true, farmacia: false },
        { label: 'Lotes, data de validade e princípio ativo', restaurante: false, minimarket: 'Opcional', farmacia: true },
      ],
    },
  },
  en: {
    navComparison: 'Compare',
    openMenuAria: 'Open navigation menu',
    closeMenuAria: 'Close navigation menu',
    mobileStartCta: 'Start free',
    lightboxOpenAria: 'Expand photo',
    lightboxCloseAria: 'Close expanded view',
    invoiceDemo: {
      exampleNote: 'Illustrative example',
      sourceLabel: 'Supplier invoice',
      targetLabel: 'Stock ready to confirm',
      rows: [
        { name: 'Olive oil 1L', qty: '+12 u.', cost: '$6.40' },
        { name: 'Jasmine rice 1 kg', qty: '+24 u.', cost: '$2.85' },
        { name: 'Whole coffee beans 500 g', qty: '+8 u.', cost: '$9.50' },
      ],
    },
    receiptPreview: {
      heading: 'Live branded receipt preview',
      logoToggle: 'Show logo',
      thanksLine: 'Thank you for your visit!',
      totalLabel: 'TOTAL',
      taxLabel: 'Tax',
      ticketPrefix: 'Receipt #',
      businessModes: {
        restaurante: {
          label: 'Restaurant',
          storeName: 'Central Bistro',
          logoInitials: 'CB',
          items: [
            { qty: '2x', name: 'Classic Burger', price: '$24.00' },
            { qty: '1x', name: 'House Fries', price: '$6.50' },
          ],
          net: '$25.63',
          tax: '$4.87',
          total: '$30.50',
        },
        minimarket: {
          label: 'Minimarket',
          storeName: 'Corner Market',
          logoInitials: 'CM',
          items: [
            { qty: '0.85 kg', name: 'Sourdough Loaf', price: '$5.10' },
            { qty: '2x', name: 'Whole Milk 1L', price: '$4.40' },
          ],
          net: '$7.98',
          tax: '$1.52',
          total: '$9.50',
        },
        farmacia: {
          label: 'Pharmacy',
          storeName: 'Health+ Pharmacy',
          logoInitials: 'H+',
          items: [
            { qty: '1x', name: 'Acetaminophen 500 mg', price: '$5.90' },
            { qty: '1x', name: 'Vitamin C Tabs', price: '$8.60' },
          ],
          net: '$12.18',
          tax: '$2.32',
          total: '$14.50',
        },
      },
    },
    comparison: {
      kicker: 'Side-by-side comparison',
      title: 'What each mode enables from day one',
      subtitle:
        'One platform that turns on the exact tools your business needs—without cluttering screens you never use.',
      columns: {
        feature: 'Capability',
        restaurante: 'Restaurant',
        minimarket: 'Minimarket',
        farmacia: 'Pharmacy',
      },
      rows: [
        { label: 'POS & branded receipt printing with store logo', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Phone-camera barcode scanner', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Supplier invoice import (photo or PDF)', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Cash shifts, expenses & audited roles', restaurante: true, minimarket: true, farmacia: true },
        { label: 'Visual table floorplan & kitchen display (KDS)', restaurante: true, minimarket: false, farmacia: false },
        { label: 'Recipes with automatic ingredient deduction', restaurante: true, minimarket: false, farmacia: false },
        { label: 'Fractional sales by weight (kg / g)', restaurante: false, minimarket: true, farmacia: false },
        { label: 'Batch, expiry date & active ingredient', restaurante: false, minimarket: 'Optional', farmacia: true },
      ],
    },
  },
};
