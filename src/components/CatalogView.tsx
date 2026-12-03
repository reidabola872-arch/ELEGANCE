import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { Category, GenderSegment, Product } from '../types/store';
import { ProductCard } from './ProductCard';

interface CatalogViewProps {
  products: Product[];
  categories: Category[];
  favorites: number[];
  onToggleFavorite: (id: number) => void;
  onOpenProduct: (slug: string) => void;
  initialGender?: GenderSegment;
  initialCategorySlug?: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
}

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'launch';

export function CatalogView({
  products,
  categories,
  favorites,
  onToggleFavorite,
  onOpenProduct,
  initialGender,
  initialCategorySlug,
  searchQuery,
  onSearchChange,
}: CatalogViewProps) {
  const [selectedGender, setSelectedGender] = useState<'Todos' | GenderSegment>(
    initialGender ?? 'Todos'
  );
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>(
    initialCategorySlug ?? ''
  );
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Sync if parent route prop changes
  const activeGender = initialGender ?? selectedGender;

  const visibleCategories = useMemo(() => {
    if (activeGender === 'Todos') return categories;
    return categories.filter((c) => c.gender === activeGender);
  }, [categories, activeGender]);

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => p.sizes.forEach((s) => set.add(s)));
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (activeGender !== 'Todos' && p.gender !== activeGender) return false;
      if (selectedCategorySlug && p.categorySlug !== selectedCategorySlug) return false;
      if (selectedSize && !p.sizes.includes(selectedSize)) return false;
      if (maxPrice > 0 && p.price > maxPrice) return false;
      if (q) {
        const hay = `${p.name} ${p.subtitle} ${p.description} ${p.categoryName} ${p.gender} ${p.sku}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'launch') return Number(b.isLaunch) - Number(a.isLaunch);
      return Number(b.isFeatured) - Number(a.isFeatured);
    });
  }, [products, activeGender, selectedCategorySlug, selectedSize, maxPrice, searchQuery, sortBy]);

  const clearFilters = () => {
    setSelectedGender('Todos');
    setSelectedCategorySlug('');
    setSelectedSize('');
    setMaxPrice(0);
    onSearchChange('');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="border-b border-[#E5DDD0] pb-8 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">
            Catálogo Demonstrativo · ÉLÉGANCE
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-normal text-[#111111]">
            {activeGender === 'Todos' ? 'Todas as Coleções' : `Coleção ${activeGender}`}
          </h1>
          <p className="mt-2 text-sm text-[#6A635A]">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'peça encontrada' : 'peças encontradas'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#78726A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filtrar por nome ou tecido..."
              aria-label="Pesquisar no catálogo"
              className="w-full bg-white border border-[#DED5C7] pl-9 pr-3 py-2 text-sm text-[#111111] focus:outline-none focus:border-[#111111] min-h-[40px]"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Ordenar peças"
            className="bg-white border border-[#DED5C7] px-3 py-2 text-sm text-[#111111] focus:outline-none focus:border-[#111111] min-h-[40px]"
          >
            <option value="featured">Destaques</option>
            <option value="launch">Lançamentos</option>
            <option value="price_asc">Menor Preço</option>
            <option value="price_desc">Maior Preço</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 border border-[#111111] text-xs font-medium uppercase tracking-wider min-h-[40px]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filtros</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 space-y-7 ${
            mobileFiltersOpen ? 'block bg-white p-5 border border-[#E5DDD0]' : 'hidden lg:block'
          }`}
        >
          {/* Gender */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#111111] mb-3">
              Segmento
            </h2>
            <div className="flex flex-wrap gap-2">
              {(['Todos', 'Masculino', 'Feminino'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setSelectedGender(g);
                    setSelectedCategorySlug('');
                  }}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors ${
                    activeGender === g
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#4A4742] border-[#DED5C7] hover:border-[#111111]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#111111] mb-3">
              Categorias
            </h2>
            <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => setSelectedCategorySlug('')}
                className={`w-full text-left px-2.5 py-1.5 text-sm transition-colors flex items-center justify-between ${
                  selectedCategorySlug === ''
                    ? 'bg-[#EFE8DD] text-[#111111] font-medium'
                    : 'text-[#5A544C] hover:text-[#111111]'
                }`}
              >
                <span>Todas as categorias</span>
                <span className="text-xs tabular-nums">{products.length}</span>
              </button>
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategorySlug(cat.slug)}
                  className={`w-full text-left px-2.5 py-1.5 text-sm transition-colors flex items-center justify-between ${
                    selectedCategorySlug === cat.slug
                      ? 'bg-[#EFE8DD] text-[#111111] font-medium'
                      : 'text-[#5A544C] hover:text-[#111111]'
                  }`}
                >
                  <span>
                    {activeGender === 'Todos' ? `${cat.gender} · ${cat.name}` : cat.name}
                  </span>
                  <span className="text-xs tabular-nums text-[#8A837A]">
                    {cat.productCount ?? 0}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Size */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#111111] mb-3">
              Tamanho
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {availableSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize((prev) => (prev === size ? '' : size))}
                  className={`px-2.5 py-1.5 text-xs border transition-colors ${
                    selectedSize === size
                      ? 'bg-[#111111] text-white border-[#111111]'
                      : 'bg-white text-[#4A4742] border-[#DED5C7] hover:border-[#111111]'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Price */}
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#111111] mb-3">
              Faixa de Preço
            </h2>
            <div className="space-y-1.5">
              {[
                { label: 'Todos os valores', value: 0 },
                { label: 'Até R$ 350', value: 350 },
                { label: 'Até R$ 600', value: 600 },
                { label: 'Até R$ 950', value: 950 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMaxPrice(opt.value)}
                  className={`w-full text-left px-2.5 py-1.5 text-sm transition-colors ${
                    maxPrice === opt.value
                      ? 'bg-[#EFE8DD] text-[#111111] font-medium'
                      : 'text-[#5A544C] hover:text-[#111111]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {(selectedCategorySlug || selectedSize || maxPrice > 0 || searchQuery) && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6D3F] hover:text-[#111111]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Limpar todos os filtros</span>
            </button>
          )}
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#E5DDD0] p-12 text-center">
              <p className="font-display text-2xl text-[#111111]">
                Nenhuma peça encontrada com esses filtros.
              </p>
              <p className="mt-2 text-sm text-[#6A635A]">
                Ajuste a categoria, tamanho ou faixa de preço para explorar o catálogo completo.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 px-6 py-2.5 bg-[#111111] text-white text-xs font-medium uppercase tracking-wider"
              >
                Limpar Filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isFavorite={favorites.includes(product.id)}
                  onToggleFavorite={onToggleFavorite}
                  onOpenProduct={onOpenProduct}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
