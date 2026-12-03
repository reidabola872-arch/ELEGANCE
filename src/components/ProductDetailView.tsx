import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Heart, MessageCircle, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import type { Product, ProductColor } from '../types/store';
import { buildWhatsAppLink, formatBRL, formatZip } from '../lib/format';
import { ProductCard } from './ProductCard';

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  isFavorite: boolean;
  onToggleFavorite: (id: number) => void;
  onAddToCart: (product: Product, color: ProductColor, size: string) => void;
  onBack: () => void;
  onOpenProduct: (slug: string) => void;
}

export function ProductDetailView({
  product,
  relatedProducts,
  isFavorite,
  onToggleFavorite,
  onAddToCart,
  onBack,
  onOpenProduct,
}: ProductDetailViewProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState<ProductColor>(
    product.colors[0] ?? { name: 'Padrão', hex: '#141414' }
  );
  const firstAvailableSize =
    product.sizes.find((s) => (product.stockBySize[s] ?? 0) > 0) ?? product.sizes[0] ?? 'M';
  const [selectedSize, setSelectedSize] = useState<string>(firstAvailableSize);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const [cepInput, setCepInput] = useState('');
  const [shippingQuote, setShippingQuote] = useState<{
    region: string;
    standardCost: number;
    standardDays: string;
    expressCost: number;
    expressDays: string;
  } | null>(null);
  const [cepError, setCepError] = useState('');

  useEffect(() => {
    setActiveImage(0);
    setSelectedColor(product.colors[0] ?? { name: 'Padrão', hex: '#141414' });
    const nextSize =
      product.sizes.find((s) => (product.stockBySize[s] ?? 0) > 0) ?? product.sizes[0] ?? 'M';
    setSelectedSize(nextSize);
    setAddedFeedback(false);
  }, [product]);

  // Dynamic Schema.org Product JSON-LD
  useEffect(() => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'product-jsonld';
    script.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      sku: product.sku,
      description: product.description,
      category: `${product.gender} > ${product.categoryName}`,
      brand: { '@type': 'Brand', name: 'ÉLÉGANCE' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'BRL',
        price: product.price.toFixed(2),
        availability:
          product.totalStock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
    });
    const prev = document.getElementById('product-jsonld');
    if (prev) prev.remove();
    document.head.appendChild(script);
    return () => {
      script.remove();
    };
  }, [product]);

  const sizeStock = product.stockBySize[selectedSize] ?? 0;

  const handleAdd = () => {
    if (sizeStock <= 0) return;
    onAddToCart(product, selectedColor, selectedSize);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 2200);
  };

  const handleQuoteShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    setCepError('');
    try {
      const res = await fetch('/api/shipping/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zip: cepInput, subtotal: product.price }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCepError(data.error || 'CEP inválido.');
        setShippingQuote(null);
        return;
      }
      setShippingQuote(data);
    } catch {
      setCepError('Não foi possível consultar o frete.');
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-24 sm:pb-14">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#5A544C] hover:text-[#111111] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Voltar ao catálogo</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Sticky Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/5] w-full overflow-hidden bg-[#F1ECE3] border border-[#E5DDD0]">
            <img
              src={product.images[activeImage] || product.images[0]}
              alt={`${product.name} — vista ${activeImage + 1}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`aspect-square overflow-hidden border transition-opacity ${
                    activeImage === idx
                      ? 'border-[#111111] opacity-100'
                      : 'border-[#E5DDD0] opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.name} miniatura ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6 bg-white border border-[#E5DDD0] p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs uppercase tracking-wider text-[#8C6D3F]">
              {product.isDemo && <span>Peça Demonstrativa</span>}
              {product.isDemo && <span aria-hidden="true">·</span>}
              <span>{product.gender}</span>
              <span aria-hidden="true">·</span>
              <span>{product.categoryName}</span>
            </div>

            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-normal text-[#111111] leading-tight">
              {product.name}
            </h1>
            <p className="mt-1.5 text-sm text-[#6A635A]">{product.subtitle}</p>
            <p className="mt-2 text-xs text-[#8A837A] tabular-nums">Ref. {product.sku}</p>
          </div>

          <div className="py-4 border-y border-[#F1ECE3]">
            <div className="text-2xl sm:text-3xl font-semibold text-[#111111] tabular-nums">
              {formatBRL(product.price)}
            </div>
            <p className="mt-1 text-xs text-[#6A635A] tabular-nums">
              Pix no checkout sandbox · ou até 6x de {formatBRL(product.price / 6)} sem juros (simulação)
            </p>
            {product.isDemo && (
              <p className="mt-2 text-xs text-[#8C6D3F] bg-[#FAF8F5] border border-[#E5DDD0] px-3 py-2">
                Item demonstrativo para visualização e pedidos em ambiente de teste. Nenhuma cobrança real será efetuada.
              </p>
            )}
          </div>

          {/* Color Selection */}
          <div>
            <div className="flex items-center justify-between text-xs uppercase tracking-wider mb-2.5">
              <span className="text-[#5A544C] font-medium">Cor selecionada</span>
              <span className="text-[#111111] font-semibold">{selectedColor.name}</span>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {product.colors.map((color) => {
                const active = selectedColor.name === color.name;
                return (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    title={color.name}
                    aria-label={`Cor ${color.name}`}
                    className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-transform ${
                      active ? 'border-[#111111] scale-105' : 'border-[#DED5C7]'
                    }`}
                  >
                    <span
                      className="w-6 h-6 rounded-full border border-black/10"
                      style={{ backgroundColor: color.hex }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Size Selection */}
          <div>
            <div className="flex items-center justify-between text-xs uppercase tracking-wider mb-2.5">
              <span className="text-[#5A544C] font-medium">Tamanho</span>
              <span className="text-[#6A635A] tabular-nums">
                {sizeStock > 0 ? `${sizeStock} unidades disponíveis` : 'Indisponível'}
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
              {product.sizes.map((size) => {
                const stock = product.stockBySize[size] ?? 0;
                const active = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    disabled={stock <= 0}
                    onClick={() => setSelectedSize(size)}
                    className={`py-2.5 px-2 text-xs font-medium border transition-colors min-h-[42px] ${
                      stock <= 0
                        ? 'bg-[#F6F4F0] text-[#B5AEA4] border-[#EAE4DB] line-through cursor-not-allowed'
                        : active
                          ? 'bg-[#111111] text-white border-[#111111]'
                          : 'bg-white text-[#111111] border-[#D8CFC2] hover:border-[#111111]'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              disabled={sizeStock <= 0}
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.18em] hover:bg-[#2A2825] transition-colors disabled:opacity-40 min-h-[48px]"
            >
              {addedFeedback ? (
                <>
                  <Check className="w-4 h-4 text-[#E5D5C0]" />
                  <span>Adicionado à Sacola</span>
                </>
              ) : (
                <span>{sizeStock > 0 ? 'Adicionar à Sacola' : 'Tamanho Esgotado'}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(product.id)}
              aria-label={isFavorite ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
              className="w-12 h-12 border border-[#111111] flex items-center justify-center text-[#111111] hover:bg-[#FAF8F5] transition-colors shrink-0"
            >
              <Heart className={`w-5 h-5 ${isFavorite ? 'fill-[#B08D57] text-[#B08D57]' : ''}`} />
            </button>
          </div>

          {/* Shipping Quote */}
          <div className="pt-4 border-t border-[#F1ECE3]">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#8C6D3F]" />
              <span>Simular Prazo e Frete Nacional</span>
            </p>
            <p className="mt-1 text-xs text-[#6A635A] tabular-nums">
              Preparação estimada pelo fornecedor: {product.supplierLeadTimeDays} dias úteis.
            </p>
            <form onSubmit={handleQuoteShipping} className="mt-3 flex gap-2">
              <input
                type="text"
                value={cepInput}
                onChange={(e) => setCepInput(formatZip(e.target.value))}
                placeholder="00000-000"
                aria-label="CEP para cálculo de frete"
                className="flex-1 border border-[#D8CFC2] px-3 py-2 text-sm tabular-nums focus:outline-none focus:border-[#111111]"
              />
              <button
                type="submit"
                className="px-4 py-2 border border-[#111111] text-xs font-medium uppercase tracking-wider hover:bg-[#111111] hover:text-white transition-colors"
              >
                Calcular
              </button>
            </form>
            {cepError && <p className="mt-2 text-xs text-red-700">{cepError}</p>}
            {shippingQuote && (
              <div className="mt-3 bg-[#FAF8F5] border border-[#E5DDD0] p-3 text-xs space-y-1.5 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#5A544C]">
                    Padrão ({shippingQuote.region} · {shippingQuote.standardDays})
                  </span>
                  <span className="font-semibold text-[#111111]">
                    {shippingQuote.standardCost === 0
                      ? 'Grátis'
                      : formatBRL(shippingQuote.standardCost)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5A544C]">
                    Expresso ({shippingQuote.expressDays})
                  </span>
                  <span className="font-semibold text-[#111111]">
                    {formatBRL(shippingQuote.expressCost)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Description & Policies */}
          <div className="pt-4 border-t border-[#F1ECE3] space-y-4 text-sm text-[#4A4742]">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-1.5">
                Detalhes da Peça
              </h2>
              <p className="leading-relaxed">{product.description}</p>
              {product.fabricDetails && (
                <p className="mt-2 text-xs text-[#6A635A] font-medium">{product.fabricDetails}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-2 text-xs text-[#5A544C]">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#8C6D3F] shrink-0" />
                <span>Troca gratuita de tamanho em até 30 dias após o recebimento.</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#8C6D3F] shrink-0" />
                <span>Garantia de devolução integral em até 7 dias (Código de Defesa do Consumidor).</span>
              </div>
              <a
                href={buildWhatsAppLink(
                  `Olá! Tenho interesse na peça "${product.name}" (Ref. ${product.sku}) da ÉLÉGANCE.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#8C6D3F] font-medium hover:text-[#111111] pt-1"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Tirar dúvidas de medidas pelo WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E5DDD0]">
          <h2 className="font-display text-2xl sm:text-3xl font-normal text-[#111111] mb-8">
            Combine com outras peças {product.gender === 'Masculino' ? 'masculinas' : 'femininas'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.slice(0, 3).map((rel) => (
              <ProductCard
                key={rel.id}
                product={rel}
                isFavorite={false}
                onToggleFavorite={onToggleFavorite}
                onOpenProduct={onOpenProduct}
              />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Sticky Bottom Buy Bar (<= 64px) */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-[#E5DDD0] px-4 py-2.5 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-[#6A635A] truncate max-w-[140px]">{product.name}</p>
          <p className="text-sm font-semibold text-[#111111] tabular-nums">{formatBRL(product.price)}</p>
        </div>
        <button
          type="button"
          disabled={sizeStock <= 0}
          onClick={handleAdd}
          className="px-5 py-2.5 bg-[#111111] text-white text-xs font-semibold uppercase tracking-wider disabled:opacity-40"
        >
          {addedFeedback ? 'Adicionado!' : 'Adicionar'}
        </button>
      </div>
    </main>
  );
}
