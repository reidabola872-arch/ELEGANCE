import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  db,
  getOrderByCodeAndEmail,
  getOrdersByCustomerId,
  getPublicProductBySlug,
  initDatabase,
  listAllOrders,
  listAdminProducts,
  listCategories,
  listCustomersForAdmin,
  listPublicProducts,
  listSuppliers,
  mapOrdersWithItems,
} from './server/db.ts';
import {
  type AuthenticatedRequest,
  getAdminAuthStatus,
  hashPassword,
  optionalCustomerAuth,
  requireAdminAuth,
  requireCustomerAuth,
  signToken,
  verifyAdminPasscode,
  verifyPassword,
} from './server/auth.ts';
import type { OrderStatus, PaymentMethod } from './src/types/store.ts';

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function calculateShippingQuote(zip: string, subtotal: number): {
  region: string;
  standardCost: number;
  standardDays: string;
  expressCost: number;
  expressDays: string;
  freeShippingThreshold: number;
} {
  const digits = zip.replace(/\D/g, '');
  const firstDigit = digits.charAt(0) || '0';
  const freeShippingThreshold = 599;
  const isFreeStandard = subtotal >= freeShippingThreshold;

  let region = 'Sudeste';
  let baseStandard = 24.9;
  let baseExpress = 44.9;
  let standardDays = '3 a 5 dias úteis';
  let expressDays = '1 a 2 dias úteis';

  if (['0', '1', '2', '3'].includes(firstDigit)) {
    region = 'Sudeste';
    baseStandard = 22.9;
    baseExpress = 42.9;
    standardDays = '3 a 5 dias úteis';
    expressDays = '1 a 2 dias úteis';
  } else if (['8', '9'].includes(firstDigit)) {
    region = 'Sul';
    baseStandard = 27.9;
    baseExpress = 49.9;
    standardDays = '4 a 6 dias úteis';
    expressDays = '2 a 3 dias úteis';
  } else if (['7'].includes(firstDigit)) {
    region = 'Centro-Oeste';
    baseStandard = 32.9;
    baseExpress = 56.9;
    standardDays = '5 a 7 dias úteis';
    expressDays = '2 a 4 dias úteis';
  } else if (['4', '5'].includes(firstDigit)) {
    region = 'Nordeste';
    baseStandard = 38.9;
    baseExpress = 68.9;
    standardDays = '6 a 9 dias úteis';
    expressDays = '3 a 5 dias úteis';
  } else if (['6'].includes(firstDigit)) {
    region = 'Norte';
    baseStandard = 44.9;
    baseExpress = 79.9;
    standardDays = '7 a 12 dias úteis';
    expressDays = '4 a 6 dias úteis';
  }

  return {
    region,
    standardCost: isFreeStandard ? 0 : baseStandard,
    standardDays,
    expressCost: baseExpress,
    expressDays,
    freeShippingThreshold,
  };
}

function maskCpf(cpfRaw: string): string {
  const digits = cpfRaw.replace(/\D/g, '');
  if (digits.length !== 11) return '***.***.***-**';
  return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
}

function buildTestPixPayload(orderCode: string, total: number): string {
  const formattedTotal = total.toFixed(2);
  return `00020126580014BR.GOV.BCB.PIX0136ELEGANCE-SANDBOX-TESTE-NAO-PAGAR5204000053039865406${formattedTotal}5802BR5914ELEGANCE MODA6009SAO PAULO62160512${orderCode}6304TEST`;
}

// ---------- SEO ROBOTS & SITEMAP ----------
app.get('/robots.txt', (req, res) => {
  const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  const products = listPublicProducts();
  const staticRoutes = ['/', '/masculino', '/feminino', '/catalogo', '/rastrear', '/politicas'];
  const urls = [
    ...staticRoutes.map((route) => `<url><loc>${baseUrl}${route}</loc><changefreq>weekly</changefreq></url>`),
    ...products.map(
      (p) => `<url><loc>${baseUrl}/produto/${encodeURIComponent(p.slug)}</loc><changefreq>weekly</changefreq></url>`
    ),
  ];
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`
  );
});

// ---------- PUBLIC STOREFRONT API ----------
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, brand: 'ÉLÉGANCE', mode: 'sandbox' });
});

app.get('/api/catalog', (_req, res) => {
  const products = listPublicProducts();
  const categories = listCategories();
  res.json({ products, categories });
});

app.get('/api/products/:slug', (req, res) => {
  const product = getPublicProductBySlug(String(req.params.slug || ''));
  if (!product) {
    res.status(404).json({ error: 'Peça não encontrada no catálogo.' });
    return;
  }
  res.json({ product });
});

app.post('/api/shipping/quote', (req, res) => {
  const zip = String(req.body?.zip || '').trim();
  const subtotal = Number(req.body?.subtotal) || 0;
  const digits = zip.replace(/\D/g, '');
  if (digits.length !== 8) {
    res.status(400).json({ error: 'Informe um CEP válido com 8 dígitos.' });
    return;
  }
  res.json(calculateShippingQuote(digits, subtotal));
});

app.post('/api/newsletter', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Informe um e-mail válido.' });
    return;
  }
  try {
    db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run(email);
    res.status(201).json({ ok: true, message: 'Inscrição registrada na curadoria ÉLÉGANCE.' });
  } catch {
    res.status(500).json({ error: 'Não foi possível concluir sua inscrição.' });
  }
});

// ---------- ORDERS & TEST CHECKOUT ----------
app.post('/api/orders', optionalCustomerAuth, (req: AuthenticatedRequest, res: Response) => {
  const body = req.body ?? {};
  const customerName = String(body.customerName || '').trim();
  const customerEmail = String(body.customerEmail || '').trim().toLowerCase();
  const customerPhone = String(body.customerPhone || '').trim();
  const customerCpf = String(body.customerCpf || '').trim();
  const shippingZip = String(body.shippingZip || '').replace(/\D/g, '');
  const shippingAddress = String(body.shippingAddress || '').trim();
  const shippingCity = String(body.shippingCity || '').trim();
  const shippingState = String(body.shippingState || '').trim().toUpperCase().slice(0, 2);
  const shippingMethod = body.shippingMethod === 'express' ? 'express' : 'standard';
  const paymentMethod: PaymentMethod =
    body.paymentMethod === 'credit_card' || body.paymentMethod === 'debit_card'
      ? body.paymentMethod
      : 'pix';
  const installments =
    paymentMethod === 'credit_card'
      ? Math.min(6, Math.max(1, Math.trunc(Number(body.installments) || 1)))
      : 1;
  const rawItems = Array.isArray(body.items) ? body.items : [];

  if (customerName.length < 3) {
    res.status(400).json({ error: 'Informe seu nome completo.' });
    return;
  }
  if (!isValidEmail(customerEmail)) {
    res.status(400).json({ error: 'Informe um e-mail válido.' });
    return;
  }
  if (customerPhone.replace(/\D/g, '').length < 10) {
    res.status(400).json({ error: 'Informe um telefone/WhatsApp válido com DDD.' });
    return;
  }
  if (shippingZip.length !== 8 || shippingAddress.length < 5 || shippingCity.length < 2 || shippingState.length !== 2) {
    res.status(400).json({ error: 'Preencha o endereço completo de entrega com CEP válido.' });
    return;
  }
  if (rawItems.length === 0) {
    res.status(400).json({ error: 'Sua sacola está vazia.' });
    return;
  }

  try {
    db.exec('BEGIN IMMEDIATE');

    let subtotal = 0;
    const verifiedItems: Array<{
      productId: number;
      productName: string;
      sku: string;
      colorName: string;
      size: string;
      quantity: number;
      unitPrice: number;
      itemSubtotal: number;
      updatedStockJson: string;
    }> = [];

    const getProdStmt = db.prepare('SELECT id, name, sku, price, stock_by_size_json, active FROM products WHERE id = ?');

    for (const item of rawItems) {
      const productId = Number(item?.productId);
      const size = String(item?.size || '').trim();
      const colorName = String(item?.colorName || 'Padrão').trim().slice(0, 60);
      const quantity = Math.trunc(Number(item?.quantity) || 0);

      if (!Number.isInteger(productId) || productId <= 0 || quantity <= 0 || quantity > 20 || !size) {
        db.exec('ROLLBACK');
        res.status(400).json({ error: 'Item inválido na sacola.' });
        return;
      }

      const prod = getProdStmt.get(productId) as
        | { id: number; name: string; sku: string; price: number; stock_by_size_json: string; active: number }
        | undefined;

      if (!prod || prod.active !== 1) {
        db.exec('ROLLBACK');
        res.status(400).json({ error: 'Um dos produtos selecionados não está mais disponível.' });
        return;
      }

      const stockMap = JSON.parse(prod.stock_by_size_json) as Record<string, number>;
      const available = Number(stockMap[size] ?? 0);
      if (available < quantity) {
        db.exec('ROLLBACK');
        res.status(400).json({ error: `Estoque demonstrativo insuficiente para ${prod.name} (tamanho ${size}).` });
        return;
      }

      stockMap[size] = available - quantity;
      const unitPrice = Number(prod.price);
      const itemSubtotal = Math.round(unitPrice * quantity * 100) / 100;
      subtotal = Math.round((subtotal + itemSubtotal) * 100) / 100;

      verifiedItems.push({
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        colorName,
        size,
        quantity,
        unitPrice,
        itemSubtotal,
        updatedStockJson: JSON.stringify(stockMap),
      });
    }

    const quote = calculateShippingQuote(shippingZip, subtotal);
    const shippingCost = shippingMethod === 'express' ? quote.expressCost : quote.standardCost;
    const total = Math.round((subtotal + shippingCost) * 100) / 100;

    const orderCode = `ELG-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const pixCopyPaste = paymentMethod === 'pix' ? buildTestPixPayload(orderCode, total) : null;
    const shippingMethodLabel =
      shippingMethod === 'express'
        ? `Expresso Nacional (${quote.expressDays})`
        : `Padrão Nacional (${quote.standardDays})`;

    const insertOrder = db.prepare(`
      INSERT INTO orders (
        order_code, customer_id, customer_name, customer_email, customer_phone, customer_cpf_masked,
        shipping_zip, shipping_address, shipping_city, shipping_state, shipping_method, shipping_cost,
        subtotal, total, payment_method, installments, payment_environment, pix_copy_paste,
        status, tracking_code, is_test_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'sandbox', ?, 'Aguardando Pagamento (Teste)', '', 1)
    `);

    const orderResult = insertOrder.run(
      orderCode,
      req.auth?.customerId ?? null,
      customerName,
      customerEmail,
      customerPhone,
      maskCpf(customerCpf),
      shippingZip,
      shippingAddress,
      shippingCity,
      shippingState,
      shippingMethodLabel,
      shippingCost,
      subtotal,
      total,
      paymentMethod,
      installments,
      pixCopyPaste
    );

    const orderId = Number(orderResult.lastInsertRowid);
    const insertItemStmt = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, sku, color_name, size, quantity, unit_price, subtotal)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const updateStockStmt = db.prepare('UPDATE products SET stock_by_size_json = ? WHERE id = ?');

    for (const v of verifiedItems) {
      insertItemStmt.run(
        orderId,
        v.productId,
        v.productName,
        v.sku,
        v.colorName,
        v.size,
        v.quantity,
        v.unitPrice,
        v.itemSubtotal
      );
      updateStockStmt.run(v.updatedStockJson, v.productId);
    }

    db.exec('COMMIT');

    const createdRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as unknown as Parameters<
      typeof mapOrdersWithItems
    >[0][0];
    const order = mapOrdersWithItems([createdRow])[0];

    res.status(201).json({ order });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Não foi possível registrar o pedido de teste.' });
  }
});

app.post('/api/orders/track', (req, res) => {
  const orderCode = String(req.body?.orderCode || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!orderCode || !isValidEmail(email)) {
    res.status(400).json({ error: 'Informe o código do pedido e o e-mail utilizado na compra.' });
    return;
  }
  const order = getOrderByCodeAndEmail(orderCode, email);
  if (!order) {
    res.status(404).json({ error: 'Pedido não encontrado para este código e e-mail.' });
    return;
  }
  res.json({ order });
});

// ---------- CUSTOMER ACCOUNTS ----------
app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const phone = String(req.body?.phone || '').trim();
  const zip = String(req.body?.zip || '').replace(/\D/g, '');
  const address = String(req.body?.address || '').trim();
  const city = String(req.body?.city || '').trim();
  const state = String(req.body?.state || '').trim().toUpperCase().slice(0, 2);

  if (name.length < 3 || !isValidEmail(email) || password.length < 6) {
    res.status(400).json({ error: 'Informe nome completo, e-mail válido e senha com no mínimo 6 caracteres.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM customers WHERE email = ?').get(email) as { id: number } | undefined;
  if (existing) {
    res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail.' });
    return;
  }

  const passwordHash = hashPassword(password);
  const result = db
    .prepare(
      'INSERT INTO customers (name, email, password_hash, phone, zip, address, city, state) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
    .run(name, email, passwordHash, phone, zip, address, city, state);

  const customerId = Number(result.lastInsertRowid);
  const token = signToken({ sub: `customer:${customerId}`, role: 'customer', customerId, email });
  const customer = db
    .prepare('SELECT id, name, email, phone, zip, address, city, state, favorites_json, created_at AS createdAt FROM customers WHERE id = ?')
    .get(customerId) as {
    id: number;
    name: string;
    email: string;
    phone: string;
    zip: string;
    address: string;
    city: string;
    state: string;
    favorites_json: string;
    createdAt: string;
  };

  res.status(201).json({
    token,
    customer: {
      ...customer,
      favorites: JSON.parse(customer.favorites_json) as number[],
    },
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ error: 'Informe e-mail e senha.' });
    return;
  }

  const row = db
    .prepare('SELECT * FROM customers WHERE email = ?')
    .get(email) as
    | {
        id: number;
        name: string;
        email: string;
        password_hash: string;
        phone: string;
        zip: string;
        address: string;
        city: string;
        state: string;
        favorites_json: string;
        created_at: string;
      }
    | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    return;
  }

  const token = signToken({ sub: `customer:${row.id}`, role: 'customer', customerId: row.id, email: row.email });
  res.json({
    token,
    customer: {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      zip: row.zip,
      address: row.address,
      city: row.city,
      state: row.state,
      favorites: JSON.parse(row.favorites_json) as number[],
      createdAt: row.created_at,
    },
  });
});

app.get('/api/auth/me', requireCustomerAuth, (req: AuthenticatedRequest, res: Response) => {
  const row = db
    .prepare(
      'SELECT id, name, email, phone, zip, address, city, state, favorites_json, created_at AS createdAt FROM customers WHERE id = ?'
    )
    .get(req.auth!.customerId!) as
    | {
        id: number;
        name: string;
        email: string;
        phone: string;
        zip: string;
        address: string;
        city: string;
        state: string;
        favorites_json: string;
        createdAt: string;
      }
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'Conta não encontrada.' });
    return;
  }

  res.json({
    customer: {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      zip: row.zip,
      address: row.address,
      city: row.city,
      state: row.state,
      favorites: JSON.parse(row.favorites_json) as number[],
      createdAt: row.createdAt,
    },
  });
});

app.put('/api/auth/favorites', requireCustomerAuth, (req: AuthenticatedRequest, res: Response) => {
  const rawFavs = Array.isArray(req.body?.favorites) ? req.body.favorites : [];
  const sanitized = Array.from(
    new Set(rawFavs.map((v: unknown) => Number(v)).filter((n: number) => Number.isInteger(n) && n > 0))
  ).slice(0, 100);

  db.prepare('UPDATE customers SET favorites_json = ? WHERE id = ?').run(
    JSON.stringify(sanitized),
    req.auth!.customerId!
  );
  res.json({ favorites: sanitized });
});

app.get('/api/orders/my', requireCustomerAuth, (req: AuthenticatedRequest, res: Response) => {
  const orders = getOrdersByCustomerId(req.auth!.customerId!);
  res.json({ orders });
});

// ---------- ADMIN AUTH & MANAGEMENT ----------
app.get('/api/admin/status', (_req, res) => {
  res.json(getAdminAuthStatus());
});

app.post('/api/admin/bootstrap', (req, res) => {
  const status = getAdminAuthStatus();
  if (status.envManaged) {
    res.status(403).json({ error: 'A senha administrativa é gerenciada por variável de ambiente.' });
    return;
  }
  if (status.configured) {
    res.status(409).json({ error: 'O acesso do proprietário já foi configurado.' });
    return;
  }
  const password = String(req.body?.password || '');
  if (password.length < 8) {
    res.status(400).json({ error: 'Defina uma senha forte com pelo menos 8 caracteres.' });
    return;
  }
  const hashed = hashPassword(password);
  const insertResult = db
    .prepare('INSERT OR IGNORE INTO admin_settings (key, value) VALUES (?, ?)')
    .run('admin_password_hash', hashed);

  if (insertResult.changes === 0) {
    res.status(409).json({ error: 'O acesso do proprietário já foi configurado.' });
    return;
  }

  const token = signToken({ sub: 'admin:owner', role: 'admin' }, 12);
  res.status(201).json({ token });
});

app.post('/api/admin/login', (req, res) => {
  const status = getAdminAuthStatus();
  if (!status.configured) {
    res.status(400).json({ error: 'Configure a senha do proprietário primeiro.' });
    return;
  }
  const password = String(req.body?.password || '');
  if (!password || !verifyAdminPasscode(password)) {
    res.status(401).json({ error: 'Senha administrativa inválida.' });
    return;
  }
  const token = signToken({ sub: 'admin:owner', role: 'admin' }, 12);
  res.json({ token });
});

app.get('/api/admin/dashboard', requireAdminAuth, (_req, res) => {
  const products = listAdminProducts();
  const categories = listCategories();
  const suppliers = listSuppliers();
  const orders = listAllOrders();
  const customers = listCustomersForAdmin();
  const nlRow = db.prepare('SELECT COUNT(*) AS count FROM newsletter_subscribers').get() as { count: number };

  const activeProducts = products.length;
  const lowStockProducts = products.filter((p) => p.totalStock <= 5).length;
  const testRevenue = orders
    .filter((o) => o.status !== 'Cancelado')
    .reduce((sum, o) => sum + o.total, 0);
  const averageMarginPercent =
    products.length > 0
      ? Math.round((products.reduce((sum, p) => sum + p.marginPercent, 0) / products.length) * 10) / 10
      : 0;

  const providerName = (process.env.PAYMENT_GATEWAY_PROVIDER || '').trim();
  const providerKey = (process.env.PAYMENT_GATEWAY_SECRET_KEY || '').trim();

  res.json({
    metrics: {
      totalOrders: orders.length,
      testRevenue: Math.round(testRevenue * 100) / 100,
      activeProducts,
      lowStockProducts,
      averageMarginPercent,
      totalCustomers: customers.length,
      newsletterSubscribers: Number(nlRow.count) || 0,
      suppliersCount: suppliers.length,
    },
    products,
    categories,
    suppliers,
    orders,
    customers,
    paymentConfig: {
      environment: 'sandbox',
      providerConfigured: Boolean(providerName && providerKey),
      providerName: providerName || 'Não configurado (Modo Sandbox)',
    },
  });
});

app.post('/api/admin/products', requireAdminAuth, (req, res) => {
  const b = req.body ?? {};
  const name = String(b.name || '').trim();
  const subtitle = String(b.subtitle || '').trim();
  const description = String(b.description || '').trim();
  const fabricDetails = String(b.fabricDetails || '').trim();
  const gender = b.gender === 'Feminino' ? 'Feminino' : 'Masculino';
  const categoryId = Number(b.categoryId);
  const supplierId = b.supplierId ? Number(b.supplierId) : null;
  const supplierSku = String(b.supplierSku || '').trim();
  const costPrice = Math.max(0, Number(b.costPrice) || 0);
  const price = Number(b.price) || 0;
  const sku = String(b.sku || '').trim() || `ELG-${Date.now().toString().slice(-6)}`;

  const rawImages = Array.isArray(b.images) ? b.images.map(String).filter(isSafeImageUrl) : [];
  const images =
    rawImages.length > 0 ? rawImages : ['/src/assets/images/product_mens_linen_shirt_1796334257901.jpg'];
  const colors = Array.isArray(b.colors) && b.colors.length > 0 ? b.colors : [{ name: 'Preto', hex: '#141414' }];
  const sizes = Array.isArray(b.sizes) && b.sizes.length > 0 ? b.sizes.map(String) : ['P', 'M', 'G'];
  const stockBySize: Record<string, number> = {};
  for (const s of sizes) {
    stockBySize[s] = Math.max(0, Math.trunc(Number(b.stockBySize?.[s] ?? 5)));
  }

  if (name.length < 3 || description.length < 10 || price <= 0 || !Number.isInteger(categoryId)) {
    res.status(400).json({ error: 'Preencha nome, descrição, categoria e preço válido.' });
    return;
  }

  const baseSlug = slugify(name) || `peca-${Date.now()}`;
  const existingSlug = db.prepare('SELECT id FROM products WHERE slug = ?').get(baseSlug) as { id: number } | undefined;
  const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  try {
    const result = db
      .prepare(`
        INSERT INTO products (
          slug, sku, name, subtitle, description, fabric_details, gender, category_id,
          supplier_id, supplier_sku, cost_price, price, compare_at_price,
          images_json, colors_json, sizes_json, stock_by_size_json,
          is_featured, is_launch, is_seasonal, is_demo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        finalSlug,
        sku,
        name,
        subtitle,
        description,
        fabricDetails,
        gender,
        categoryId,
        supplierId,
        supplierSku,
        costPrice,
        price,
        JSON.stringify(images),
        JSON.stringify(colors),
        JSON.stringify(sizes),
        JSON.stringify(stockBySize),
        b.isFeatured ? 1 : 0,
        b.isLaunch ? 1 : 0,
        b.isSeasonal ? 1 : 0,
        b.isDemo === false ? 0 : 1
      );

    res.status(201).json({ id: Number(result.lastInsertRowid), slug: finalSlug });
  } catch (err) {
    console.error('Create product error:', err);
    res.status(400).json({ error: 'Não foi possível salvar o produto. Verifique se o SKU já existe.' });
  }
});

app.put('/api/admin/products/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body ?? {};
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID de produto inválido.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Produto não encontrado.' });
    return;
  }

  const name = b.name !== undefined ? String(b.name).trim() : String(existing.name);
  const subtitle = b.subtitle !== undefined ? String(b.subtitle).trim() : String(existing.subtitle);
  const description = b.description !== undefined ? String(b.description).trim() : String(existing.description);
  const fabricDetails = b.fabricDetails !== undefined ? String(b.fabricDetails).trim() : String(existing.fabric_details);
  const gender = b.gender === 'Feminino' || b.gender === 'Masculino' ? b.gender : String(existing.gender);
  const categoryId = b.categoryId !== undefined ? Number(b.categoryId) : Number(existing.category_id);
  const supplierId = b.supplierId !== undefined ? (b.supplierId ? Number(b.supplierId) : null) : existing.supplier_id;
  const supplierSku = b.supplierSku !== undefined ? String(b.supplierSku).trim() : String(existing.supplier_sku);
  const costPrice = b.costPrice !== undefined ? Math.max(0, Number(b.costPrice) || 0) : Number(existing.cost_price);
  const price = b.price !== undefined ? Math.max(1, Number(b.price) || 1) : Number(existing.price);

  const images =
    Array.isArray(b.images) && b.images.length > 0
      ? b.images.map(String).filter(isSafeImageUrl)
      : JSON.parse(String(existing.images_json));
  const colors = Array.isArray(b.colors) && b.colors.length > 0 ? b.colors : JSON.parse(String(existing.colors_json));
  const sizes = Array.isArray(b.sizes) && b.sizes.length > 0 ? b.sizes.map(String) : JSON.parse(String(existing.sizes_json));
  const stockBySize =
    b.stockBySize && typeof b.stockBySize === 'object'
      ? b.stockBySize
      : JSON.parse(String(existing.stock_by_size_json));

  const isFeatured = b.isFeatured !== undefined ? (b.isFeatured ? 1 : 0) : Number(existing.is_featured);
  const isLaunch = b.isLaunch !== undefined ? (b.isLaunch ? 1 : 0) : Number(existing.is_launch);
  const isSeasonal = b.isSeasonal !== undefined ? (b.isSeasonal ? 1 : 0) : Number(existing.is_seasonal);
  const isDemo = b.isDemo !== undefined ? (b.isDemo ? 1 : 0) : Number(existing.is_demo);

  db.prepare(`
    UPDATE products
    SET name = ?, subtitle = ?, description = ?, fabric_details = ?, gender = ?, category_id = ?,
        supplier_id = ?, supplier_sku = ?, cost_price = ?, price = ?,
        images_json = ?, colors_json = ?, sizes_json = ?, stock_by_size_json = ?,
        is_featured = ?, is_launch = ?, is_seasonal = ?, is_demo = ?
    WHERE id = ?
  `).run(
    name,
    subtitle,
    description,
    fabricDetails,
    gender,
    categoryId,
    supplierId as number | null,
    supplierSku,
    costPrice,
    price,
    JSON.stringify(images),
    JSON.stringify(colors),
    JSON.stringify(sizes),
    JSON.stringify(stockBySize),
    isFeatured,
    isLaunch,
    isSeasonal,
    isDemo,
    id
  );

  res.json({ ok: true });
});

app.delete('/api/admin/products/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'ID inválido.' });
    return;
  }
  db.prepare('UPDATE products SET active = 0 WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/categories', requireAdminAuth, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const gender = req.body?.gender === 'Feminino' ? 'Feminino' : 'Masculino';
  if (name.length < 2) {
    res.status(400).json({ error: 'Informe o nome da categoria.' });
    return;
  }
  const slug = `${gender.toLowerCase()}-${slugify(name)}`;
  try {
    const result = db
      .prepare('INSERT INTO categories (name, slug, gender, sort_order) VALUES (?, ?, ?, 99)')
      .run(name, slug, gender);
    res.status(201).json({ id: Number(result.lastInsertRowid), name, slug, gender });
  } catch {
    res.status(409).json({ error: 'Esta categoria já existe para esse segmento.' });
  }
});

app.delete('/api/admin/categories/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const countRow = db
    .prepare('SELECT COUNT(*) AS count FROM products WHERE category_id = ? AND active = 1')
    .get(id) as { count: number };
  if (countRow.count > 0) {
    res.status(400).json({ error: 'Remova ou mova os produtos ativos antes de excluir esta categoria.' });
    return;
  }
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/suppliers', requireAdminAuth, (req, res) => {
  const b = req.body ?? {};
  const name = String(b.name || '').trim();
  const document = String(b.document || '').trim();
  const contactName = String(b.contactName || '').trim();
  const email = String(b.email || '').trim();
  const phone = String(b.phone || '').trim();
  const state = String(b.state || 'SP').trim().toUpperCase().slice(0, 2);
  const leadTimeDays = Math.max(1, Math.trunc(Number(b.leadTimeDays) || 3));
  const integrationMode =
    b.integrationMode === 'csv' || b.integrationMode === 'api_pending' ? b.integrationMode : 'manual';
  const notes = String(b.notes || '').trim();

  if (name.length < 3) {
    res.status(400).json({ error: 'Informe o nome do fornecedor.' });
    return;
  }

  const result = db
    .prepare(`
      INSERT INTO suppliers (name, document, contact_name, email, phone, state, lead_time_days, integration_mode, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(name, document, contactName, email, phone, state, leadTimeDays, integrationMode, notes);

  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.delete('/api/admin/suppliers/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM suppliers WHERE id = ?').run(id);
  res.json({ ok: true });
});

const ALLOWED_ORDER_STATUSES: OrderStatus[] = [
  'Aguardando Pagamento (Teste)',
  'Em Separação no Fornecedor',
  'Enviado',
  'Entregue',
  'Cancelado',
];

app.put('/api/admin/orders/:id', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || '') as OrderStatus;
  const trackingCode = String(req.body?.trackingCode || '').trim().toUpperCase().slice(0, 40);

  if (!ALLOWED_ORDER_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Status de pedido inválido.' });
    return;
  }

  db.prepare('UPDATE orders SET status = ?, tracking_code = ? WHERE id = ?').run(status, trackingCode, id);
  res.json({ ok: true });
});

// ---------- VITE / STATIC SPA SERVING ----------
async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ÉLÉGANCE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
