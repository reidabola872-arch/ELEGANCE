import { useState } from 'react';
import { Check, Copy, CreditCard, Lock, QrCode, ShieldAlert, Truck } from 'lucide-react';
import type { CartItem, CustomerProfile, Order, PaymentMethod } from '../types/store';
import { formatBRL, formatCpf, formatZip } from '../lib/format';

interface CheckoutViewProps {
  items: CartItem[];
  customer: CustomerProfile | null;
  customerToken: string | null;
  onOrderCreated: (order: Order) => void;
  onBackToCatalog: () => void;
  onTrackOrder: () => void;
}

export function CheckoutView({
  items,
  customer,
  customerToken,
  onOrderCreated,
  onBackToCatalog,
  onTrackOrder,
}: CheckoutViewProps) {
  const [customerName, setCustomerName] = useState(customer?.name || '');
  const [customerEmail, setCustomerEmail] = useState(customer?.email || '');
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || '');
  const [customerCpf, setCustomerCpf] = useState('');
  const [shippingZip, setShippingZip] = useState(customer?.zip ? formatZip(customer.zip) : '');
  const [shippingAddress, setShippingAddress] = useState(customer?.address || '');
  const [shippingCity, setShippingCity] = useState(customer?.city || '');
  const [shippingState, setShippingState] = useState(customer?.state || 'SP');
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [installments, setInstallments] = useState(1);

  const [shippingQuote, setShippingQuote] = useState<{
    region: string;
    standardCost: number;
    standardDays: string;
    expressCost: number;
    expressDays: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const shippingCost = shippingQuote
    ? shippingMethod === 'express'
      ? shippingQuote.expressCost
      : shippingQuote.standardCost
    : subtotal >= 599
      ? 0
      : 24.9;
  const total = subtotal + shippingCost;

  const handleFetchShipping = async () => {
    setError('');
    try {
      const res = await fetch('/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zip: shippingZip, subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'CEP inválido.');
        return;
      }
      setShippingQuote(data);
    } catch {
      setError('Falha ao consultar frete.');
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) {
        headers.Authorization = `Bearer ${customerToken}`;
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          customerCpf,
          shippingZip,
          shippingAddress,
          shippingCity,
          shippingState,
          shippingMethod,
          paymentMethod,
          installments,
          items: items.map((i) => ({
            productId: i.productId,
            colorName: i.color.name,
            size: i.size,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Não foi possível concluir o pedido.');
        setSubmitting(false);
        return;
      }
      setConfirmedOrder(data.order);
      onOrderCreated(data.order);
    } catch {
      setError('Erro de rede ao registrar o pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyPix = async () => {
    if (!confirmedOrder?.pixCopyPaste) return;
    try {
      await navigator.clipboard.writeText(confirmedOrder.pixCopyPaste);
      setCopiedPix(true);
      window.setTimeout(() => setCopiedPix(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (confirmedOrder) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-[#E5DDD0] p-6 sm:p-10 space-y-6">
          <div className="flex items-start gap-4 border-b border-[#F1ECE3] pb-6">
            <div className="w-10 h-10 bg-[#111111] text-[#E5D5C0] flex items-center justify-center shrink-0">
              <Check className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">
                Pedido de Teste Registrado (Sandbox)
              </p>
              <h1 className="mt-1 font-display text-3xl text-[#111111]">
                Pedido #{confirmedOrder.orderCode}
              </h1>
              <p className="mt-1 text-sm text-[#5A544C]">
                Status atual: <strong>{confirmedOrder.status}</strong>
              </p>
            </div>
          </div>

          <div className="bg-[#FAF8F5] border border-[#DED5C7] p-4 text-xs text-[#5A544C] leading-relaxed">
            Este pedido foi registrado em <strong>ambiente de teste</strong> com peças demonstrativas. Nenhuma cobrança financeira real foi processada. Guarde o código <strong>{confirmedOrder.orderCode}</strong> e seu e-mail para testar o rastreamento.
          </div>

          {confirmedOrder.paymentMethod === 'pix' && confirmedOrder.pixCopyPaste && (
            <div className="border border-[#E5DDD0] p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111111]">
                <QrCode className="w-4 h-4 text-[#8C6D3F]" />
                <span>Código Pix Copia e Cola (Demonstrativo / Sandbox)</span>
              </div>
              <p className="text-xs text-[#6A635A]">
                Em produção com gateway oficial (Mercado Pago, Pagar.me ou Asaas), o QR Code real será gerado aqui.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={confirmedOrder.pixCopyPaste}
                  className="flex-1 bg-[#F6F4F0] border border-[#D8CFC2] px-3 py-2 text-xs font-mono text-[#333]"
                />
                <button
                  type="button"
                  onClick={handleCopyPix}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#111111] text-white text-xs font-medium uppercase tracking-wider"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedPix ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#111111]">
              Resumo do Pedido
            </h2>
            <div className="divide-y divide-[#F1ECE3] border border-[#E5DDD0]">
              {confirmedOrder.items.map((item) => (
                <div key={item.id} className="p-3.5 flex justify-between text-sm">
                  <div>
                    <p className="font-medium text-[#111111]">{item.productName}</p>
                    <p className="text-xs text-[#6A635A]">
                      {item.colorName} · Tam. {item.size} · Qtd. {item.quantity}
                    </p>
                  </div>
                  <span className="font-medium tabular-nums">{formatBRL(item.subtotal)}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-[#5A544C]">
                <span>Subtotal</span>
                <span>{formatBRL(confirmedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5A544C]">
                <span>Entrega ({confirmedOrder.shippingMethod})</span>
                <span>
                  {confirmedOrder.shippingCost === 0
                    ? 'Grátis'
                    : formatBRL(confirmedOrder.shippingCost)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#111111] pt-2 border-t border-[#E5DDD0]">
                <span>Total (Modo Teste)</span>
                <span>{formatBRL(confirmedOrder.total)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={onTrackOrder}
              className="px-6 py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Rastrear Pedido
            </button>
            <button
              type="button"
              onClick={onBackToCatalog}
              className="px-6 py-3 border border-[#111111] text-[#111111] text-xs font-semibold uppercase tracking-[0.16em]"
            >
              Voltar ao Catálogo
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-3xl text-[#111111]">Sua sacola está vazia</h1>
        <p className="mt-2 text-sm text-[#6A635A]">
          Adicione peças do catálogo demonstrativo antes de prosseguir para o checkout.
        </p>
        <button
          type="button"
          onClick={onBackToCatalog}
          className="mt-6 px-7 py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.16em]"
        >
          Explorar Catálogo
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5DDD0] pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">
            Checkout Seguro · Ambiente Sandbox
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-normal text-[#111111]">
            Finalização do Pedido
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 text-xs text-[#5A544C] bg-white border border-[#E5DDD0] px-3.5 py-2">
          <ShieldAlert className="w-4 h-4 text-[#8C6D3F]" />
          <span>Ambiente de teste: nenhum pagamento real será cobrado</span>
        </div>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* 1. Dados do Cliente */}
          <section className="bg-white border border-[#E5DDD0] p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl text-[#111111]">1. Dados do Cliente</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
                  E-mail *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
                  WhatsApp / Telefone *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
                  CPF (para nota fiscal futura)
                </label>
                <input
                  type="text"
                  value={customerCpf}
                  onChange={(e) => setCustomerCpf(formatCpf(e.target.value))}
                  placeholder="000.000.000-00"
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>
          </section>

          {/* 2. Entrega */}
          <section className="bg-white border border-[#E5DDD0] p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl text-[#111111]">2. Endereço e Entrega</h2>
            <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
                  CEP *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={shippingZip}
                    onChange={(e) => setShippingZip(formatZip(e.target.value))}
                    placeholder="01310-100"
                    className="flex-1 border border-[#D8CFC2] px-3.5 py-2.5 text-sm tabular-nums focus:outline-none focus:border-[#111111]"
                  />
                  <button
                    type="button"
                    onClick={handleFetchShipping}
                    className="px-4 py-2 border border-[#111111] text-xs font-medium uppercase tracking-wider hover:bg-[#111111] hover:text-white transition-colors"
                  >
                    Calcular
                  </button>
                </div>
              </div>

              <div className="sm:col-span-6">
                <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
                  Endereço completo (Rua, número, complemento e bairro) *
                </label>
                <input
                  type="text"
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
                  Cidade *
                </label>
                <input
                  type="text"
                  required
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
                  UF *
                </label>
                <input
                  type="text"
                  required
                  maxLength={2}
                  value={shippingState}
                  onChange={(e) => setShippingState(e.target.value.toUpperCase())}
                  className="w-full border border-[#D8CFC2] px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShippingMethod('standard')}
                className={`p-4 border text-left transition-colors ${
                  shippingMethod === 'standard'
                    ? 'border-[#111111] bg-[#FAF8F5]'
                    : 'border-[#E5DDD0] bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#111111] flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#8C6D3F]" />
                    Envio Padrão
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {(shippingQuote?.standardCost ?? (subtotal >= 599 ? 0 : 24.9)) === 0
                      ? 'Grátis'
                      : formatBRL(shippingQuote?.standardCost ?? 24.9)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#6A635A]">
                  {shippingQuote?.standardDays ?? '3 a 7 dias úteis conforme CEP'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setShippingMethod('express')}
                className={`p-4 border text-left transition-colors ${
                  shippingMethod === 'express'
                    ? 'border-[#111111] bg-[#FAF8F5]'
                    : 'border-[#E5DDD0] bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#111111] flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#8C6D3F]" />
                    Envio Expresso
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatBRL(shippingQuote?.expressCost ?? 44.9)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#6A635A]">
                  {shippingQuote?.expressDays ?? '1 a 3 dias úteis conforme CEP'}
                </p>
              </button>
            </div>
          </section>

          {/* 3. Pagamento Brasileiro (Estrutura Pronta - Ambiente Teste) */}
          <section className="bg-white border border-[#E5DDD0] p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl text-[#111111]">3. Pagamento (Modo Teste)</h2>
              <Lock className="w-4 h-4 text-[#8C6D3F]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'pix' as PaymentMethod, label: 'Pix', desc: 'Aprovação imediata em produção' },
                { id: 'credit_card' as PaymentMethod, label: 'Cartão de Crédito', desc: 'Até 6x sem juros' },
                { id: 'debit_card' as PaymentMethod, label: 'Cartão de Débito', desc: 'Quando suportado' },
              ].map((method) => (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setPaymentMethod(method.id)}
                  className={`p-4 border text-left transition-colors ${
                    paymentMethod === method.id
                      ? 'border-[#111111] bg-[#FAF8F5]'
                      : 'border-[#E5DDD0] bg-white hover:border-[#B08D57]'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#111111]">{method.label}</p>
                  <p className="mt-1 text-xs text-[#6A635A]">{method.desc}</p>
                </button>
              ))}
            </div>

            {paymentMethod === 'pix' && (
              <div className="bg-[#FAF8F5] border border-[#E5DDD0] p-4 text-xs text-[#5A544C] space-y-1.5">
                <p className="font-semibold text-[#111111]">Pix em Ambiente Sandbox</p>
                <p>
                  Ao confirmar, geraremos um código Pix Copia e Cola demonstrativo para validação do fluxo de pedido. Nenhum pagamento real será debitado.
                </p>
              </div>
            )}

            {paymentMethod === 'credit_card' && (
              <div className="bg-[#FAF8F5] border border-[#E5DDD0] p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#111111]">
                  <CreditCard className="w-4 h-4 text-[#8C6D3F]" />
                  <span>Cartão de Crédito (Simulação Sandbox)</span>
                </div>
                <p className="text-xs text-[#5A544C]">
                  Por segurança, não solicitamos número real de cartão antes da conexão das credenciais oficiais do gateway (Mercado Pago, Pagar.me ou Asaas).
                </p>
                <div>
                  <label className="block text-xs font-medium uppercase tracking-wider text-[#5A544C] mb-1.5">
                    Parcelamento (Simulação)
                  </label>
                  <select
                    value={installments}
                    onChange={(e) => setInstallments(Number(e.target.value))}
                    className="w-full sm:w-64 bg-white border border-[#D8CFC2] px-3 py-2 text-sm tabular-nums"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n}x de {formatBRL(total / n)} sem juros
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {paymentMethod === 'debit_card' && (
              <div className="bg-[#FAF8F5] border border-[#E5DDD0] p-4 text-xs text-[#5A544C] space-y-1.5">
                <p className="font-semibold text-[#111111]">Cartão de Débito (Quando Suportado)</p>
                <p>
                  A disponibilidade de débito online depende da habilitação junto ao adquirente/gateway configurado em produção (ex.: Mercado Pago ou Pagar.me). Em modo teste, o pedido será registrado como simulação.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Summary Column */}
        <aside className="lg:col-span-5 bg-white border border-[#E5DDD0] p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl text-[#111111]">Resumo da Sacola</h2>

          <div className="divide-y divide-[#F1ECE3] max-h-80 overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.color.name}-${item.size}`}
                className="py-3 flex gap-3"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-16 object-cover bg-[#F1ECE3] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#111111] truncate">{item.name}</p>
                  <p className="text-xs text-[#6A635A]">
                    {item.color.name} · Tam. {item.size} · Qtd. {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-medium tabular-nums">
                  {formatBRL(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-4 border-t border-[#E5DDD0] text-sm tabular-nums">
            <div className="flex justify-between text-[#5A544C]">
              <span>Subtotal</span>
              <span>{formatBRL(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#5A544C]">
              <span>Frete estimado</span>
              <span>{shippingCost === 0 ? 'Grátis' : formatBRL(shippingCost)}</span>
            </div>
            <div className="flex justify-between text-lg font-semibold text-[#111111] pt-3 border-t border-[#E5DDD0]">
              <span>Total</span>
              <span>{formatBRL(total)}</span>
            </div>
          </div>

          {error && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 p-3">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.18em] hover:bg-[#2A2825] transition-colors disabled:opacity-50 min-h-[48px]"
          >
            {submitting ? 'Registrando Pedido...' : 'Registrar Pedido de Teste'}
          </button>

          <p className="text-[11px] text-[#78726A] text-center leading-relaxed">
            Ao confirmar, um pedido demonstrativo será salvo no banco de dados para validação de estoque, rastreamento e painel administrativo.
          </p>
        </aside>
      </form>
    </main>
  );
}
