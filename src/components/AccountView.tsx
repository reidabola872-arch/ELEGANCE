import { useEffect, useState } from 'react';
import { Heart, LogOut, Package, User } from 'lucide-react';
import type { CustomerProfile, Order, Product } from '../types/store';
import { formatBRL, formatZip } from '../lib/format';
import { ProductCard } from './ProductCard';

interface AccountViewProps {
  customer: CustomerProfile | null;
  customerToken: string | null;
  products: Product[];
  favorites: number[];
  onToggleFavorite: (id: number) => void;
  onAuthSuccess: (token: string, profile: CustomerProfile) => void;
  onLogout: () => void;
  onOpenProduct: (slug: string) => void;
}

export function AccountView({
  customer,
  customerToken,
  products,
  favorites,
  onToggleFavorite,
  onAuthSuccess,
  onLogout,
  onOpenProduct,
}: AccountViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [zip, setZip] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('SP');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    if (!customerToken) {
      setOrders([]);
      return;
    }
    setOrdersLoading(true);
    fetch('/api/orders/my', {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.orders)) {
          setOrders(data.orders);
        }
      })
      .catch(() => {
        // ignore
      })
      .finally(() => setOrdersLoading(false));
  }, [customerToken]);

  const favoriteProducts = products.filter((p) => favorites.includes(p.id));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { name, email, password, phone, zip, address, city, state: stateUf };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Falha na autenticação.');
        setLoading(false);
        return;
      }
      onAuthSuccess(data.token, data.customer);
    } catch {
      setError('Erro de conexão com o servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
      <div className="border-b border-[#E5DDD0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">Espaço do Cliente</p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-normal text-[#111111]">
            {customer ? `Olá, ${customer.name}` : 'Minha Conta & Favoritos'}
          </h1>
        </div>

        {customer && (
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 px-4 py-2 border border-[#D8CFC2] text-xs uppercase tracking-wider text-[#4A4742] hover:border-[#111111] hover:text-[#111111] self-start"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair da Conta</span>
          </button>
        )}
      </div>

      {!customer ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 bg-white border border-[#E5DDD0] p-6 sm:p-8">
            <div className="flex border-b border-[#E5DDD0] mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 pb-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
                  mode === 'login'
                    ? 'border-[#111111] text-[#111111]'
                    : 'border-transparent text-[#8A837A]'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 pb-3 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
                  mode === 'register'
                    ? 'border-[#111111] text-[#111111]'
                    : 'border-transparent text-[#8A837A]'
                }`}
              >
                Criar Conta
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                  E-mail *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                  Senha {mode === 'register' ? '(mín. 6 caracteres)' : ''} *
                </label>
                <input
                  type="password"
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
                />
              </div>

              {mode === 'register' && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                      Telefone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                      CEP
                    </label>
                    <input
                      type="text"
                      value={zip}
                      onChange={(e) => setZip(formatZip(e.target.value))}
                      className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                      UF
                    </label>
                    <input
                      type="text"
                      maxLength={2}
                      value={stateUf}
                      onChange={(e) => setStateUf(e.target.value.toUpperCase())}
                      className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm uppercase"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                      Endereço
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs uppercase tracking-wider text-[#5A544C] mb-1">
                      Cidade
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                </div>
              )}

              {error && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.18em] hover:bg-[#2A2825] transition-colors disabled:opacity-50"
              >
                {loading ? 'Processando...' : mode === 'login' ? 'Entrar' : 'Cadastrar Conta'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#8C6D3F]" />
              <h2 className="font-display text-2xl text-[#111111]">
                Seus Favoritos Salvos ({favoriteProducts.length})
              </h2>
            </div>

            {favoriteProducts.length === 0 ? (
              <div className="bg-white border border-[#E5DDD0] p-8 text-sm text-[#6A635A]">
                Você ainda não favoritou nenhuma peça. Clique no coração em qualquer produto para salvá-lo aqui.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {favoriteProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isFavorite={true}
                    onToggleFavorite={onToggleFavorite}
                    onOpenProduct={onOpenProduct}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Customer Info + Order History */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-4 bg-white border border-[#E5DDD0] p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#8C6D3F]">
                <User className="w-4 h-4" />
                <span>Dados Cadastrais</span>
              </div>
              <p className="text-base font-medium text-[#111111]">{customer.name}</p>
              <p className="text-sm text-[#5A544C]">{customer.email}</p>
              {customer.phone && <p className="text-sm text-[#5A544C]">{customer.phone}</p>}
              {customer.address && (
                <p className="text-xs text-[#6A635A] pt-2 border-t border-[#F1ECE3]">
                  {customer.address} — {customer.city}/{customer.state}
                </p>
              )}
            </div>

            <div className="lg:col-span-8 space-y-4">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#8C6D3F]" />
                <h2 className="font-display text-2xl text-[#111111]">Histórico de Pedidos</h2>
              </div>

              {ordersLoading ? (
                <div className="bg-white border border-[#E5DDD0] p-6 text-sm text-[#6A635A]">
                  Carregando pedidos...
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-white border border-[#E5DDD0] p-6 text-sm text-[#6A635A]">
                  Você ainda não realizou pedidos com esta conta.
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div key={order.id} className="bg-white border border-[#E5DDD0] p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F1ECE3]">
                        <div>
                          <span className="text-sm font-semibold text-[#111111] tabular-nums">
                            Pedido #{order.orderCode}
                          </span>
                          <span className="mx-2 text-[#C5B9A5]">·</span>
                          <span className="text-xs text-[#6A635A]">
                            {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-[#8C6D3F]">{order.status}</span>
                      </div>

                      <div className="space-y-1 text-sm">
                        {order.items.map((item) => (
                          <div key={item.id} className="flex justify-between text-[#4A4742]">
                            <span>
                              {item.quantity}x {item.productName} ({item.colorName}, {item.size})
                            </span>
                            <span className="tabular-nums">{formatBRL(item.subtotal)}</span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-[#F1ECE3] flex flex-wrap items-center justify-between text-sm">
                        <span className="text-xs text-[#6A635A]">
                          {order.trackingCode
                            ? `Rastreamento: ${order.trackingCode}`
                            : 'Código de rastreio pendente de postagem'}
                        </span>
                        <span className="font-semibold text-[#111111] tabular-nums">
                          Total: {formatBRL(order.total)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Favorites */}
          <section className="pt-8 border-t border-[#E5DDD0]">
            <h2 className="font-display text-2xl text-[#111111] mb-6">
              Peças Favoritas ({favoriteProducts.length})
            </h2>
            {favoriteProducts.length === 0 ? (
              <p className="text-sm text-[#6A635A]">Nenhuma peça favoritada no momento.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {favoriteProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isFavorite={true}
                    onToggleFavorite={onToggleFavorite}
                    onOpenProduct={onOpenProduct}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
