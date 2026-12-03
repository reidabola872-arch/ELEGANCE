import { useState } from 'react';
import { CheckCircle2, PackageSearch, Truck } from 'lucide-react';
import type { Order } from '../types/store';
import { formatBRL } from '../lib/format';

const STATUS_TIMELINE = [
  'Aguardando Pagamento (Teste)',
  'Em Separação no Fornecedor',
  'Enviado',
  'Entregue',
];

export function TrackOrderView() {
  const [orderCode, setOrderCode] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    setOrder(null);
    try {
      const res = await fetch('/api/orders/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderCode, email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Pedido não encontrado.');
        setLoading(false);
        return;
      }
      setOrder(data.order);
    } catch {
      setError('Falha ao consultar pedido.');
    } finally {
      setLoading(false);
    }
  };

  const currentStepIndex = order ? STATUS_TIMELINE.indexOf(order.status) : -1;

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="text-center space-y-2">
        <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">Logística Transparente</p>
        <h1 className="font-display text-3xl sm:text-4xl font-normal text-[#111111]">
          Rastrear Pedido
        </h1>
        <p className="text-sm text-[#6A635A]">
          Informe o código do pedido (ex.: ELG-2026-XXXXXX) e o e-mail utilizado na finalização.
        </p>
      </div>

      <form onSubmit={handleTrack} className="bg-white border border-[#E5DDD0] p-6 sm:p-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
              Código do Pedido
            </label>
            <input
              type="text"
              required
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
              placeholder="ELG-2026-XXXXXX"
              className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm uppercase font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
              E-mail do Pedido
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="cliente@exemplo.com"
              className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.16em]"
        >
          <PackageSearch className="w-4 h-4" />
          <span>{loading ? 'Buscando...' : 'Consultar Status'}</span>
        </button>
      </form>

      {order && (
        <div className="bg-white border border-[#E5DDD0] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1ECE3] pb-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#8C6D3F]">
                {order.isTestOrder ? 'Pedido de Teste (Sandbox)' : 'Pedido Confirmado'}
              </p>
              <h2 className="font-display text-2xl text-[#111111]">#{order.orderCode}</h2>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#6A635A]">Total</p>
              <p className="text-base font-semibold tabular-nums">{formatBRL(order.total)}</p>
            </div>
          </div>

          {order.status === 'Cancelado' ? (
            <div className="p-4 bg-red-50 border border-red-200 text-sm text-red-800">
              Este pedido foi cancelado.
            </div>
          ) : (
            <div className="space-y-3">
              {STATUS_TIMELINE.map((step, idx) => {
                const completed = currentStepIndex >= idx;
                return (
                  <div key={step} className="flex items-center gap-3">
                    <CheckCircle2
                      className={`w-5 h-5 shrink-0 ${
                        completed ? 'text-[#8C6D3F]' : 'text-[#DED5C7]'
                      }`}
                    />
                    <span
                      className={`text-sm ${
                        completed ? 'text-[#111111] font-medium' : 'text-[#9A9287]'
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="bg-[#FAF8F5] border border-[#E5DDD0] p-4 flex items-center gap-3 text-sm">
            <Truck className="w-5 h-5 text-[#8C6D3F] shrink-0" />
            <div>
              <p className="font-medium text-[#111111]">
                {order.trackingCode
                  ? `Código de Rastreamento: ${order.trackingCode}`
                  : 'Aguardando despacho do fornecedor nacional'}
              </p>
              <p className="text-xs text-[#6A635A] mt-0.5">
                Destino: {order.shippingCity}/{order.shippingState} · {order.shippingMethod}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
