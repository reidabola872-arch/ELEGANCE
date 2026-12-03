import { useState } from 'react';
import { Heart } from 'lucide-react';
import type { Product } from '../types/store';
import { formatBRL } from '../lib/format';

interface ProductCardProps {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: (productId: number) => void;
  onOpenProduct: (slug: string) => void;
}

export function ProductCard({
  product,
  isFavorite,
  onToggleFavorite,
  onOpenProduct,
}: ProductCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const mainImage = product.images[0] || '';

  return (
    <article className="group flex flex-col bg-white border border-[#EAE2D6] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F1ECE3]">
        <a
          href={`/produto/${product.slug}`}
          onClick={(e) => {
            e.preventDefault();
            onOpenProduct(product.slug);
          }}
          className="block w-full h-full"
        >
          {!imageFailed && mainImage ? (
            <img
              src={mainImage}
              alt={`${product.name} — ${product.gender} ${product.categoryName}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F1ECE3] to-[#E5D5C0]">
              <span className="font-display text-2xl tracking-[0.2em] text-[#111111]">ÉLÉGANCE</span>
              <span className="mt-2 text-xs text-[#6A635A]">{product.name}</span>
            </div>
          )}
        </a>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product.id);
          }}
          aria-label={isFavorite ? `Remover ${product.name} dos favoritos` : `Favoritar ${product.name}`}
          className="absolute top-3 right-3 w-10 h-10 flex items-center justify-center bg-white/90 backdrop-blur-sm border border-[#E5DDD0] text-[#111111] hover:text-[#B08D57] transition-colors"
        >
          <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#B08D57] text-[#B08D57]' : ''}`} />
        </button>
      </div>

      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#78726A]">
            {product.isDemo && <span>Demonstrativo</span>}
            {product.isDemo && <span aria-hidden="true">·</span>}
            <span>{product.gender}</span>
            <span aria-hidden="true">·</span>
            <span>{product.categoryName}</span>
          </div>

          <h3 className="mt-1.5 font-sans text-base font-medium text-[#111111] leading-snug">
            <a
              href={`/produto/${product.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onOpenProduct(product.slug);
              }}
              className="hover:text-[#8C6D3F] transition-colors"
            >
              {product.name}
            </a>
          </h3>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-[#F1ECE3]">
          <span className="text-[15px] font-semibold text-[#111111] tabular-nums">
            {formatBRL(product.price)}
          </span>

          <div className="flex items-center gap-1.5" aria-label="Cores disponíveis">
            {product.colors.slice(0, 4).map((color) => (
              <span
                key={color.name}
                title={color.name}
                className="w-3 h-3 rounded-full border border-[#D4CBBF]"
                style={{ backgroundColor: color.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
