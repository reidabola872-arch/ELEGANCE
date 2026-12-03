import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import type {
  AdminProduct,
  Category,
  CustomerProfile,
  GenderSegment,
  Order,
  OrderItemRecord,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductColor,
  Supplier,
} from '../src/types/store.ts';

const DB_PATH = path.resolve(process.cwd(), 'elegance.db');

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      gender TEXT NOT NULL CHECK (gender IN ('Masculino', 'Feminino')),
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      document TEXT NOT NULL DEFAULT '',
      contact_name TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT 'SP',
      lead_time_days INTEGER NOT NULL DEFAULT 3,
      integration_mode TEXT NOT NULL DEFAULT 'manual',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      fabric_details TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL CHECK (gender IN ('Masculino', 'Feminino')),
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
      supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL,
      supplier_sku TEXT NOT NULL DEFAULT '',
      cost_price REAL NOT NULL DEFAULT 0,
      price REAL NOT NULL,
      compare_at_price REAL,
      images_json TEXT NOT NULL,
      colors_json TEXT NOT NULL,
      sizes_json TEXT NOT NULL,
      stock_by_size_json TEXT NOT NULL,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_launch INTEGER NOT NULL DEFAULT 0,
      is_seasonal INTEGER NOT NULL DEFAULT 0,
      is_demo INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      zip TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      state TEXT NOT NULL DEFAULT '',
      favorites_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_cpf_masked TEXT NOT NULL DEFAULT '',
      shipping_zip TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      shipping_city TEXT NOT NULL,
      shipping_state TEXT NOT NULL,
      shipping_method TEXT NOT NULL,
      shipping_cost REAL NOT NULL DEFAULT 0,
      subtotal REAL NOT NULL,
      total REAL NOT NULL,
      payment_method TEXT NOT NULL,
      installments INTEGER NOT NULL DEFAULT 1,
      payment_environment TEXT NOT NULL DEFAULT 'sandbox',
      pix_copy_paste TEXT,
      status TEXT NOT NULL DEFAULT 'Aguardando Pagamento (Teste)',
      tracking_code TEXT NOT NULL DEFAULT '',
      is_test_order INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL,
      color_name TEXT NOT NULL,
      size TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      subtotal REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialData();
}

function seedInitialData(): void {
  const catCountRow = db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number };
  if (catCountRow.count === 0) {
    const categoriesSeed: Array<[string, string, GenderSegment, number]> = [
      // MASCULINO (7)
      ['Camisetas', 'masculino-camisetas', 'Masculino', 1],
      ['Camisas', 'masculino-camisas', 'Masculino', 2],
      ['Calças', 'masculino-calcas', 'Masculino', 3],
      ['Bermudas', 'masculino-bermudas', 'Masculino', 4],
      ['Jaquetas', 'masculino-jaquetas', 'Masculino', 5],
      ['Conjuntos', 'masculino-conjuntos', 'Masculino', 6],
      ['Acessórios', 'masculino-acessorios', 'Masculino', 7],
      // FEMININO (7)
      ['Vestidos', 'feminino-vestidos', 'Feminino', 8],
      ['Blusas', 'feminino-blusas', 'Feminino', 9],
      ['Calças', 'feminino-calcas', 'Feminino', 10],
      ['Conjuntos', 'feminino-conjuntos', 'Feminino', 11],
      ['Saias', 'feminino-saias', 'Feminino', 12],
      ['Jaquetas', 'feminino-jaquetas', 'Feminino', 13],
      ['Acessórios', 'feminino-acessorios', 'Feminino', 14],
    ];
    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, gender, sort_order) VALUES (?, ?, ?, ?)'
    );
    for (const [name, slug, gender, sortOrder] of categoriesSeed) {
      insertCat.run(name, slug, gender, sortOrder);
    }
  }

  const supCountRow = db.prepare('SELECT COUNT(*) as count FROM suppliers').get() as { count: number };
  if (supCountRow.count === 0) {
    const insertSup = db.prepare(`
      INSERT INTO suppliers (name, document, contact_name, email, phone, state, lead_time_days, integration_mode, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertSup.run(
      'Atelier Paulista Alfaiataria (Modelo)',
      '00.000.000/0001-01',
      'Comercial Atacado SP',
      'fornecedor-sp@exemplo.local',
      '(11) 90000-0001',
      'SP',
      2,
      'manual',
      'Fornecedor demonstrativo para peças de alfaiataria e camisas em linho/algodão nacional.'
    );
    insertSup.run(
      'Casa Sul Malharia & Tricot (Modelo)',
      '00.000.000/0001-02',
      'Atendimento Lojista SC',
      'fornecedor-sc@exemplo.local',
      '(47) 90000-0002',
      'SC',
      3,
      'csv',
      'Fornecedor demonstrativo para malharia premium, blusas e casacos estruturados.'
    );
    insertSup.run(
      'Vero Couro & Seda Brasil (Modelo)',
      '00.000.000/0001-03',
      'Parcerias B2B MG',
      'fornecedor-mg@exemplo.local',
      '(31) 90000-0003',
      'MG',
      2,
      'api_pending',
      'Fornecedor demonstrativo para bolsas em couro legítimo, cintos e lenços de seda.'
    );
  }

  const prodCountRow = db.prepare('SELECT COUNT(*) as count FROM products').get() as { count: number };
  if (prodCountRow.count === 0) {
    const getCatId = (slug: string): number => {
      const row = db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug) as { id: number } | undefined;
      return row?.id ?? 1;
    };
    const supRows = db.prepare('SELECT id FROM suppliers ORDER BY id ASC').all() as Array<{ id: number }>;
    const sup1 = supRows[0]?.id ?? null;
    const sup2 = supRows[1]?.id ?? null;
    const sup3 = supRows[2]?.id ?? null;

    const IMG_HERO = '/src/assets/images/hero_elegance_campaign_1796334257108.jpg';
    const IMG_MENS_TAILOR = '/src/assets/images/editorial_mens_tailoring_1796334257333.jpg';
    const IMG_WOMENS_SILK = '/src/assets/images/editorial_womens_silk_1796334257430.jpg';
    const IMG_MENS_SHIRT = '/src/assets/images/product_mens_linen_shirt_1796334257901.jpg';
    const IMG_WOMENS_BLAZER = '/src/assets/images/product_womens_blazer_set_1796334257806.jpg';
    const IMG_ACCESSORIES = '/src/assets/images/product_leather_accessories_1796334258925.jpg';

    const insertProd = db.prepare(`
      INSERT INTO products (
        slug, sku, name, subtitle, description, fabric_details, gender, category_id,
        supplier_id, supplier_sku, cost_price, price, compare_at_price,
        images_json, colors_json, sizes_json, stock_by_size_json,
        is_featured, is_launch, is_seasonal, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedProducts: Array<{
      slug: string;
      sku: string;
      name: string;
      subtitle: string;
      description: string;
      fabricDetails: string;
      gender: GenderSegment;
      catSlug: string;
      supplierId: number | null;
      supplierSku: string;
      costPrice: number;
      price: number;
      compareAtPrice: number | null;
      images: string[];
      colors: ProductColor[];
      sizes: string[];
      stock: Record<string, number>;
      featured: number;
      launch: number;
      seasonal: number;
    }> = [
      // MASCULINO
      {
        slug: 'camisa-linho-puro-marfim',
        sku: 'ELG-M-CAM-01',
        name: 'Camisa Linho Puro Atelier',
        subtitle: 'Peça demonstrativa em linho europeu com botões em madrepérola',
        description:
          'Corte de alfaiataria contemporânea com caimento leve, colarinho estruturado e acabamento interno francês. Ideal para transitar entre o escritório e ocasiões noturnas com frescor e presença.',
        fabricDetails: '100% Linho Europeu Pré-lavado · Botões de Madrepérola Natural',
        gender: 'Masculino',
        catSlug: 'masculino-camisas',
        supplierId: sup1,
        supplierSku: 'FORN-SP-101',
        costPrice: 165,
        price: 389.9,
        compareAtPrice: null,
        images: [IMG_MENS_SHIRT, IMG_MENS_TAILOR],
        colors: [
          { name: 'Marfim', hex: '#F5F0E6' },
          { name: 'Preto Ônix', hex: '#181818' },
          { name: 'Champagne', hex: '#DFCDBA' },
        ],
        sizes: ['P', 'M', 'G', 'GG'],
        stock: { P: 6, M: 10, G: 8, GG: 4 },
        featured: 1,
        launch: 1,
        seasonal: 0,
      },
      {
        slug: 'calca-alfaiataria-pregas-grafite',
        sku: 'ELG-M-CAL-02',
        name: 'Calça Alfaiataria Duas Pregas',
        subtitle: 'Peça demonstrativa com cintura média e corte reto alongado',
        description:
          'Desenvolvida em lã fria nacional de toque macio e alta respirabilidade. Possui cós estendido, bolso faca lateral e passantes reforçados para compor looks formais ou minimalistas.',
        fabricDetails: '70% Lã Fria · 28% Viscose · 2% Elastano',
        gender: 'Masculino',
        catSlug: 'masculino-calcas',
        supplierId: sup1,
        supplierSku: 'FORN-SP-108',
        costPrice: 190,
        price: 449.9,
        compareAtPrice: null,
        images: [IMG_MENS_TAILOR, IMG_MENS_SHIRT],
        colors: [
          { name: 'Preto Carvão', hex: '#1C1C1E' },
          { name: 'Areia Quente', hex: '#D6C7B2' },
        ],
        sizes: ['38', '40', '42', '44', '46'],
        stock: { '38': 4, '40': 8, '42': 9, '44': 6, '46': 3 },
        featured: 1,
        launch: 0,
        seasonal: 0,
      },
      {
        slug: 'jaqueta-la-estruturada-noir',
        sku: 'ELG-M-JAQ-03',
        name: 'Jaqueta Estruturada Noir',
        subtitle: 'Peça demonstrativa de inverno com ombreira discreta e forro acetinado',
        description:
          'Silhueta limpa inspirada na alfaiataria parisiense. O tecido encorpado mantém a estrutura impecável nos ombros enquanto o forro em cupro proporciona conforto térmico.',
        fabricDetails: '80% Lã Merino · 20% Poliamida · Forro 100% Viscose Acetinada',
        gender: 'Masculino',
        catSlug: 'masculino-jaquetas',
        supplierId: sup2,
        supplierSku: 'FORN-SC-204',
        costPrice: 340,
        price: 799.9,
        compareAtPrice: null,
        images: [IMG_MENS_TAILOR, IMG_HERO],
        colors: [
          { name: 'Preto Noir', hex: '#111111' },
          { name: 'Bege Camel', hex: '#B89B78' },
        ],
        sizes: ['P', 'M', 'G', 'GG'],
        stock: { P: 3, M: 7, G: 6, GG: 3 },
        featured: 1,
        launch: 1,
        seasonal: 1,
      },
      {
        slug: 'camiseta-pima-peruano-essencial',
        sku: 'ELG-M-CAMT-04',
        name: 'Camiseta Algodão Pima Essencial',
        subtitle: 'Peça demonstrativa em malha de fibra longa com gola canelada',
        description:
          'Básico elevado ao padrão de boutique. O algodão Pima oferece brilho natural discreto, resistência a pilling e caimento impecável sob blazers ou jaquetas.',
        fabricDetails: '100% Algodão Pima 180g/m²',
        gender: 'Masculino',
        catSlug: 'masculino-camisetas',
        supplierId: sup2,
        supplierSku: 'FORN-SC-211',
        costPrice: 68,
        price: 189.9,
        compareAtPrice: null,
        images: [IMG_MENS_SHIRT, IMG_MENS_TAILOR],
        colors: [
          { name: 'Branco Puro', hex: '#FAFAFA' },
          { name: 'Preto Sofisticado', hex: '#141414' },
          { name: 'Bege Pedra', hex: '#DDD3C5' },
        ],
        sizes: ['PP', 'P', 'M', 'G', 'GG'],
        stock: { PP: 5, P: 12, M: 15, G: 12, GG: 7 },
        featured: 0,
        launch: 1,
        seasonal: 0,
      },
      {
        slug: 'bermuda-alfaiataria-sarja-champagne',
        sku: 'ELG-M-BER-05',
        name: 'Bermuda Alfaiataria Sarja Leve',
        subtitle: 'Peça demonstrativa acima do joelho com fechamento oculto',
        description:
          'Desenvolvida para dias quentes sem abrir mão da sofisticação. Cós limpo com ajustadores laterais discretos e bolsos posteriores embutidos.',
        fabricDetails: '98% Algodão Egípcio · 2% Elastano',
        gender: 'Masculino',
        catSlug: 'masculino-bermudas',
        supplierId: sup1,
        supplierSku: 'FORN-SP-119',
        costPrice: 115,
        price: 279.9,
        compareAtPrice: null,
        images: [IMG_MENS_SHIRT, IMG_HERO],
        colors: [
          { name: 'Champagne', hex: '#E5D6C3' },
          { name: 'Preto Fosco', hex: '#1D1D1D' },
        ],
        sizes: ['38', '40', '42', '44'],
        stock: { '38': 5, '40': 9, '42': 8, '44': 4 },
        featured: 0,
        launch: 0,
        seasonal: 1,
      },
      {
        slug: 'conjunto-monocromatico-paris-masculino',
        sku: 'ELG-M-CONJ-06',
        name: 'Conjunto Alfaiataria Paris',
        subtitle: 'Peça demonstrativa completa: blazer e calça de corte italiano',
        description:
          'Conjunto coordenado pensado para eventos, viagens executivas e recepções. Estrutura leve sem perder a linha vertical elegante.',
        fabricDetails: 'Lã Super 110s Nacional · Forro Respirável',
        gender: 'Masculino',
        catSlug: 'masculino-conjuntos',
        supplierId: sup1,
        supplierSku: 'FORN-SP-140',
        costPrice: 480,
        price: 1149.9,
        compareAtPrice: null,
        images: [IMG_HERO, IMG_MENS_TAILOR],
        colors: [
          { name: 'Preto Clássico', hex: '#121212' },
          { name: 'Grafite', hex: '#37383B' },
        ],
        sizes: ['P', 'M', 'G', 'GG'],
        stock: { P: 3, M: 5, G: 5, GG: 2 },
        featured: 1,
        launch: 0,
        seasonal: 1,
      },
      {
        slug: 'cinto-couro-fivela-dourada-masculino',
        sku: 'ELG-M-ACE-07',
        name: 'Cinto Couro Legítimo Fivela Dourado Discreto',
        subtitle: 'Peça demonstrativa em couro bovino selecionado com metal escovado',
        description:
          'Largura clássica de 3cm para alfaiataria, acabamento em borda italiana pintada à mão e fivela minimalista em latão com banho dourado fosco.',
        fabricDetails: '100% Couro Bovino Legítimo · Ferragem em Latão Escovado',
        gender: 'Masculino',
        catSlug: 'masculino-acessorios',
        supplierId: sup3,
        supplierSku: 'FORN-MG-302',
        costPrice: 82,
        price: 219.9,
        compareAtPrice: null,
        images: [IMG_ACCESSORIES, IMG_MENS_SHIRT],
        colors: [
          { name: 'Preto / Dourado', hex: '#141414' },
          { name: 'Conhaque / Dourado', hex: '#7D5438' },
        ],
        sizes: ['P (85cm)', 'M (95cm)', 'G (105cm)'],
        stock: { 'P (85cm)': 6, 'M (95cm)': 10, 'G (105cm)': 6 },
        featured: 0,
        launch: 1,
        seasonal: 0,
      },

      // FEMININO
      {
        slug: 'vestido-midi-cetim-champagne',
        sku: 'ELG-F-VES-08',
        name: 'Vestido Midi Cetim Champagne',
        subtitle: 'Peça demonstrativa com corte enviesado e brilho acetinado suave',
        description:
          'Caimento fluido que acompanha os movimentos com naturalidade. Decote sutil, costura francesa invisível e acabamento impecável para eventos diurnos ou noturnos.',
        fabricDetails: '100% Seda Mista com Cetim de Viscose',
        gender: 'Feminino',
        catSlug: 'feminino-vestidos',
        supplierId: sup2,
        supplierSku: 'FORN-SC-501',
        costPrice: 245,
        price: 589.9,
        compareAtPrice: null,
        images: [IMG_WOMENS_SILK, IMG_HERO],
        colors: [
          { name: 'Champagne', hex: '#E6D6C1' },
          { name: 'Preto Seda', hex: '#151515' },
          { name: 'Marfim', hex: '#F6F1E7' },
        ],
        sizes: ['PP', 'P', 'M', 'G'],
        stock: { PP: 4, P: 8, M: 9, G: 5 },
        featured: 1,
        launch: 1,
        seasonal: 0,
      },
      {
        slug: 'conjunto-blazer-duplo-pantalona-bege',
        sku: 'ELG-F-CONJ-09',
        name: 'Conjunto Blazer Duplo & Pantalona',
        subtitle: 'Peça demonstrativa em alfaiataria estruturada com botões dourados',
        description:
          'Blazer trespassado de lapela clássica acompanhado de calça pantalona de cintura alta. Uma assinatura de poder e elegância atemporal.',
        fabricDetails: '65% Viscose · 32% Linho · 3% Elastano · Botões Dourado Fosco',
        gender: 'Feminino',
        catSlug: 'feminino-conjuntos',
        supplierId: sup1,
        supplierSku: 'FORN-SP-412',
        costPrice: 360,
        price: 899.9,
        compareAtPrice: null,
        images: [IMG_WOMENS_BLAZER, IMG_HERO],
        colors: [
          { name: 'Bege Champagne', hex: '#DECBB4' },
          { name: 'Branco Off-White', hex: '#F3EFEA' },
          { name: 'Preto Clássico', hex: '#171717' },
        ],
        sizes: ['PP', 'P', 'M', 'G', 'GG'],
        stock: { PP: 3, P: 7, M: 8, G: 6, GG: 3 },
        featured: 1,
        launch: 1,
        seasonal: 1,
      },
      {
        slug: 'blusa-seda-gola-drapeada-marfim',
        sku: 'ELG-F-BLU-10',
        name: 'Blusa Gola Drapeada Marfim',
        subtitle: 'Peça demonstrativa com toque de seda e punhos abotoados',
        description:
          'Desenhada para iluminar o rosto com drapeado suave na linha do colo. Combina perfeitamente com calças de cintura alta e saias lápis.',
        fabricDetails: '100% Crepe de Seda Lavada',
        gender: 'Feminino',
        catSlug: 'feminino-blusas',
        supplierId: sup2,
        supplierSku: 'FORN-SC-515',
        costPrice: 135,
        price: 329.9,
        compareAtPrice: null,
        images: [IMG_WOMENS_SILK, IMG_WOMENS_BLAZER],
        colors: [
          { name: 'Marfim', hex: '#F7F2E9' },
          { name: 'Champagne', hex: '#E3D3BF' },
        ],
        sizes: ['PP', 'P', 'M', 'G'],
        stock: { PP: 5, P: 10, M: 9, G: 5 },
        featured: 0,
        launch: 1,
        seasonal: 0,
      },
      {
        slug: 'calca-pantalona-cintura-alta-areia',
        sku: 'ELG-F-CAL-11',
        name: 'Calça Pantalona Cintura Alta',
        subtitle: 'Peça demonstrativa com vinco frontal permanente e caimento fluido',
        description:
          'Modelagem que valoriza a silhueta com cós limpo sem presilhas aparentes e zíper invisível lateral. Tecido encorpado que não marca.',
        fabricDetails: '94% Poliéster Nobre · 6% Elastano',
        gender: 'Feminino',
        catSlug: 'feminino-calcas',
        supplierId: sup1,
        supplierSku: 'FORN-SP-428',
        costPrice: 160,
        price: 399.9,
        compareAtPrice: null,
        images: [IMG_WOMENS_BLAZER, IMG_HERO],
        colors: [
          { name: 'Areia Champagne', hex: '#DFCFB9' },
          { name: 'Preto Ônix', hex: '#141414' },
        ],
        sizes: ['36', '38', '40', '42', '44'],
        stock: { '36': 4, '38': 8, '40': 10, '42': 6, '44': 4 },
        featured: 1,
        launch: 0,
        seasonal: 0,
      },
      {
        slug: 'saia-midi-evase-cetim-champagne',
        sku: 'ELG-F-SAI-12',
        name: 'Saia Midi Evasê Acetinada',
        subtitle: 'Peça demonstrativa de cintura alta com movimento leve',
        description:
          'Corte no viés que cria fluidez ao caminhar, com cós anatômico interno para ajuste seguro e confortável durante todo o dia.',
        fabricDetails: '100% Viscose Acetinada de Alta Densidade',
        gender: 'Feminino',
        catSlug: 'feminino-saias',
        supplierId: sup2,
        supplierSku: 'FORN-SC-522',
        costPrice: 128,
        price: 319.9,
        compareAtPrice: null,
        images: [IMG_WOMENS_SILK, IMG_WOMENS_BLAZER],
        colors: [
          { name: 'Champagne', hex: '#E8D8C3' },
          { name: 'Preto', hex: '#161616' },
        ],
        sizes: ['PP', 'P', 'M', 'G'],
        stock: { PP: 4, P: 8, M: 8, G: 4 },
        featured: 0,
        launch: 0,
        seasonal: 1,
      },
      {
        slug: 'casaco-la-batida-camel-feminino',
        sku: 'ELG-F-JAQ-13',
        name: 'Casaco Lã Batida Camel Atelier',
        subtitle: 'Peça demonstrativa alongada com bolsos embutidos e botões tartaruga',
        description:
          'Peça-chave para composições de outono e inverno. A modelagem alongada transita com elegância sobre vestidos fluidos ou conjuntos de alfaiataria.',
        fabricDetails: '75% Lã Natural · 25% Poliamida · Forro Completo',
        gender: 'Feminino',
        catSlug: 'feminino-jaquetas',
        supplierId: sup2,
        supplierSku: 'FORN-SC-539',
        costPrice: 390,
        price: 929.9,
        compareAtPrice: null,
        images: [IMG_WOMENS_SILK, IMG_HERO],
        colors: [
          { name: 'Camel Dourado', hex: '#C2A37D' },
          { name: 'Preto Clássico', hex: '#151515' },
        ],
        sizes: ['PP', 'P', 'M', 'G'],
        stock: { PP: 2, P: 5, M: 6, G: 4 },
        featured: 1,
        launch: 1,
        seasonal: 1,
      },
      {
        slug: 'bolsa-estruturada-couro-lenco-seda',
        sku: 'ELG-F-ACE-14',
        name: 'Bolsa Estruturada Couro & Lenço Seda',
        subtitle: 'Peça demonstrativa em couro granulado italiano com ferragens douradas',
        description:
          'Acompanha lenço em seda pura estampado em tom champagne e alça longa removível. Divisórias internas revestidas em camurça sintética.',
        fabricDetails: '100% Couro Bovino Granulado · Lenço 100% Seda',
        gender: 'Feminino',
        catSlug: 'feminino-acessorios',
        supplierId: sup3,
        supplierSku: 'FORN-MG-310',
        costPrice: 310,
        price: 749.9,
        compareAtPrice: null,
        images: [IMG_ACCESSORIES, IMG_WOMENS_BLAZER],
        colors: [
          { name: 'Preto / Lenço Champagne', hex: '#161616' },
          { name: 'Bege / Lenço Marfim', hex: '#DFD2C0' },
        ],
        sizes: ['Único'],
        stock: { Único: 9 },
        featured: 1,
        launch: 1,
        seasonal: 1,
      },
    ];

    for (const p of seedProducts) {
      insertProd.run(
        p.slug,
        p.sku,
        p.name,
        p.subtitle,
        p.description,
        p.fabricDetails,
        p.gender,
        getCatId(p.catSlug),
        p.supplierId,
        p.supplierSku,
        p.costPrice,
        p.price,
        p.compareAtPrice,
        JSON.stringify(p.images),
        JSON.stringify(p.colors),
        JSON.stringify(p.sizes),
        JSON.stringify(p.stock),
        p.featured,
        p.launch,
        p.seasonal,
        1
      );
    }
  }
}

interface RawProductRow {
  id: number;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  description: string;
  fabric_details: string;
  gender: GenderSegment;
  category_id: number;
  category_name: string;
  category_slug: string;
  supplier_id: number | null;
  supplier_name: string | null;
  supplier_lead_time_days: number | null;
  supplier_sku: string;
  cost_price: number;
  price: number;
  compare_at_price: number | null;
  images_json: string;
  colors_json: string;
  sizes_json: string;
  stock_by_size_json: string;
  is_featured: number;
  is_launch: number;
  is_seasonal: number;
  is_demo: number;
  created_at: string;
}

function mapPublicProduct(row: RawProductRow): Product {
  const stockBySize = safeJsonParse<Record<string, number>>(row.stock_by_size_json, {});
  const totalStock = Object.values(stockBySize).reduce((acc, qty) => acc + (Number(qty) || 0), 0);
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    subtitle: row.subtitle,
    description: row.description,
    fabricDetails: row.fabric_details,
    gender: row.gender,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categorySlug: row.category_slug,
    price: Number(row.price),
    compareAtPrice: row.compare_at_price !== null ? Number(row.compare_at_price) : null,
    images: safeJsonParse<string[]>(row.images_json, []),
    colors: safeJsonParse<ProductColor[]>(row.colors_json, []),
    sizes: safeJsonParse<string[]>(row.sizes_json, []),
    stockBySize,
    totalStock,
    isFeatured: row.is_featured === 1,
    isLaunch: row.is_launch === 1,
    isSeasonal: row.is_seasonal === 1,
    isDemo: row.is_demo === 1,
    supplierLeadTimeDays: row.supplier_lead_time_days ?? 3,
    createdAt: row.created_at,
  };
}

function mapAdminProduct(row: RawProductRow): AdminProduct {
  const base = mapPublicProduct(row);
  const costPrice = Number(row.cost_price) || 0;
  const marginAmount = Math.max(0, base.price - costPrice);
  const marginPercent = base.price > 0 ? Math.round((marginAmount / base.price) * 1000) / 10 : 0;
  return {
    ...base,
    supplierId: row.supplier_id,
    supplierName: row.supplier_name,
    supplierSku: row.supplier_sku,
    costPrice,
    marginAmount,
    marginPercent,
  };
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const PRODUCT_BASE_SELECT = `
  SELECT
    p.*,
    c.name AS category_name,
    c.slug AS category_slug,
    s.name AS supplier_name,
    s.lead_time_days AS supplier_lead_time_days
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN suppliers s ON s.id = p.supplier_id
`;

export function listPublicProducts(): Product[] {
  const rows = db
    .prepare(`${PRODUCT_BASE_SELECT} WHERE p.active = 1 ORDER BY p.is_featured DESC, p.id ASC`)
    .all() as unknown as RawProductRow[];
  return rows.map(mapPublicProduct);
}

export function getPublicProductBySlug(slug: string): Product | null {
  const row = db
    .prepare(`${PRODUCT_BASE_SELECT} WHERE p.slug = ? AND p.active = 1`)
    .get(slug) as unknown as RawProductRow | undefined;
  return row ? mapPublicProduct(row) : null;
}

export function listAdminProducts(): AdminProduct[] {
  const rows = db
    .prepare(`${PRODUCT_BASE_SELECT} WHERE p.active = 1 ORDER BY p.id DESC`)
    .all() as unknown as RawProductRow[];
  return rows.map(mapAdminProduct);
}

export function listCategories(): Category[] {
  const rows = db
    .prepare(`
      SELECT
        c.id,
        c.name,
        c.slug,
        c.gender,
        c.sort_order AS sortOrder,
        COUNT(CASE WHEN p.active = 1 THEN 1 END) AS productCount
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `)
    .all() as unknown as Category[];
  return rows;
}

export function listSuppliers(): Supplier[] {
  const rows = db
    .prepare(`
      SELECT
        s.id,
        s.name,
        s.document,
        s.contact_name AS contactName,
        s.email,
        s.phone,
        s.state,
        s.lead_time_days AS leadTimeDays,
        s.integration_mode AS integrationMode,
        s.notes,
        s.created_at AS createdAt,
        COUNT(CASE WHEN p.active = 1 THEN 1 END) AS productCount
      FROM suppliers s
      LEFT JOIN products p ON p.supplier_id = s.id
      GROUP BY s.id
      ORDER BY s.id ASC
    `)
    .all() as unknown as Supplier[];
  return rows;
}

interface RawOrderRow {
  id: number;
  order_code: string;
  customer_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_cpf_masked: string;
  shipping_zip: string;
  shipping_address: string;
  shipping_city: string;
  shipping_state: string;
  shipping_method: string;
  shipping_cost: number;
  subtotal: number;
  total: number;
  payment_method: PaymentMethod;
  installments: number;
  payment_environment: 'sandbox';
  pix_copy_paste: string | null;
  status: OrderStatus;
  tracking_code: string;
  is_test_order: number;
  created_at: string;
}

export function mapOrdersWithItems(rows: RawOrderRow[]): Order[] {
  if (rows.length === 0) return [];
  const getItemsStmt = db.prepare(`
    SELECT
      id,
      product_id AS productId,
      product_name AS productName,
      sku,
      color_name AS colorName,
      size,
      quantity,
      unit_price AS unitPrice,
      subtotal
    FROM order_items
    WHERE order_id = ?
    ORDER BY id ASC
  `);
  return rows.map((row) => ({
    id: row.id,
    orderCode: row.order_code,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    customerCpfMasked: row.customer_cpf_masked,
    shippingZip: row.shipping_zip,
    shippingAddress: row.shipping_address,
    shippingCity: row.shipping_city,
    shippingState: row.shipping_state,
    shippingMethod: row.shipping_method,
    shippingCost: Number(row.shipping_cost),
    subtotal: Number(row.subtotal),
    total: Number(row.total),
    paymentMethod: row.payment_method,
    installments: Number(row.installments),
    paymentEnvironment: row.payment_environment,
    pixCopyPaste: row.pix_copy_paste,
    status: row.status,
    trackingCode: row.tracking_code,
    isTestOrder: row.is_test_order === 1,
    createdAt: row.created_at,
    items: getItemsStmt.all(row.id) as unknown as OrderItemRecord[],
  }));
}

export function getOrderByCodeAndEmail(orderCode: string, email: string): Order | null {
  const row = db
    .prepare('SELECT * FROM orders WHERE UPPER(order_code) = UPPER(?) AND LOWER(customer_email) = LOWER(?)')
    .get(orderCode.trim(), email.trim()) as unknown as RawOrderRow | undefined;
  if (!row) return null;
  return mapOrdersWithItems([row])[0] ?? null;
}

export function getOrdersByCustomerId(customerId: number): Order[] {
  const rows = db
    .prepare('SELECT * FROM orders WHERE customer_id = ? ORDER BY id DESC')
    .all(customerId) as unknown as RawOrderRow[];
  return mapOrdersWithItems(rows);
}

export function listAllOrders(): Order[] {
  const rows = db.prepare('SELECT * FROM orders ORDER BY id DESC').all() as unknown as RawOrderRow[];
  return mapOrdersWithItems(rows);
}

export function listCustomersForAdmin(): CustomerProfile[] {
  const rows = db
    .prepare(`
      SELECT
        c.id,
        c.name,
        c.email,
        c.phone,
        c.zip,
        c.address,
        c.city,
        c.state,
        c.favorites_json,
        c.created_at AS createdAt,
        COUNT(o.id) AS orderCount
      FROM customers c
      LEFT JOIN orders o ON o.customer_id = c.id
      GROUP BY c.id
      ORDER BY c.id DESC
    `)
    .all() as unknown as Array<
    Omit<CustomerProfile, 'favorites'> & { favorites_json: string }
  >;

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    phone: r.phone,
    zip: r.zip,
    address: r.address,
    city: r.city,
    state: r.state,
    favorites: safeJsonParse<number[]>(r.favorites_json, []),
    orderCount: Number(r.orderCount) || 0,
    createdAt: r.createdAt,
  }));
}
