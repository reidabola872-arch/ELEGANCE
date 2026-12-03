import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem } from '../types/store';
import { formatBRL } from '../lib/format';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQuantity: (index: number, delta: number) => void;
  onRemoveItem: (index: number) => void;
  onProceedToCheckout: () => void;
  onExploreCatalog: () => void;
}

export function CartDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  onExploreCatalog,
}: CartDrawerProps) {
  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const freeShippingThreshold = 599;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Sacola de compras">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[1px]" onClick={onClose} />

      <div className="relative z-10 w-full max-w-md bg-[#FAF8F5] h-full flex flex-col border-l border-[#DED5C7] shadow-2xl">
        <div className="px-6 py-5 border-b border-[#E5DDD0] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-[#111111]" />
            <h2 className="font-display text-2xl font-normal text-[#111111]">Sua Sacola</h2>
            <span className="text-xs text-[#6A635A] tabular-nums">
              ({items.reduce((acc, i) => acc + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar sacola"
            className="p-2 text-[#5A544C] hover:text-[#111111]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free shipping progress */}
        <div className="px-6 py-3 bg-[#F1ECE3] border-b border-[#E5DDD0] text-xs text-[#4A4742]">
          {remainingForFreeShipping > 0 ? (
            <p className="tabular-nums">
              Faltam <strong>{formatBRL(remainingForFreeShipping)}</strong> para frete padrão gratuito (pedidos acima de {formatBRL(freeShippingThreshold)}).
            </p>
          ) : (
            <p className="text-[#111111] font-medium">
              Frete padrão nacional gratuito liberado para este pedido.
            </p>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="font-display text-2xl text-[#111111]">Sua sacola está vazia.</p>
              <p className="text-sm text-[#6A635A]">
                Explore nossas peças masculinas e femininas de alfaiataria, linho e seda.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onExploreCatalog();
                }}
                className="px-6 py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.16em]"
              >
                Explorar Coleção
              </button>
            </div>
          ) : (
            items.map((item, idx) => (
              <div
                key={`${item.productId}-${item.color.name}-${item.size}`}
                className="flex gap-4 pb-5 border-b border-[#E5DDD0]"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-24 object-cover bg-[#F1ECE3] border border-[#E5DDD0] shrink-0"
                />

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-medium text-[#111111] leading-snug truncate">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(idx)}
                        aria-label={`Remover ${item.name}`}
                        className="text-[#8A837A] hover:text-red-700 p-1 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-[#6A635A]">
                      {item.color.name} · Tam. {item.size}
                    </p>
                    {item.isDemo && (
                      <p className="mt-0.5 text-[11px] text-[#8C6D3F]">Peça Demonstrativa</p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#D8CFC2] bg-white">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(idx, -1)}
                        aria-label="Diminuir quantidade"
                        className="w-8 h-8 flex items-center justify-center text-[#111111] hover:bg-[#F1ECE3]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(idx, 1)}
                        disabled={item.quantity >= item.maxStock}
                        aria-label="Aumentar quantidade"
                        className="w-8 h-8 flex items-center justify-center text-[#111111] hover:bg-[#F1ECE3] disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-semibold text-[#111111] tabular-nums">
                      {formatBRL(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E5DDD0] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5A544C]">Subtotal</span>
              <span className="text-lg font-semibold text-[#111111] tabular-nums">
                {formatBRL(subtotal)}
              </span>
            </div>
            <p className="text-[11px] text-[#78726A]">
              Frete e forma de pagamento (Pix, Crédito ou Débito em ambiente de teste) calculados no checkout.
            </p>
            <button
              type="button"
              onClick={onProceedToCheckout}
              className="w-full py-3.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.18em] hover:bg-[#2A2825] transition-colors min-h-[48px]"
            >
              Finalizar Pedido
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
