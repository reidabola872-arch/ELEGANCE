import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Building2,
  Edit3,
  FolderTree,
  Lock,
  LogOut,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type {
  AdminDashboardData,
  AdminProduct,
  GenderSegment,
  OrderStatus,
} from '../types/store';
import { formatBRL, GENERATED_STUDIO_IMAGES } from '../lib/format';

interface AdminViewProps {
  onCatalogChanged: () => void;
}

type AdminTab = 'overview' | 'products' | 'suppliers' | 'orders' | 'categories' | 'guides';

const ORDER_STATUSES: OrderStatus[] = [
  'Aguardando Pagamento (Teste)',
  'Em Separação no Fornecedor',
  'Enviado',
  'Entregue',
  'Cancelado',
];

export function AdminView({ onCatalogChanged }: AdminViewProps) {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<{ configured: boolean; envManaged: boolean } | null>(
    null
  );
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [feedback, setFeedback] = useState('');

  // Product Form State
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [pName, setPName] = useState('');
  const [pSubtitle, setPSubtitle] = useState('');
  const [pDescription, setPDescription] = useState('');
  const [pFabric, setPFabric] = useState('');
  const [pGender, setPGender] = useState<GenderSegment>('Feminino');
  const [pCategoryId, setPCategoryId] = useState<number>(0);
  const [pSupplierId, setPSupplierId] = useState<string>('');
  const [pSupplierSku, setPSupplierSku] = useState('');
  const [pSku, setPSku] = useState('');
  const [pCostPrice, setPCostPrice] = useState('150');
  const [pPrice, setPPrice] = useState('399.90');
  const [pImageUrl, setPImageUrl] = useState(GENERATED_STUDIO_IMAGES[4].url);
  const [pSizesText, setPSizesText] = useState('P, M, G, GG');
  const [pStockDefault, setPStockDefault] = useState('8');
  const [pIsFeatured, setPIsFeatured] = useState(true);
  const [pIsLaunch, setPIsLaunch] = useState(true);
  const [pIsSeasonal, setPIsSeasonal] = useState(false);
  const [pIsDemo, setPIsDemo] = useState(false);

  // Supplier Form State
  const [sName, setSName] = useState('');
  const [sDoc, setSDoc] = useState('');
  const [sContact, setSContact] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sState, setSState] = useState('SP');
  const [sLeadDays, setSLeadDays] = useState('3');
  const [sMode, setSMode] = useState<'manual' | 'csv' | 'api_pending'>('manual');
  const [sNotes, setSNotes] = useState('');

  // Category Form State
  const [cName, setCName] = useState('');
  const [cGender, setCGender] = useState<GenderSegment>('Feminino');

  // Order edits map
  const [orderEdits, setOrderEdits] = useState<
    Record<number, { status: OrderStatus; trackingCode: string }>
  >({});

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((data) => setAuthStatus(data))
      .catch(() => setAuthStatus({ configured: false, envManaged: false }));
  }, []);

  const fetchDashboard = useCallback(
    async (token: string) => {
      setLoadingDashboard(true);
      try {
        const res = await fetch('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401 || res.status === 403) {
          setAdminToken(null);
          return;
        }
        const data = (await res.json()) as AdminDashboardData;
        setDashboard(data);
        const edits: Record<number, { status: OrderStatus; trackingCode: string }> = {};
        data.orders.forEach((o) => {
          edits[o.id] = { status: o.status, trackingCode: o.trackingCode || '' };
        });
        setOrderEdits(edits);
      } catch {
        setFeedback('Erro ao carregar dados administrativos.');
      } finally {
        setLoadingDashboard(false);
      }
    },
    []
  );

  useEffect(() => {
    if (adminToken) {
      fetchDashboard(adminToken);
    }
  }, [adminToken, fetchDashboard]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('As senhas não coincidem.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Erro ao configurar acesso.');
        return;
      }
      setAuthStatus({ configured: true, envManaged: false });
      setAdminToken(data.token);
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch {
      setAuthError('Falha de comunicação.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Senha inválida.');
        return;
      }
      setAdminToken(data.token);
      setPasswordInput('');
    } catch {
      setAuthError('Falha de comunicação.');
    } finally {
      setAuthLoading(false);
    }
  };

  const openNewProductForm = () => {
    setEditingProduct(null);
    setPName('');
    setPSubtitle('');
    setPDescription('');
    setPFabric('');
    setPGender('Feminino');
    const firstCat = dashboard?.categories.find((c) => c.gender === 'Feminino') ?? dashboard?.categories[0];
    setPCategoryId(firstCat?.id ?? 1);
    setPSupplierId(dashboard?.suppliers[0]?.id ? String(dashboard.suppliers[0].id) : '');
    setPSupplierSku('');
    setPSku(`ELG-${Date.now().toString().slice(-5)}`);
    setPCostPrice('160');
    setPPrice('429.90');
    setPImageUrl(GENERATED_STUDIO_IMAGES[4].url);
    setPSizesText('PP, P, M, G');
    setPStockDefault('8');
    setPIsFeatured(true);
    setPIsLaunch(true);
    setPIsSeasonal(false);
    setPIsDemo(false);
    setProductModalOpen(true);
  };

  const openEditProductForm = (p: AdminProduct) => {
    setEditingProduct(p);
    setPName(p.name);
    setPSubtitle(p.subtitle);
    setPDescription(p.description);
    setPFabric(p.fabricDetails);
    setPGender(p.gender);
    setPCategoryId(p.categoryId);
    setPSupplierId(p.supplierId ? String(p.supplierId) : '');
    setPSupplierSku(p.supplierSku);
    setPSku(p.sku);
    setPCostPrice(String(p.costPrice));
    setPPrice(String(p.price));
    setPImageUrl(p.images[0] || GENERATED_STUDIO_IMAGES[0].url);
    setPSizesText(p.sizes.join(', '));
    const avgStock =
      p.sizes.length > 0 ? Math.round(p.totalStock / p.sizes.length) : 5;
    setPStockDefault(String(avgStock));
    setPIsFeatured(p.isFeatured);
    setPIsLaunch(p.isLaunch);
    setPIsSeasonal(p.isSeasonal);
    setPIsDemo(p.isDemo);
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const sizes = pSizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const defaultQty = Math.max(0, Math.trunc(Number(pStockDefault) || 0));
    const stockBySize: Record<string, number> = {};
    sizes.forEach((sz) => {
      stockBySize[sz] = editingProduct ? (editingProduct.stockBySize[sz] ?? defaultQty) : defaultQty;
    });

    const payload = {
      name: pName,
      subtitle: pSubtitle,
      description: pDescription,
      fabricDetails: pFabric,
      gender: pGender,
      categoryId: Number(pCategoryId),
      supplierId: pSupplierId ? Number(pSupplierId) : null,
      supplierSku: pSupplierSku,
      sku: pSku,
      costPrice: Number(pCostPrice) || 0,
      price: Number(pPrice) || 0,
      images: [pImageUrl],
      sizes: sizes.length > 0 ? sizes : ['M'],
      stockBySize,
      isFeatured: pIsFeatured,
      isLaunch: pIsLaunch,
      isSeasonal: pIsSeasonal,
      isDemo: pIsDemo,
    };

    const url = editingProduct
      ? `/api/admin/products/${editingProduct.id}`
      : '/api/admin/products';
    const method = editingProduct ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      setProductModalOpen(false);
      setFeedback(editingProduct ? 'Produto atualizado.' : 'Produto cadastrado com sucesso.');
      await fetchDashboard(adminToken);
      onCatalogChanged();
    } else {
      const data = await res.json();
      setFeedback(data.error || 'Erro ao salvar produto.');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      setFeedback('Produto removido do catálogo ativo.');
      await fetchDashboard(adminToken);
      onCatalogChanged();
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/suppliers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: sName,
        document: sDoc,
        contactName: sContact,
        email: sEmail,
        phone: sPhone,
        state: sState,
        leadTimeDays: Number(sLeadDays) || 3,
        integrationMode: sMode,
        notes: sNotes,
      }),
    });
    if (res.ok) {
      setSName('');
      setSDoc('');
      setSContact('');
      setSEmail('');
      setSPhone('');
      setSNotes('');
      setFeedback('Fornecedor nacional cadastrado.');
      await fetchDashboard(adminToken);
    }
  };

  const handleDeleteSupplier = async (id: number) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/suppliers/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      setFeedback('Fornecedor removido.');
      await fetchDashboard(adminToken);
    }
  };

  const handleUpdateOrder = async (orderId: number) => {
    if (!adminToken) return;
    const edit = orderEdits[orderId];
    if (!edit) return;
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(edit),
    });
    if (res.ok) {
      setFeedback('Status e código de rastreio do pedido atualizados.');
      await fetchDashboard(adminToken);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: cName, gender: cGender }),
    });
    if (res.ok) {
      setCName('');
      setFeedback('Categoria adicionada.');
      await fetchDashboard(adminToken);
      onCatalogChanged();
    } else {
      const data = await res.json();
      setFeedback(data.error || 'Não foi possível criar a categoria.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      setFeedback('Categoria excluída.');
      await fetchDashboard(adminToken);
      onCatalogChanged();
    } else {
      const data = await res.json();
      setFeedback(data.error || 'Não foi possível excluir.');
    }
  };

  if (!adminToken) {
    return (
      <main className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-[#E5DDD0] p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#111111] text-[#E5D5C0] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">Área Restrita</p>
              <h1 className="font-display text-2xl text-[#111111]">
                {authStatus && !authStatus.configured
                  ? 'Primeiro Acesso do Proprietário'
                  : 'Painel Administrativo'}
              </h1>
            </div>
          </div>

          {authStatus === null ? (
            <p className="text-sm text-[#6A635A]">Verificando configuração de segurança...</p>
          ) : !authStatus.configured ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <p className="text-xs text-[#5A544C] leading-relaxed bg-[#FAF8F5] border border-[#E5DDD0] p-3">
                Nenhuma senha administrativa foi definida ainda. Cadastre agora a senha mestra do proprietário para proteger o painel da loja (ou defina <code>ADMIN_PASSCODE</code> nas variáveis de ambiente).
              </p>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                  Nova Senha Administrativa (mín. 8 caracteres)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                  Confirmar Senha
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
                />
              </div>
              {authError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-2.5">{authError}</p>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.18em]"
              >
                {authLoading ? 'Configurando...' : 'Definir Senha e Entrar'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <p className="text-xs text-[#6A635A]">
                Informe a senha do proprietário para gerenciar produtos, fornecedores, pedidos e configurações.
              </p>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                  Senha do Proprietário
                </label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
                />
              </div>
              {authError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-2.5">{authError}</p>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.18em]"
              >
                {authLoading ? 'Validando...' : 'Acessar Painel'}
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5DDD0] pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">
            Gestão ÉLÉGANCE · Operação Nacional
          </p>
          <h1 className="mt-1 font-display text-3xl text-[#111111]">Painel Administrativo</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setAdminToken(null);
            setDashboard(null);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#D8CFC2] text-xs uppercase tracking-wider text-[#4A4742] hover:border-[#111111] self-start"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Encerrar Sessão Admin</span>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5DDD0] pb-4">
        {[
          { id: 'overview' as AdminTab, label: 'Indicadores', icon: TrendingUp },
          { id: 'products' as AdminTab, label: 'Produtos & Margens', icon: Package },
          { id: 'suppliers' as AdminTab, label: 'Fornecedores', icon: Building2 },
          { id: 'orders' as AdminTab, label: 'Pedidos & Rastreio', icon: ShoppingBag },
          { id: 'categories' as AdminTab, label: 'Categorias & Clientes', icon: FolderTree },
          { id: 'guides' as AdminTab, label: 'Publicação & Pagamentos', icon: BookOpen },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium uppercase tracking-wider border transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : 'bg-white text-[#4A4742] border-[#DED5C7] hover:border-[#111111]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className="bg-[#EFE8DD] border border-[#C9B99F] px-4 py-3 text-xs text-[#111111] flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} className="underline">
            Fechar
          </button>
        </div>
      )}

      {loadingDashboard || !dashboard ? (
        <div className="bg-white border border-[#E5DDD0] p-10 text-sm text-[#6A635A]">
          Carregando indicadores e registros do banco de dados...
        </div>
      ) : (
        <>
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white border border-[#E5DDD0] p-5">
                  <p className="text-xs uppercase tracking-wider text-[#6A635A]">Pedidos (Modo Teste)</p>
                  <p className="mt-2 text-3xl font-semibold text-[#111111] tabular-nums">
                    {dashboard.metrics.totalOrders}
                  </p>
                  <p className="mt-1 text-xs text-[#8C6D3F] tabular-nums">
                    Volume teste: {formatBRL(dashboard.metrics.testRevenue)}
                  </p>
                </div>

                <div className="bg-white border border-[#E5DDD0] p-5">
                  <p className="text-xs uppercase tracking-wider text-[#6A635A]">Produtos Ativos</p>
                  <p className="mt-2 text-3xl font-semibold text-[#111111] tabular-nums">
                    {dashboard.metrics.activeProducts}
                  </p>
                  <p className="mt-1 text-xs text-[#6A635A] tabular-nums">
                    {dashboard.metrics.lowStockProducts} com estoque baixo (≤ 5)
                  </p>
                </div>

                <div className="bg-white border border-[#E5DDD0] p-5">
                  <p className="text-xs uppercase tracking-wider text-[#6A635A]">Margem Bruta Média</p>
                  <p className="mt-2 text-3xl font-semibold text-[#111111] tabular-nums">
                    {dashboard.metrics.averageMarginPercent}%
                  </p>
                  <p className="mt-1 text-xs text-[#6A635A]">
                    {dashboard.metrics.suppliersCount} fornecedores cadastrados
                  </p>
                </div>

                <div className="bg-white border border-[#E5DDD0] p-5">
                  <p className="text-xs uppercase tracking-wider text-[#6A635A]">Base de Clientes</p>
                  <p className="mt-2 text-3xl font-semibold text-[#111111] tabular-nums">
                    {dashboard.metrics.totalCustomers}
                  </p>
                  <p className="mt-1 text-xs text-[#6A635A] tabular-nums">
                    {dashboard.metrics.newsletterSubscribers} inscritos na newsletter
                  </p>
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] p-6 space-y-2">
                <h2 className="font-display text-2xl text-[#111111]">Status do Gateway de Pagamento</h2>
                <p className="text-sm text-[#4A4742]">
                  Ambiente ativo: <strong>{dashboard.paymentConfig.environment.toUpperCase()}</strong> · Provedor:{' '}
                  <strong>{dashboard.paymentConfig.providerName}</strong>
                </p>
                <p className="text-xs text-[#6A635A]">
                  Nenhum pagamento real é processado até que você configure <code>PAYMENT_GATEWAY_PROVIDER</code> e <code>PAYMENT_GATEWAY_SECRET_KEY</code> no ambiente de produção.
                </p>
              </div>
            </div>
          )}

          {/* PRODUCTS */}
          {activeTab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display text-2xl text-[#111111]">
                  Catálogo, Preços &amp; Margens ({dashboard.products.length})
                </h2>
                <button
                  type="button"
                  onClick={openNewProductForm}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider"
                >
                  <Plus className="w-4 h-4" />
                  <span>Adicionar Produto</span>
                </button>
              </div>

              {productModalOpen && (
                <form
                  onSubmit={handleSaveProduct}
                  className="bg-white border border-[#111111] p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#F1ECE3] pb-3">
                    <h3 className="font-display text-2xl text-[#111111]">
                      {editingProduct ? `Editar: ${editingProduct.name}` : 'Novo Produto'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setProductModalOpen(false)}
                      className="text-xs uppercase tracking-wider text-[#6A635A] hover:text-[#111111]"
                    >
                      Cancelar
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Nome da Peça *
                      </label>
                      <input
                        type="text"
                        required
                        value={pName}
                        onChange={(e) => setPName(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        SKU Interno *
                      </label>
                      <input
                        type="text"
                        required
                        value={pSku}
                        onChange={(e) => setPSku(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Subtítulo curto
                      </label>
                      <input
                        type="text"
                        value={pSubtitle}
                        onChange={(e) => setPSubtitle(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Segmento
                      </label>
                      <select
                        value={pGender}
                        onChange={(e) => {
                          const g = e.target.value as GenderSegment;
                          setPGender(g);
                          const match = dashboard.categories.find((c) => c.gender === g);
                          if (match) setPCategoryId(match.id);
                        }}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm bg-white"
                      >
                        <option value="Feminino">Feminino</option>
                        <option value="Masculino">Masculino</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Categoria
                      </label>
                      <select
                        value={pCategoryId}
                        onChange={(e) => setPCategoryId(Number(e.target.value))}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm bg-white"
                      >
                        {dashboard.categories
                          .filter((c) => c.gender === pGender)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Fornecedor Nacional
                      </label>
                      <select
                        value={pSupplierId}
                        onChange={(e) => setPSupplierId(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm bg-white"
                      >
                        <option value="">Sem fornecedor vinculado</option>
                        {dashboard.suppliers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Custo Fornecedor (R$)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={pCostPrice}
                        onChange={(e) => setPCostPrice(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Preço de Venda (R$) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        required
                        value={pPrice}
                        onChange={(e) => setPPrice(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        SKU do Fornecedor
                      </label>
                      <input
                        type="text"
                        value={pSupplierSku}
                        onChange={(e) => setPSupplierSku(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Tamanhos (separados por vírgula)
                      </label>
                      <input
                        type="text"
                        value={pSizesText}
                        onChange={(e) => setPSizesText(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Estoque por Tamanho
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={pStockDefault}
                        onChange={(e) => setPStockDefault(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Imagem do Catálogo (Estúdio ou HTTPS)
                      </label>
                      <select
                        value={
                          GENERATED_STUDIO_IMAGES.some((i) => i.url === pImageUrl)
                            ? pImageUrl
                            : 'custom'
                        }
                        onChange={(e) => {
                          if (e.target.value !== 'custom') setPImageUrl(e.target.value);
                        }}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm bg-white mb-1.5"
                      >
                        {GENERATED_STUDIO_IMAGES.map((img) => (
                          <option key={img.url} value={img.url}>
                            {img.label}
                          </option>
                        ))}
                        <option value="custom">URL HTTPS personalizada</option>
                      </select>
                      <input
                        type="text"
                        value={pImageUrl}
                        onChange={(e) => setPImageUrl(e.target.value)}
                        placeholder="/src/assets/images/... ou https://..."
                        className="w-full border border-[#D8CFC2] px-3 py-1.5 text-xs"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Descrição Completa *
                      </label>
                      <textarea
                        rows={2}
                        required
                        value={pDescription}
                        onChange={(e) => setPDescription(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                        Composição e Tecido
                      </label>
                      <input
                        type="text"
                        value={pFabric}
                        onChange={(e) => setPFabric(e.target.value)}
                        placeholder="Ex.: 100% Linho Europeu"
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-5 pt-2 text-xs text-[#222222]">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={pIsFeatured}
                        onChange={(e) => setPIsFeatured(e.target.checked)}
                      />
                      <span>Mais Procurados</span>
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={pIsLaunch}
                        onChange={(e) => setPIsLaunch(e.target.checked)}
                      />
                      <span>Lançamento</span>
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={pIsSeasonal}
                        onChange={(e) => setPIsSeasonal(e.target.checked)}
                      />
                      <span>Curadoria Sazonal</span>
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={pIsDemo}
                        onChange={(e) => setPIsDemo(e.target.checked)}
                      />
                      <span>Marcar como Peça Demonstrativa</span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider"
                  >
                    {editingProduct ? 'Salvar Alterações' : 'Cadastrar Produto'}
                  </button>
                </form>
              )}

              <div className="bg-white border border-[#E5DDD0] overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FAF8F5] border-b border-[#E5DDD0] text-xs uppercase tracking-wider text-[#5A544C]">
                    <tr>
                      <th className="p-3.5">Peça</th>
                      <th className="p-3.5">Categoria</th>
                      <th className="p-3.5">Fornecedor</th>
                      <th className="p-3.5 text-right">Custo</th>
                      <th className="p-3.5 text-right">Venda</th>
                      <th className="p-3.5 text-right">Margem</th>
                      <th className="p-3.5 text-right">Estoque</th>
                      <th className="p-3.5 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1ECE3]">
                    {dashboard.products.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FAF8F5]">
                        <td className="p-3.5">
                          <p className="font-medium text-[#111111]">{p.name}</p>
                          <p className="text-xs text-[#78726A] tabular-nums">
                            {p.sku} · {p.isDemo ? 'Demonstrativo' : 'Comercial'}
                          </p>
                        </td>
                        <td className="p-3.5 text-xs text-[#4A4742]">
                          {p.gender} · {p.categoryName}
                        </td>
                        <td className="p-3.5 text-xs text-[#4A4742]">
                          {p.supplierName || 'Não vinculado'}
                        </td>
                        <td className="p-3.5 text-right tabular-nums text-[#6A635A]">
                          {formatBRL(p.costPrice)}
                        </td>
                        <td className="p-3.5 text-right tabular-nums font-medium">
                          {formatBRL(p.price)}
                        </td>
                        <td className="p-3.5 text-right tabular-nums text-[#8C6D3F]">
                          {p.marginPercent}%
                        </td>
                        <td className="p-3.5 text-right tabular-nums">{p.totalStock}</td>
                        <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditProductForm(p)}
                            aria-label={`Editar ${p.name}`}
                            className="p-1.5 text-[#4A4742] hover:text-[#111111]"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            aria-label={`Excluir ${p.name}`}
                            className="p-1.5 text-[#8A837A] hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SUPPLIERS */}
          {activeTab === 'suppliers' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 bg-white border border-[#E5DDD0] p-6 space-y-4">
                <h2 className="font-display text-2xl text-[#111111]">Cadastrar Fornecedor Nacional</h2>
                <form onSubmit={handleCreateSupplier} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={sName}
                    onChange={(e) => setSName(e.target.value)}
                    placeholder="Razão Social ou Nome Fantasia *"
                    className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={sDoc}
                      onChange={(e) => setSDoc(e.target.value)}
                      placeholder="CNPJ"
                      className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      maxLength={2}
                      value={sState}
                      onChange={(e) => setSState(e.target.value.toUpperCase())}
                      placeholder="UF (ex: SP)"
                      className="w-full border border-[#D8CFC2] px-3 py-2 text-sm uppercase"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={sContact}
                      onChange={(e) => setSContact(e.target.value)}
                      placeholder="Nome do Contato"
                      className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                    />
                    <input
                      type="tel"
                      value={sPhone}
                      onChange={(e) => setSPhone(e.target.value)}
                      placeholder="WhatsApp Comercial"
                      className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    type="email"
                    value={sEmail}
                    onChange={(e) => setSEmail(e.target.value)}
                    placeholder="E-mail de pedidos"
                    className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] uppercase text-[#6A635A] mb-1">
                        Prazo Separação (dias)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={sLeadDays}
                        onChange={(e) => setSLeadDays(e.target.value)}
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase text-[#6A635A] mb-1">
                        Integração
                      </label>
                      <select
                        value={sMode}
                        onChange={(e) =>
                          setSMode(e.target.value as 'manual' | 'csv' | 'api_pending')
                        }
                        className="w-full border border-[#D8CFC2] px-3 py-2 text-sm bg-white"
                      >
                        <option value="manual">Envio Manual (WhatsApp/E-mail)</option>
                        <option value="csv">Planilha CSV</option>
                        <option value="api_pending">API Futura (A Configurar)</option>
                      </select>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={sNotes}
                    onChange={(e) => setSNotes(e.target.value)}
                    placeholder="Observações de frete, grade ou política B2B..."
                    className="w-full border border-[#D8CFC2] px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider"
                  >
                    Salvar Fornecedor
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-4">
                {dashboard.suppliers.map((sup) => (
                  <div key={sup.id} className="bg-white border border-[#E5DDD0] p-5 flex justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-medium text-[#111111]">{sup.name}</p>
                      <p className="text-xs text-[#6A635A]">
                        UF: {sup.state} · Prazo: {sup.leadTimeDays} dias úteis · Modo: {sup.integrationMode} · {sup.productCount ?? 0} produtos vinculados
                      </p>
                      <p className="text-xs text-[#5A544C]">
                        {sup.contactName} · {sup.phone} · {sup.email}
                      </p>
                      {sup.notes && <p className="text-xs text-[#78726A] pt-1">{sup.notes}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSupplier(sup.id)}
                      aria-label={`Remover ${sup.name}`}
                      className="text-[#8A837A] hover:text-red-700 self-start p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl text-[#111111]">
                Pedidos Registrados ({dashboard.orders.length})
              </h2>
              {dashboard.orders.length === 0 ? (
                <div className="bg-white border border-[#E5DDD0] p-8 text-sm text-[#6A635A]">
                  Nenhum pedido de teste registrado ainda. Faça um pedido pelo checkout para acompanhar aqui.
                </div>
              ) : (
                dashboard.orders.map((order) => {
                  const edit = orderEdits[order.id] ?? {
                    status: order.status,
                    trackingCode: order.trackingCode,
                  };
                  return (
                    <div key={order.id} className="bg-white border border-[#E5DDD0] p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1ECE3] pb-3">
                        <div>
                          <span className="font-semibold text-[#111111] tabular-nums">
                            #{order.orderCode}
                          </span>
                          <span className="mx-2 text-[#C5B9A5]">·</span>
                          <span className="text-xs text-[#6A635A]">
                            {order.customerName} ({order.customerEmail})
                          </span>
                        </div>
                        <span className="text-sm font-semibold tabular-nums">
                          {formatBRL(order.total)} ({order.paymentMethod.toUpperCase()} · {order.paymentEnvironment})
                        </span>
                      </div>

                      <div className="text-xs text-[#5A544C] space-y-1">
                        {order.items.map((item) => (
                          <div key={item.id}>
                            {item.quantity}x {item.productName} — {item.colorName}, Tam. {item.size} (SKU {item.sku})
                          </div>
                        ))}
                        <div className="pt-1 text-[#78726A]">
                          Entrega: {order.shippingAddress}, {order.shippingCity}/{order.shippingState} · CEP {order.shippingZip}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                        <select
                          value={edit.status}
                          onChange={(e) =>
                            setOrderEdits((prev) => ({
                              ...prev,
                              [order.id]: { ...edit, status: e.target.value as OrderStatus },
                            }))
                          }
                          className="border border-[#D8CFC2] px-3 py-2 text-xs bg-white"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={edit.trackingCode}
                          onChange={(e) =>
                            setOrderEdits((prev) => ({
                              ...prev,
                              [order.id]: { ...edit, trackingCode: e.target.value.toUpperCase() },
                            }))
                          }
                          placeholder="Código de rastreio (ex: BR123456789SP)"
                          className="border border-[#D8CFC2] px-3 py-2 text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateOrder(order.id)}
                          className="px-4 py-2 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider"
                        >
                          Atualizar Pedido
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* CATEGORIES & CUSTOMERS */}
          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
              <div className="bg-white border border-[#E5DDD0] p-6 space-y-5">
                <h2 className="font-display text-2xl text-[#111111]">Gerenciar Categorias</h2>
                <form onSubmit={handleCreateCategory} className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={cName}
                    onChange={(e) => setCName(e.target.value)}
                    placeholder="Nova categoria..."
                    className="flex-1 border border-[#D8CFC2] px-3 py-2 text-sm"
                  />
                  <select
                    value={cGender}
                    onChange={(e) => setCGender(e.target.value as GenderSegment)}
                    className="border border-[#D8CFC2] px-3 py-2 text-sm bg-white"
                  >
                    <option value="Feminino">Feminino</option>
                    <option value="Masculino">Masculino</option>
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider"
                  >
                    Criar
                  </button>
                </form>

                <div className="divide-y divide-[#F1ECE3] max-h-96 overflow-y-auto">
                  {dashboard.categories.map((cat) => (
                    <div key={cat.id} className="py-2.5 flex items-center justify-between text-sm">
                      <span>
                        <strong>{cat.gender}</strong> · {cat.name}{' '}
                        <span className="text-xs text-[#8A837A] tabular-nums">
                          ({cat.productCount ?? 0})
                        </span>
                      </span>
                      {(cat.productCount ?? 0) === 0 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="text-xs text-red-700 hover:underline"
                        >
                          Excluir
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E5DDD0] p-6 space-y-4">
                <h2 className="font-display text-2xl text-[#111111]">
                  Clientes Cadastrados ({dashboard.customers.length})
                </h2>
                {dashboard.customers.length === 0 ? (
                  <p className="text-sm text-[#6A635A]">Nenhum cliente cadastrado ainda.</p>
                ) : (
                  <div className="divide-y divide-[#F1ECE3]">
                    {dashboard.customers.map((c) => (
                      <div key={c.id} className="py-3 text-sm">
                        <p className="font-medium text-[#111111]">{c.name}</p>
                        <p className="text-xs text-[#6A635A]">
                          {c.email} · {c.city || 'Cidade não informada'} · {c.orderCount ?? 0} pedidos
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* GUIDES */}
          {activeTab === 'guides' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E5DDD0] p-6 space-y-2">
                <h3 className="font-display text-2xl text-[#111111]">1. Como Editar Produtos</h3>
                <p className="text-sm text-[#4A4742] leading-relaxed">
                  Na aba <strong>Produtos &amp; Margens</strong>, edite qualquer peça demonstrativa, atualize preços, vincule ao seu fornecedor nacional e desmarque a opção &ldquo;Peça Demonstrativa&rdquo; quando estiver pronta para venda real.
                </p>
              </div>
              <div className="bg-white border border-[#E5DDD0] p-6 space-y-2">
                <h3 className="font-display text-2xl text-[#111111]">2. Publicação Gratuita</h3>
                <p className="text-sm text-[#4A4742] leading-relaxed">
                  Execute <code>npm run build</code> e publique o servidor Node.js (<code>npm start</code>) em plataformas com camada gratuita como Render, Railway ou Fly.io, configurando a variável <code>ADMIN_PASSCODE</code> no painel de ambiente.
                </p>
              </div>
              <div className="bg-white border border-[#E5DDD0] p-6 space-y-2">
                <h3 className="font-display text-2xl text-[#111111]">3. Configurar Pagamentos Brasileiros</h3>
                <p className="text-sm text-[#4A4742] leading-relaxed">
                  O checkout já suporta Pix, Cartão de Crédito e Débito em modo Sandbox. Para ativar cobranças reais, crie conta no Mercado Pago, Pagar.me ou Asaas, obtenha suas credenciais e configure <code>PAYMENT_GATEWAY_PROVIDER</code> e <code>PAYMENT_GATEWAY_SECRET_KEY</code> no servidor.
                </p>
              </div>
              <div className="bg-white border border-[#E5DDD0] p-6 space-y-2">
                <h3 className="font-display text-2xl text-[#111111]">4. Conectar Fornecedores</h3>
                <p className="text-sm text-[#4A4742] leading-relaxed">
                  Cadastre cada confecção nacional na aba <strong>Fornecedores</strong>. Ao receber um pedido, envie o resumo ao fornecedor e atualize o status e o código de rastreio na aba <strong>Pedidos</strong> para que o cliente acompanhe em <code>/rastrear</code>.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}
