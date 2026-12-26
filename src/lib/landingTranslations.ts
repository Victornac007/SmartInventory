export type LandingLang = 'es' | 'pt' | 'en';

export interface LanguageOption {
  id: LandingLang;
  shortLabel: string;
  label: string;
  nativeName: string;
}

export const LANDING_LANGUAGES: LanguageOption[] = [
  { id: 'es', shortLabel: 'ES', label: 'Castellano', nativeName: 'Castellano' },
  { id: 'pt', shortLabel: 'PT', label: 'Português', nativeName: 'Português' },
  { id: 'en', shortLabel: 'EN', label: 'English', nativeName: 'English' },
];

export interface LandingCopy {
  nav: {
    restaurant: string;
    minimarket: string;
    pharmacy: string;
    capabilities: string;
    startFree: string;
    connecting: string;
    themeSwitchToDark: string;
    themeSwitchToLight: string;
    languageAria: string;
    lightLabel: string;
    darkLabel: string;
  };
  hero: {
    eyebrow: [string, string, string];
    headline: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    imageAlt: string;
    imageFallback: string;
    jumps: Array<{ id: 'restaurante' | 'minimarket' | 'farmacia'; num: string; name: string; sub: string }>;
  };
  chapters: {
    includesLabel: string;
    carouselPrev: string;
    carouselNext: string;
    carouselGoTo: string;
    items: Array<{
      id: 'restaurante' | 'minimarket' | 'farmacia';
      chapterNumber: string;
      kicker: string;
      title: string;
      description: string;
      bgAlt: string;
      cardAlt: string;
      cardCaption: string;
      slides: Array<{ caption: string; alt: string }>;
      ctaLabel: string;
      features: Array<{ title: string; detail: string }>;
      modulesLine: string;
    }>;
  };
  capabilities: {
    kicker: string;
    title: string;
    invoice: {
      kicker: string;
      title: string;
      description: string;
      steps: Array<{ step: string; label: string; detail: string }>;
    };
    scanner: {
      kicker: string;
      title: string;
      description: string;
      points: [string, string, string];
    };
    roles: {
      kicker: string;
      title: string;
      description: string;
      points: [string, string];
    };
    finance: {
      kicker: string;
      title: string;
      tabs: Array<{
        id: 'cash' | 'agreements' | 'loyalty';
        label: string;
        title: string;
        description: string;
        points: [string, string, string];
      }>;
    };
    branding: {
      kicker: string;
      title: string;
      description: string;
      tags: [string, string, string];
      tryPalettes: string;
      paletteNames: Record<'gold' | 'terracotta' | 'emerald' | 'teal' | 'indigo', string>;
    };
  };
  onboarding: {
    kicker: string;
    title: string;
    steps: Array<{ number: string; title: string; desc: string }>;
  };
  faq: {
    title: string;
    items: Array<{ q: string; a: string }>;
  };
  finalCta: {
    title: string;
    subtitle: string;
    button: string;
  };
  footer: {
    summary: string;
    restaurant: string;
    minimarket: string;
    pharmacy: string;
    capabilities: string;
  };
}

export const LANDING_TRANSLATIONS: Record<LandingLang, LandingCopy> = {
  es: {
    nav: {
      restaurant: 'Restaurante',
      minimarket: 'Minimarket',
      pharmacy: 'Farmacia',
      capabilities: 'Capacidades',
      startFree: 'Comenzar gratis',
      connecting: 'Conectando...',
      themeSwitchToDark: 'Cambiar a modo oscuro',
      themeSwitchToLight: 'Cambiar a modo claro',
      languageAria: 'Seleccionar idioma',
      lightLabel: 'Claro',
      darkLabel: 'Oscuro',
    },
    hero: {
      eyebrow: ['Restaurante', 'Tienda de abarrotes (Minimarket)', 'Farmacia'],
      headline: 'Un solo sistema para operar tu negocio de principio a fin',
      subtitle:
        'Punto de venta, escáner con la cámara del celular, carga de facturas por foto o PDF, monitor de cocina, inventario y caja cuadrada en la nube.',
      primaryCta: 'Comenzar gratis con Google',
      secondaryCta: 'Explorar los 3 rubros',
      imageAlt: 'Mostrador moderno con terminal tablet de punto de venta, impresora térmica y lectura de código de barras con celular',
      imageFallback: 'SI360 para restaurantes, minimarkets y farmacias',
      jumps: [
        { id: 'restaurante', num: '01', name: 'Restaurante', sub: 'Mesas, KDS y recetas' },
        { id: 'minimarket', num: '02', name: 'Minimarket', sub: 'Cámara, facturas y peso' },
        { id: 'farmacia', num: '03', name: 'Farmacia', sub: 'Lotes, vencimientos y receta' },
      ],
    },
    chapters: {
      includesLabel: 'Incluye:',
      carouselPrev: 'Imagen anterior',
      carouselNext: 'Siguiente imagen',
      carouselGoTo: 'Ver imagen',
      items: [
        {
          id: 'restaurante',
          chapterNumber: '01',
          kicker: 'Restaurantes, cafeterías y dark kitchens',
          title: 'Salón, cocina y despacho sincronizados al segundo',
          description:
            'Cada comanda tomada en mesa, mostrador o delivery llega al instante a la estación correcta. Controla recetas, mermas, cuentas divididas y tiempos de entrega sin tickets perdidos.',
          bgAlt: 'Salón de restaurante contemporáneo con cocina abierta iluminada al atardecer',
          cardAlt: 'Chef emplatando junto a pantalla digital de cocina KDS y garzón con tablet',
          cardCaption: 'Monitor de cocina KDS · Enrutamiento por área',
          slides: [
            {
              caption: 'Monitor de cocina KDS · Enrutamiento por área',
              alt: 'Chef emplatando junto a pantalla digital de cocina KDS y garzón con tablet',
            },
            {
              caption: 'Salón y mesas · Toma de pedidos con tablet',
              alt: 'Garzona tomando pedido con tablet junto a mesa de restaurante',
            },
            {
              caption: 'Recetas e insumos · Descuento automático por plato',
              alt: 'Ingredientes frescos porcionados junto a balanza digital y tablet en cocina',
            },
          ],
          ctaLabel: 'Empezar con modo Restaurante',
          features: [
            {
              title: 'Plano visual de mesas y estados',
              detail: 'Identifica mesas libres, ocupadas o listas para cobrar desde tablet o computador.',
            },
            {
              title: 'Comandas digitales (KDS) por estación',
              detail: 'Separa cocina, barra y parrilla con alertas claras de demora en cada pedido.',
            },
            {
              title: 'Recetas que descuentan stock real',
              detail: 'Al vender un plato se rebajan automáticamente gramos, mililitros o unidades de insumos.',
            },
          ],
          modulesLine: 'Mesas · Monitor KDS · Recetas e insumos · Mostrador y delivery · Cartelería digital',
        },
        {
          id: 'minimarket',
          chapterNumber: '02',
          kicker: 'Tiendas de abarrotes y minimarkets',
          title: 'Vende rápido con la cámara del celular y repón desde tus facturas',
          description:
            'Diseñado para el ritmo real de una tienda de barrio o minimarket. Convierte cualquier teléfono en escáner continuo, vende a granel por peso y suma stock fotografiando la factura del proveedor.',
          bgAlt: 'Tienda de abarrotes y minimarket moderno con estanterías de madera y luz natural',
          cardAlt: 'Comerciante escaneando un código de barras con la cámara del teléfono en caja',
          cardCaption: 'Escáner de cámara continuo · Venta por peso',
          slides: [
            {
              caption: 'Escáner de cámara continuo · Cobro rápido en caja',
              alt: 'Comerciante escaneando un código de barras con la cámara del teléfono en caja',
            },
            {
              caption: 'Facturas por foto o PDF · Reposición automática',
              alt: 'Dueña de tienda fotografiando una factura de proveedor junto a cajas de mercadería',
            },
            {
              caption: 'Venta por peso (kg/g) · Impresión térmica de boletas',
              alt: 'Pesaje de pan y queso en balanza digital junto a impresora térmica y tablet POS',
            },
          ],
          ctaLabel: 'Empezar con modo Minimarket',
          features: [
            {
              title: 'Lectura de código de barras sin pistola extra',
              detail: 'Usa la cámara trasera del celular en modo continuo para cobrar o buscar productos, más soporte USB/Bluetooth.',
            },
            {
              title: 'Facturas de proveedor a inventario (foto o PDF)',
              detail: 'Extrae cantidades, códigos y costos unitarios, vincula productos existentes o crea nuevos antes de confirmar.',
            },
            {
              title: 'Cobro por unidad o fraccionado en kg/g',
              detail: 'Ideal para fiambres, panadería, frutas, verduras y productos a granel con cierre de caja exacto.',
            },
          ],
          modulesLine: 'Escáner cámara · Importar facturas · Venta por peso · Stock mínimo · Impresión térmica',
        },
        {
          id: 'farmacia',
          chapterNumber: '03',
          kicker: 'Farmacias y tiendas de salud',
          title: 'Trazabilidad por lote, vencimiento y principio activo',
          description:
            'Mantén cada estantería bajo control con fichas preparadas para salud, búsqueda instantánea por laboratorio o compuesto, alertas de stock crítico y permisos separados por rol.',
          bgAlt: 'Interior arquitectónico de farmacia moderna con estanterías minimalistas iluminadas',
          cardAlt: 'Farmacéutica revisando inventario en una tablet frente a estanterías ordenadas',
          cardCaption: 'Control por lote y vencimiento · Principio activo',
          slides: [
            {
              caption: 'Control por lote y vencimiento · Principio activo',
              alt: 'Farmacéutica revisando inventario en una tablet frente a estanterías ordenadas',
            },
            {
              caption: 'Escaneo de medicamentos · Alertas de stock crítico',
              alt: 'Farmacéutica escaneando el código de barras de un medicamento con la cámara del celular',
            },
            {
              caption: 'Atención en mesón · Roles, permisos y auditoría',
              alt: 'Farmacéutica atendiendo a una clienta en mesón moderno apoyada con tablet',
            },
          ],
          ctaLabel: 'Empezar con modo Farmacia',
          features: [
            {
              title: 'Fichas técnicas de salud',
              detail: 'Registra principio activo, laboratorio, presentación y si el producto requiere receta.',
            },
            {
              title: 'Lote y vencimiento en cada ingreso',
              detail: 'Asocia fecha de expiración y número de lote al actualizar stock manualmente o desde una factura.',
            },
            {
              title: 'Auditoría y accesos diferenciados',
              detail: 'Separa permisos entre administrador, bodega y caja con registro claro de movimientos.',
            },
          ],
          modulesLine: 'Lotes y vencimientos · Principio activo · Laboratorios · Alertas mínimas · Bitácora de auditoría',
        },
      ],
    },
    capabilities: {
      kicker: 'Herramientas transversales',
      title: 'El respaldo completo que comparten los tres rubros',
      invoice: {
        kicker: '01. Ingreso automático de mercadería',
        title: 'De la factura del proveedor al stock actualizado en segundos',
        description:
          'Toma una foto desde tu teléfono o sube el PDF del proveedor: SI360 extrae productos, cantidades, códigos, costos y vencimientos para que solo revises, vincules y actualices el inventario.',
        steps: [
          { step: 'Paso 1', label: 'Foto o PDF', detail: 'JPG, PNG, WEBP, HEIC o PDF hasta 10 MB' },
          { step: 'Paso 2', label: 'Revisa y vincula', detail: 'Empareja por código de barras o nombre' },
          { step: 'Paso 3', label: 'Actualiza stock', detail: 'Suma unidades y registra historial de costos' },
        ],
      },
      scanner: {
        kicker: '02. Lectura veloz',
        title: 'Escáner con la cámara del celular',
        description:
          'Modo continuo para vender sin pausas en caja, búsqueda rápida en inventario y compatibilidad con lectores USB/Bluetooth.',
        points: [
          'EAN-13, UPC, Code 128 y QR',
          'Venta fraccionada por kilo o gramos',
          'Sonido y respuesta inmediata al leer',
        ],
      },
      roles: {
        kicker: '03. Equipo y control',
        title: 'Roles, permisos y auditoría',
        description:
          'Invita a tu equipo por correo, asigna accesos por módulo y consulta quién realizó cada venta, ajuste o cierre de caja.',
        points: [
          'Admin, cajero, bodega, cocina, garzón y reparto',
          'Bitácora de acciones por usuario',
        ],
      },
      finance: {
        kicker: '04. Finanzas y clientes',
        title: 'Control completo del dinero que entra y sale',
        tabs: [
          {
            id: 'cash',
            label: 'Cajas y turnos',
            title: 'Aperturas, arqueos y cierres sin sorpresas',
            description:
              'Registra cada turno por caja y cajero, ingresos extraordinarios, retiros y gastos operativos, comparando el efectivo esperado contra el contado.',
            points: ['Sesiones por cajero y caja', 'Gastos operativos clasificados', 'Resumen fiscal exportable en CSV'],
          },
          {
            id: 'agreements',
            label: 'Convenios y créditos',
            title: 'Cuentas corrientes para clientes y empresas',
            description:
              'Administra créditos personales con límite configurable y convenios corporativos por vales o cuenta corriente con conciliación clara de cargos y abonos.',
            points: ['Límite de crédito por cliente', 'Control de vales empresariales', 'Historial transparente de saldos'],
          },
          {
            id: 'loyalty',
            label: 'Lealtad y analíticas',
            title: 'Premia la recompra y decide con datos reales',
            description:
              'Configura campañas de fidelización por compras acumuladas mientras analizas productos más vendidos, horas punta, márgenes e historial de costos.',
            points: ['Campañas de premios configurables', 'Historial automático de costos', 'Reportes por periodo y categoría'],
          },
        ],
      },
      branding: {
        kicker: '05. Identidad visual y continuidad operativa',
        title: 'Ajusta la paleta a la imagen de tu marca y sigue operando sin interrupciones',
        description:
          'Incluye modo claro y oscuro con transición circular fluida, 5 paletas profesionales, cartelería digital para pantallas de salón y caché local persistente sincronizada en la nube.',
        tags: ['Caché offline persistente', 'Cartelería digital', 'Reportes en tiempo real'],
        tryPalettes: 'Prueba las 5 paletas aquí',
        paletteNames: {
          gold: 'Oro Clásico',
          terracotta: 'Bistró',
          emerald: 'Market',
          teal: 'Farmacia',
          indigo: 'Índigo',
        },
      },
    },
    onboarding: {
      kicker: 'Puesta en marcha rápida',
      title: 'Tres pasos para empezar a operar hoy mismo',
      steps: [
        {
          number: '01',
          title: 'Crea tu cuenta y elige tu rubro',
          desc: 'Entra con Google en segundos y selecciona restaurante, minimarket o farmacia. El sistema activa los módulos exactos para tu operación.',
        },
        {
          number: '02',
          title: 'Carga tu catálogo sin digitar de más',
          desc: 'Escanea códigos de barras con la cámara del celular o importa fotos y PDFs de facturas de proveedores para poblar stock y costos.',
        },
        {
          number: '03',
          title: 'Abre caja y trabaja con tu equipo',
          desc: 'Invita a cajeros, garzones, bodega o cocina con permisos propios. Cada venta actualiza existencias y finanzas en tiempo real.',
        },
      ],
    },
    faq: {
      title: 'Preguntas frecuentes',
      items: [
        {
          q: '¿Necesito comprar lectores o equipos especiales para empezar?',
          a: 'No. SI360 corre en cualquier navegador moderno (computador, tablet o celular). Puedes escanear códigos de barras con la cámara del teléfono y, si ya usas lectores USB/Bluetooth o impresoras térmicas, también funcionan sin problema.',
        },
        {
          q: '¿Cómo funciona la importación de facturas por foto o PDF?',
          a: 'Tomas una foto o subes el archivo PDF de tu proveedor. El sistema extrae datos del proveedor, folio, fecha, productos, cantidades, costos y lotes/vencimientos si aparecen. Siempre revisas y vinculas cada línea antes de actualizar el inventario.',
        },
        {
          q: '¿Puedo cambiar el tipo de negocio o personalizar los colores?',
          a: 'Sí. El sistema cuenta con configuraciones dedicadas para restaurante, tienda/minimarket y farmacia, además de modo claro/oscuro y 5 paletas de color profesionales.',
        },
        {
          q: '¿Qué ocurre si se cae internet durante el turno?',
          a: 'SI360 mantiene caché local persistente en el dispositivo para conservar fluidez y se sincroniza automáticamente con la nube al recuperar la conexión.',
        },
        {
          q: '¿Puedo controlar qué acciones realiza cada persona de mi equipo?',
          a: 'Sí. Dispones de roles definidos (administrador, cajero, bodega, cocina, garzón y delivery), permisos ajustables por módulo y registro de auditoría.',
        },
      ],
    },
    finalCta: {
      title: 'Lleva tu restaurante, minimarket o farmacia en una sola pantalla',
      subtitle:
        'Ingresa con tu cuenta de Google, elige el formato de tu negocio y comienza a vender, escanear productos e importar facturas al instante.',
      button: 'Crear mi cuenta en SI360',
    },
    footer: {
      summary: 'Restaurante · Minimarket · Farmacia',
      restaurant: 'Restaurante',
      minimarket: 'Minimarket',
      pharmacy: 'Farmacia',
      capabilities: 'Capacidades',
    },
  },

  pt: {
    nav: {
      restaurant: 'Restaurante',
      minimarket: 'Minimercado',
      pharmacy: 'Farmácia',
      capabilities: 'Recursos',
      startFree: 'Começar grátis',
      connecting: 'Conectando...',
      themeSwitchToDark: 'Mudar para modo escuro',
      themeSwitchToLight: 'Mudar para modo claro',
      languageAria: 'Selecionar idioma',
      lightLabel: 'Claro',
      darkLabel: 'Escuro',
    },
    hero: {
      eyebrow: ['Restaurante', 'Mercearia (Minimercado)', 'Farmácia'],
      headline: 'Um só sistema para operar seu negócio de ponta a ponta',
      subtitle:
        'Ponto de venda, leitor pela câmera do celular, importação de notas fiscais por foto ou PDF, monitor de cozinha, estoque e caixa conferido na nuvem.',
      primaryCta: 'Começar grátis com Google',
      secondaryCta: 'Explorar os 3 segmentos',
      imageAlt: 'Balcão moderno com tablet de ponto de venda, impressora térmica e leitura de código de barras pelo celular',
      imageFallback: 'SI360 para restaurantes, minimercados e farmácias',
      jumps: [
        { id: 'restaurante', num: '01', name: 'Restaurante', sub: 'Mesas, KDS e receitas' },
        { id: 'minimarket', num: '02', name: 'Minimercado', sub: 'Câmera, notas e peso' },
        { id: 'farmacia', num: '03', name: 'Farmácia', sub: 'Lotes, validade e receita' },
      ],
    },
    chapters: {
      includesLabel: 'Inclui:',
      carouselPrev: 'Imagem anterior',
      carouselNext: 'Próxima imagem',
      carouselGoTo: 'Ver imagem',
      items: [
        {
          id: 'restaurante',
          chapterNumber: '01',
          kicker: 'Restaurantes, cafeterias e dark kitchens',
          title: 'Salão, cozinha e entrega sincronizados em tempo real',
          description:
            'Cada pedido feito na mesa, balcão ou delivery chega instantaneamente à estação certa. Controle receitas, perdas, contas divididas e tempos de preparo sem comandas perdidas.',
          bgAlt: 'Salão de restaurante contemporâneo com cozinha aberta iluminada ao entardecer',
          cardAlt: 'Chef finalizando prato ao lado de tela digital KDS e garçom com tablet',
          cardCaption: 'Monitor de cozinha KDS · Roteamento por setor',
          slides: [
            {
              caption: 'Monitor de cozinha KDS · Roteamento por setor',
              alt: 'Chef finalizando prato ao lado de tela digital KDS e garçom com tablet',
            },
            {
              caption: 'Salão e mesas · Pedidos rápidos no tablet',
              alt: 'Atendente anotando pedido no tablet junto à mesa de restaurante',
            },
            {
              caption: 'Receitas e insumos · Baixa automática por prato',
              alt: 'Ingredientes frescos porcionados ao lado de balança digital e tablet na cozinha',
            },
          ],
          ctaLabel: 'Começar no modo Restaurante',
          features: [
            {
              title: 'Mapa visual de mesas e status',
              detail: 'Identifique mesas livres, ocupadas ou prontas para fechamento no tablet ou computador.',
            },
            {
              title: 'Comandas digitais (KDS) por setor',
              detail: 'Separe cozinha, bar e grelha com alertas claros de tempo em cada pedido.',
            },
            {
              title: 'Receitas que baixam estoque real',
              detail: 'Ao vender um prato, gramas, mililitros ou unidades dos insumos são descontados automaticamente.',
            },
          ],
          modulesLine: 'Mesas · Monitor KDS · Receitas e insumos · Balcão e delivery · Painel digital',
        },
        {
          id: 'minimarket',
          chapterNumber: '02',
          kicker: 'Mercearias e minimercados',
          title: 'Venda rápido pela câmera do celular e reponha pelas notas',
          description:
            'Feito para o ritmo real de um minimercado ou mercearia. Transforme qualquer celular em leitor contínuo, venda a granel por peso e atualize o estoque fotografando a nota do fornecedor.',
          bgAlt: 'Mercearia e minimercado moderno com prateleiras de madeira e luz natural',
          cardAlt: 'Comerciante lendo código de barras com a câmera do celular no caixa',
          cardCaption: 'Leitor contínuo por câmera · Venda por peso',
          slides: [
            {
              caption: 'Leitor contínuo por câmera · Venda ágil no caixa',
              alt: 'Comerciante lendo código de barras com a câmera do celular no caixa',
            },
            {
              caption: 'Notas por foto ou PDF · Reposição automática',
              alt: 'Lojista fotografando nota de fornecedor ao lado de caixas de estoque',
            },
            {
              caption: 'Venda por peso (kg/g) · Impressão térmica de cupons',
              alt: 'Pesagem de pão e queijo em balança digital junto a impressora térmica e tablet',
            },
          ],
          ctaLabel: 'Começar no modo Minimercado',
          features: [
            {
              title: 'Leitura de código de barras sem equipamento extra',
              detail: 'Use a câmera traseira do celular em modo contínuo para vender ou consultar, além de suporte USB/Bluetooth.',
            },
            {
              title: 'Notas de fornecedor direto ao estoque (foto ou PDF)',
              detail: 'Extrai quantidades, códigos e custos unitários, vinculando produtos existentes ou criando novos antes de salvar.',
            },
            {
              title: 'Venda por unidade ou fracionada em kg/g',
              detail: 'Ideal para frios, padaria, hortifrúti e itens a granel com fechamento de caixa exato.',
            },
          ],
          modulesLine: 'Leitor câmera · Importar notas · Venda por peso · Estoque mínimo · Impressão térmica',
        },
        {
          id: 'farmacia',
          chapterNumber: '03',
          kicker: 'Farmácias e lojas de saúde',
          title: 'Rastreabilidade por lote, validade e princípio ativo',
          description:
            'Mantenha cada prateleira sob controle com fichas voltadas à saúde, busca rápida por laboratório ou composto, alertas de estoque crítico e permissões por função.',
          bgAlt: 'Interior arquitetônico de farmácia moderna com prateleiras iluminadas',
          cardAlt: 'Farmacêutica conferindo estoque no tablet diante de prateleiras organizadas',
          cardCaption: 'Controle por lote e validade · Princípio ativo',
          slides: [
            {
              caption: 'Controle por lote e validade · Princípio ativo',
              alt: 'Farmacêutica conferindo estoque no tablet diante de prateleiras organizadas',
            },
            {
              caption: 'Leitura de medicamentos · Alertas de estoque baixo',
              alt: 'Farmacêutica escaneando código de barras de medicamento com o celular',
            },
            {
              caption: 'Atendimento no balcão · Funções e auditoria',
              alt: 'Farmacêutica atendendo cliente no balcão com apoio de tablet',
            },
          ],
          ctaLabel: 'Começar no modo Farmácia',
          features: [
            {
              title: 'Fichas técnicas de saúde',
              detail: 'Cadastre princípio ativo, laboratório, apresentação e indicação de receita.',
            },
            {
              title: 'Lote e validade em cada entrada',
              detail: 'Associe validade e número de lote ao atualizar estoque manualmente ou por nota fiscal.',
            },
            {
              title: 'Auditoria e acessos separados',
              detail: 'Defina permissões entre administrador, estoque e caixa com histórico claro de movimentações.',
            },
          ],
          modulesLine: 'Lotes e validades · Princípio ativo · Laboratórios · Alertas mínimos · Log de auditoria',
        },
      ],
    },
    capabilities: {
      kicker: 'Ferramentas compartilhadas',
      title: 'A base completa que atende os três segmentos',
      invoice: {
        kicker: '01. Entrada automática de mercadorias',
        title: 'Da nota do fornecedor ao estoque atualizado em segundos',
        description:
          'Tire uma foto pelo celular ou envie o PDF do fornecedor: o SI360 extrai produtos, quantidades, códigos, custos e validades para você apenas revisar, vincular e confirmar.',
        steps: [
          { step: 'Passo 1', label: 'Foto ou PDF', detail: 'JPG, PNG, WEBP, HEIC ou PDF até 10 MB' },
          { step: 'Passo 2', label: 'Revise e vincule', detail: 'Associa por código de barras ou nome' },
          { step: 'Passo 3', label: 'Atualize o estoque', detail: 'Soma unidades e salva histórico de custos' },
        ],
      },
      scanner: {
        kicker: '02. Leitura ágil',
        title: 'Leitor pela câmera do celular',
        description:
          'Modo contínuo para vender sem pausas no caixa, busca rápida no estoque e compatibilidade com leitores USB/Bluetooth.',
        points: [
          'EAN-13, UPC, Code 128 e QR',
          'Venda fracionada por quilo ou gramas',
          'Som e confirmação instantânea na leitura',
        ],
      },
      roles: {
        kicker: '03. Equipe e controle',
        title: 'Funções, permissões e auditoria',
        description:
          'Convide sua equipe por e-mail, defina acessos por módulo e acompanhe quem fez cada venda, ajuste ou fechamento de caixa.',
        points: [
          'Admin, caixa, estoque, cozinha, garçom e entrega',
          'Registro de ações por usuário',
        ],
      },
      finance: {
        kicker: '04. Finanças e clientes',
        title: 'Controle total do dinheiro que entra e sai',
        tabs: [
          {
            id: 'cash',
            label: 'Caixa e turnos',
            title: 'Aberturas, conferências e fechamentos sem surpresas',
            description:
              'Registre cada turno por caixa e operador, entradas extras, sangrias e despesas operacionais, comparando o valor esperado ao contado.',
            points: ['Sessões por operador e caixa', 'Despesas operacionais classificadas', 'Resumo fiscal exportável em CSV'],
          },
          {
            id: 'agreements',
            label: 'Convênios e crédito',
            title: 'Contas correntes para clientes e empresas',
            description:
              'Gerencie crédito pessoal com limite ajustável e convênios corporativos por vale ou conta corrente com conciliação clara.',
            points: ['Limite de crédito por cliente', 'Controle de vales empresariais', 'Extrato transparente de saldos'],
          },
          {
            id: 'loyalty',
            label: 'Fidelidade e relatórios',
            title: 'Incentive a recompra e decida com dados reais',
            description:
              'Crie campanhas de fidelidade por compras acumuladas enquanto acompanha os itens mais vendidos, horários de pico, margens e custos.',
            points: ['Campanhas de prêmios configuráveis', 'Histórico automático de custos', 'Relatórios por período e categoria'],
          },
        ],
      },
      branding: {
        kicker: '05. Identidade visual e continuidade',
        title: 'Adapte as cores à sua marca e siga operando sem interrupções',
        description:
          'Inclui modo claro e escuro com transição circular fluida, 5 paletas profissionais, sinalização digital para telas e cache local persistente sincronizado na nuvem.',
        tags: ['Cache offline persistente', 'Sinalização digital', 'Relatórios em tempo real'],
        tryPalettes: 'Teste as 5 paletas aqui',
        paletteNames: {
          gold: 'Ouro Clássico',
          terracotta: 'Bistrô',
          emerald: 'Market',
          teal: 'Farmácia',
          indigo: 'Índigo',
        },
      },
    },
    onboarding: {
      kicker: 'Início rápido',
      title: 'Três passos para começar a operar hoje mesmo',
      steps: [
        {
          number: '01',
          title: 'Crie sua conta e escolha o ramo',
          desc: 'Entre com Google em segundos e selecione restaurante, minimercado ou farmácia. O sistema ativa os módulos ideais.',
        },
        {
          number: '02',
          title: 'Cadastre seu catálogo sem digitar tudo',
          desc: 'Leia códigos de barras pela câmera do celular ou importe fotos e PDFs de notas de fornecedores para preencher estoque e custos.',
        },
        {
          number: '03',
          title: 'Abra o caixa e trabalhe em equipe',
          desc: 'Convide caixas, garçons, estoque ou cozinha com permissões próprias. Cada venda atualiza estoque e finanças em tempo real.',
        },
      ],
    },
    faq: {
      title: 'Perguntas frequentes',
      items: [
        {
          q: 'Preciso comprar leitores ou equipamentos especiais para começar?',
          a: 'Não. O SI360 funciona em qualquer navegador moderno (computador, tablet ou celular). Você pode ler códigos de barras pela câmera e também usar leitores USB/Bluetooth ou impressoras térmicas que já possua.',
        },
        {
          q: 'Como funciona a importação de notas fiscais por foto ou PDF?',
          a: 'Você tira uma foto ou envia o PDF do fornecedor. O sistema extrai fornecedor, número, data, itens, quantidades, custos e lotes/validades quando presentes. Você revisa e vincula cada linha antes de atualizar o estoque.',
        },
        {
          q: 'Posso mudar o tipo de negócio ou personalizar as cores?',
          a: 'Sim. Há configurações dedicadas para restaurante, loja/minimercado e farmácia, além de modo claro/escuro e 5 paletas profissionais.',
        },
        {
          q: 'O que acontece se a internet cair durante o turno?',
          a: 'O SI360 mantém cache local persistente no dispositivo para manter a fluidez e sincroniza automaticamente com a nuvem assim que a conexão volta.',
        },
        {
          q: 'Consigo limitar o que cada pessoa da equipe pode fazer?',
          a: 'Sim. Existem funções prontas (administrador, caixa, estoque, cozinha, garçom e entregador), permissões por módulo e log de auditoria.',
        },
      ],
    },
    finalCta: {
      title: 'Gerencie seu restaurante, minimercado ou farmácia em uma só tela',
      subtitle:
        'Entre com sua conta Google, escolha o formato do seu negócio e comece a vender, ler códigos e importar notas agora mesmo.',
      button: 'Criar minha conta no SI360',
    },
    footer: {
      summary: 'Restaurante · Minimercado · Farmácia',
      restaurant: 'Restaurante',
      minimarket: 'Minimercado',
      pharmacy: 'Farmácia',
      capabilities: 'Recursos',
    },
  },

  en: {
    nav: {
      restaurant: 'Restaurant',
      minimarket: 'Minimarket',
      pharmacy: 'Pharmacy',
      capabilities: 'Capabilities',
      startFree: 'Start free',
      connecting: 'Connecting...',
      themeSwitchToDark: 'Switch to dark mode',
      themeSwitchToLight: 'Switch to light mode',
      languageAria: 'Select language',
      lightLabel: 'Light',
      darkLabel: 'Dark',
    },
    hero: {
      eyebrow: ['Restaurant', 'Grocery Store (Minimarket)', 'Pharmacy'],
      headline: 'One platform to run your business from counter to back office',
      subtitle:
        'Point of sale, phone-camera barcode scanning, supplier invoice photo/PDF import, kitchen display, inventory, and cash reconciliation in the cloud.',
      primaryCta: 'Start free with Google',
      secondaryCta: 'Explore all 3 industries',
      imageAlt: 'Modern counter with tablet POS terminal, thermal receipt printer, and phone barcode scanning',
      imageFallback: 'SI360 for restaurants, minimarkets, and pharmacies',
      jumps: [
        { id: 'restaurante', num: '01', name: 'Restaurant', sub: 'Tables, KDS & recipes' },
        { id: 'minimarket', num: '02', name: 'Minimarket', sub: 'Camera, invoices & weight' },
        { id: 'farmacia', num: '03', name: 'Pharmacy', sub: 'Batches, expiry & Rx' },
      ],
    },
    chapters: {
      includesLabel: 'Includes:',
      carouselPrev: 'Previous image',
      carouselNext: 'Next image',
      carouselGoTo: 'View image',
      items: [
        {
          id: 'restaurante',
          chapterNumber: '01',
          kicker: 'Restaurants, cafés & dark kitchens',
          title: 'Dining room, kitchen, and dispatch in sync to the second',
          description:
            'Every order from tables, counter, or delivery routes immediately to the right station. Track recipes, waste, split checks, and prep times without lost paper tickets.',
          bgAlt: 'Contemporary restaurant dining room overlooking an illuminated open kitchen pass at dusk',
          cardAlt: 'Chef plating beside a digital KDS monitor and server holding a tablet',
          cardCaption: 'Kitchen display (KDS) · Station routing',
          slides: [
            {
              caption: 'Kitchen display (KDS) · Station routing',
              alt: 'Chef plating beside a digital KDS monitor and server holding a tablet',
            },
            {
              caption: 'Tables & dining room · Tablet order taking',
              alt: 'Server taking a table order on a tablet inside a warm bistro',
            },
            {
              caption: 'Recipes & ingredients · Automatic stock deduction',
              alt: 'Fresh prepped ingredients beside a digital scale and tablet in kitchen',
            },
          ],
          ctaLabel: 'Start in Restaurant mode',
          features: [
            {
              title: 'Visual table floorplan & status',
              detail: 'Spot open, occupied, and ready-to-pay tables at a glance on tablet or desktop.',
            },
            {
              title: 'Digital kitchen tickets (KDS) by station',
              detail: 'Separate kitchen, bar, and grill queues with clear timing alerts on every order.',
            },
            {
              title: 'Recipes that deduct real ingredient stock',
              detail: 'Every dish sold automatically subtracts grams, milliliters, or units from inventory.',
            },
          ],
          modulesLine: 'Tables · Kitchen KDS · Recipes & ingredients · Counter & delivery · Digital signage',
        },
        {
          id: 'minimarket',
          chapterNumber: '02',
          kicker: 'Grocery stores & minimarkets',
          title: 'Scan faster with your phone camera and restock from invoices',
          description:
            'Built for the everyday pace of a neighborhood store or minimarket. Turn any smartphone into a continuous barcode scanner, sell by weight, and update stock from supplier invoice photos or PDFs.',
          bgAlt: 'Modern neighborhood grocery store and minimarket with wooden shelving and daylight',
          cardAlt: 'Store owner scanning a product barcode with a smartphone camera at checkout',
          cardCaption: 'Continuous camera scanner · Weight-based sales',
          slides: [
            {
              caption: 'Continuous camera scanner · Fast checkout',
              alt: 'Store owner scanning a product barcode with a smartphone camera at checkout',
            },
            {
              caption: 'Invoice photo or PDF · Automatic restocking',
              alt: 'Shopkeeper photographing a supplier invoice next to grocery restock boxes',
            },
            {
              caption: 'Weight-based sales (kg/g) · Thermal receipt printing',
              alt: 'Bread and cheese weighed on a digital scale beside thermal printer and POS tablet',
            },
          ],
          ctaLabel: 'Start in Minimarket mode',
          features: [
            {
              title: 'Barcode scanning with no extra hardware',
              detail: 'Use your phone rear camera continuously at checkout or inventory, plus USB/Bluetooth reader support.',
            },
            {
              title: 'Supplier invoices to inventory (photo or PDF)',
              detail: 'Extracts quantities, codes, and unit costs, matching existing items or creating new ones before saving.',
            },
            {
              title: 'Unit or fractional weight checkout (kg/g)',
              detail: 'Ideal for deli, bakery, produce, and bulk items with accurate cash drawer closes.',
            },
          ],
          modulesLine: 'Camera scanner · Invoice import · Sell by weight · Low-stock alerts · Thermal printing',
        },
        {
          id: 'farmacia',
          chapterNumber: '03',
          kicker: 'Pharmacies & health stores',
          title: 'Traceability by batch, expiration date, and active ingredient',
          description:
            'Keep every shelf accountable with healthcare-ready product records, instant search by lab or compound, low-stock alerts, and role-separated permissions.',
          bgAlt: 'Architectural modern pharmacy interior with illuminated minimalist shelving',
          cardAlt: 'Pharmacist reviewing stock on a tablet in front of organized pharmacy shelves',
          cardCaption: 'Batch & expiry tracking · Active ingredient',
          slides: [
            {
              caption: 'Batch & expiry tracking · Active ingredient',
              alt: 'Pharmacist reviewing stock on a tablet in front of organized pharmacy shelves',
            },
            {
              caption: 'Barcode medication lookup · Low-stock alerts',
              alt: 'Pharmacist scanning a medicine box barcode with a smartphone camera',
            },
            {
              caption: 'Counter service · Roles, permissions & audit',
              alt: 'Pharmacist assisting a customer at a bright counter using a tablet',
            },
          ],
          ctaLabel: 'Start in Pharmacy mode',
          features: [
            {
              title: 'Health-ready product profiles',
              detail: 'Record active ingredient, laboratory, presentation, and prescription requirements.',
            },
            {
              title: 'Batch & expiry on every restock',
              detail: 'Attach expiration dates and batch numbers when updating inventory manually or via invoice.',
            },
            {
              title: 'Role separation & audit trail',
              detail: 'Split permissions across admin, warehouse, and register staff with full activity history.',
            },
          ],
          modulesLine: 'Batches & expiry · Active ingredient · Laboratories · Minimum alerts · Audit log',
        },
      ],
    },
    capabilities: {
      kicker: 'Shared platform tools',
      title: 'The complete operational backbone shared by all three businesses',
      invoice: {
        kicker: '01. Automated stock intake',
        title: 'From supplier invoice to updated inventory in seconds',
        description:
          'Snap a photo on your phone or upload a supplier PDF: SI360 extracts items, quantities, codes, unit costs, and expiry dates so you simply review, match, and confirm.',
        steps: [
          { step: 'Step 1', label: 'Photo or PDF', detail: 'JPG, PNG, WEBP, HEIC or PDF up to 10 MB' },
          { step: 'Step 2', label: 'Review & match', detail: 'Matches existing items by barcode or name' },
          { step: 'Step 3', label: 'Update stock', detail: 'Adds quantities and logs cost history' },
        ],
      },
      scanner: {
        kicker: '02. Fast capture',
        title: 'Phone-camera barcode scanner',
        description:
          'Continuous checkout mode with zero pauses, instant inventory lookup, and full USB/Bluetooth scanner compatibility.',
        points: [
          'EAN-13, UPC, Code 128 & QR',
          'Fractional sales by kg or grams',
          'Instant audio & visual confirmation',
        ],
      },
      roles: {
        kicker: '03. Team & security',
        title: 'Roles, permissions & audit log',
        description:
          'Invite staff by email, configure module-level access, and see exactly who made each sale, stock edit, or cash close.',
        points: [
          'Admin, cashier, warehouse, kitchen, waiter & delivery',
          'Per-user activity audit trail',
        ],
      },
      finance: {
        kicker: '04. Finance & customers',
        title: 'Full visibility over money in and money out',
        tabs: [
          {
            id: 'cash',
            label: 'Cash & shifts',
            title: 'Clean openings, counts, and shift closes',
            description:
              'Track every shift by register and cashier, extra inflows, drops, and operating expenses—comparing expected vs. counted cash.',
            points: ['Sessions per cashier & register', 'Categorized operating expenses', 'CSV tax summary export'],
          },
          {
            id: 'agreements',
            label: 'Accounts & credit',
            title: 'Current accounts for customers and companies',
            description:
              'Manage personal credit limits and corporate voucher or current-account agreements with clear charge and payment reconciliation.',
            points: ['Per-customer credit limits', 'Corporate voucher tracking', 'Transparent balance history'],
          },
          {
            id: 'loyalty',
            label: 'Loyalty & analytics',
            title: 'Reward repeat buyers and decide with real data',
            description:
              'Launch customizable loyalty campaigns while monitoring top-selling items, peak hours, margins, and cost history.',
            points: ['Configurable reward campaigns', 'Automatic cost history', 'Reports by period & category'],
          },
        ],
      },
      branding: {
        kicker: '05. Brand identity & continuity',
        title: 'Match your brand palette and keep operating without interruption',
        description:
          'Includes light and dark mode with a smooth circular transition, 5 professional color palettes, digital signage for displays, and persistent offline cache synced to the cloud.',
        tags: ['Persistent offline cache', 'Digital signage', 'Real-time reports'],
        tryPalettes: 'Try the 5 palettes here',
        paletteNames: {
          gold: 'Classic Gold',
          terracotta: 'Bistro',
          emerald: 'Market',
          teal: 'Pharmacy',
          indigo: 'Indigo',
        },
      },
    },
    onboarding: {
      kicker: 'Fast setup',
      title: 'Three steps to start running today',
      steps: [
        {
          number: '01',
          title: 'Create your account & pick your format',
          desc: 'Sign in with Google in seconds and choose restaurant, minimarket, or pharmacy. The exact modules activate automatically.',
        },
        {
          number: '02',
          title: 'Load your catalog without endless typing',
          desc: 'Scan barcodes with your phone camera or import supplier invoice photos and PDFs to fill stock and costs.',
        },
        {
          number: '03',
          title: 'Open your register with your team',
          desc: 'Invite cashiers, servers, warehouse, or kitchen staff with tailored access. Every sale updates stock and finances live.',
        },
      ],
    },
    faq: {
      title: 'Frequently asked questions',
      items: [
        {
          q: 'Do I need to buy special scanners or hardware to get started?',
          a: 'No. SI360 runs in any modern browser on desktop, tablet, or phone. Scan barcodes directly with your phone camera, or plug in existing USB/Bluetooth readers and thermal printers.',
        },
        {
          q: 'How does supplier invoice photo/PDF import work?',
          a: 'Snap a photo or upload the supplier PDF. The app extracts supplier details, invoice number, date, products, quantities, costs, and batch/expiry data when present. You always review and match each line before updating stock.',
        },
        {
          q: 'Can I switch business formats or customize colors?',
          a: 'Yes. Dedicated configurations exist for restaurant, grocery/minimarket, and pharmacy, alongside light/dark modes and 5 professional color palettes.',
        },
        {
          q: 'What happens if the internet drops during a shift?',
          a: 'SI360 keeps a persistent local cache on the device so you can stay productive and syncs back to the cloud automatically once online.',
        },
        {
          q: 'Can I restrict what each team member can access?',
          a: 'Yes. Assign built-in roles (admin, cashier, warehouse, kitchen, waiter, delivery), fine-tune module permissions, and review the audit trail.',
        },
      ],
    },
    finalCta: {
      title: 'Run your restaurant, minimarket, or pharmacy from one screen',
      subtitle:
        'Sign in with Google, choose your business format, and start selling, scanning products, and importing invoices right away.',
      button: 'Create my SI360 account',
    },
    footer: {
      summary: 'Restaurant · Minimarket · Pharmacy',
      restaurant: 'Restaurant',
      minimarket: 'Minimarket',
      pharmacy: 'Pharmacy',
      capabilities: 'Capabilities',
    },
  },
};
