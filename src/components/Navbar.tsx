import { useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';

export type AppRoute =
  | { page: 'home' }
  | { page: 'catalog'; gender?: 'Masculino' | 'Feminino'; categorySlug?: string }
  | { page: 'product'; slug: string }
  | { page: 'checkout' }
  | { page: 'account' }
  | { page: 'track' }
  | { page: 'admin' }
  | { page: 'policies' };

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  cartCount: number;
  favoritesCount: number;
  onOpenCart: () => void;
  searchQuery: string;
  onSearchSubmit: (query: string) => void;
  isCustomerLoggedIn: boolean;
}

export function Navbar({
  currentRoute,
  onNavigate,
  cartCount,
  favoritesCount,
  onOpenCart,
  searchQuery,
  onSearchSubmit,
  isCustomerLoggedIn,
}: NavbarProps) {
  const [bannerVisible, setBannerVisible] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(localSearch.trim());
    setSearchOpen(false);
    setMobileMenuOpen(false);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm tracking-wide transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
      active
        ? 'text-[#111111] border-[#B08D57] font-medium'
        : 'text-[#4A4742] border-transparent hover:text-[#111111] hover:border-[#D6C7B2]'
    }`;

  return (
    <div className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-[#E5DDD0]">
      {bannerVisible && (
        <div className="bg-[#111111] text-[#F1ECE3] h-8 px-4 flex items-center justify-center relative text-xs tracking-wide">
          <p className="truncate pr-8 text-center">
            Catálogo Demonstrativo · Ambiente de Teste (Sandbox) · Frete padrão grátis acima de R$ 599
          </p>
          <button
            type="button"
            onClick={() => setBannerVisible(false)}
            aria-label="Fechar aviso"
            className="absolute right-3 p-1 text-[#C5B9A5] hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand wordmark + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            className="lg:hidden p-2 -ml-2 text-[#111111] min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'home' });
            }}
            className="font-display text-2xl sm:text-[26px] font-semibold tracking-[0.22em] text-[#111111] whitespace-nowrap shrink-0"
          >
            ÉLÉGANCE
          </a>
        </div>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Navegação principal">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'home' });
            }}
            className={navLinkClass(currentRoute.page === 'home')}
          >
            Início
          </a>
          <a
            href="/masculino"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'catalog', gender: 'Masculino' });
            }}
            className={navLinkClass(
              currentRoute.page === 'catalog' && currentRoute.gender === 'Masculino'
            )}
          >
            Masculino
          </a>
          <a
            href="/feminino"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'catalog', gender: 'Feminino' });
            }}
            className={navLinkClass(
              currentRoute.page === 'catalog' && currentRoute.gender === 'Feminino'
            )}
          >
            Feminino
          </a>
          <a
            href="/catalogo"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'catalog' });
            }}
            className={navLinkClass(currentRoute.page === 'catalog' && !currentRoute.gender)}
          >
            Catálogo
          </a>
          <a
            href="/rastrear"
            onClick={(e) => {
              e.preventDefault();
              onNavigate({ page: 'track' });
            }}
            className={navLinkClass(currentRoute.page === 'track')}
          >
            Rastrear
          </a>
        </nav>

        {/* Zone 3: Storefront utility actions & primary Bag CTA */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Pesquisar produtos"
            className="p-2 text-[#222222] hover:text-[#B08D57] transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'account' })}
            aria-label={`Favoritos (${favoritesCount})`}
            className="hidden sm:flex relative p-2 text-[#222222] hover:text-[#B08D57] transition-colors min-w-[40px] min-h-[40px] items-center justify-center"
          >
            <Heart className="w-[18px] h-[18px]" />
            {favoritesCount > 0 && (
              <span className="absolute top-1.5 right-1 text-[10px] font-semibold tabular-nums bg-[#B08D57] text-white w-4 h-4 rounded-full flex items-center justify-center">
                {favoritesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate({ page: 'account' })}
            aria-label={isCustomerLoggedIn ? 'Minha conta' : 'Entrar ou cadastrar'}
            className="hidden sm:flex p-2 text-[#222222] hover:text-[#B08D57] transition-colors min-w-[40px] min-h-[40px] items-center justify-center"
          >
            <User className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="ml-1 inline-flex items-center gap-2 px-3.5 py-2 bg-[#111111] text-[#FAF8F5] text-xs font-medium tracking-wider uppercase hover:bg-[#2A2825] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Sacola</span>
            <span className="tabular-nums text-[#E5D5C0]">({cartCount})</span>
          </button>
        </div>
      </header>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E5DDD0] bg-[#FAF8F5]">
          <form
            onSubmit={handleSearch}
            className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3"
          >
            <Search className="w-4 h-4 text-[#78726A] shrink-0" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Buscar camisas, vestidos, alfaiataria, bolsas..."
              autoFocus
              className="flex-1 bg-transparent text-sm text-[#111111] placeholder:text-[#8A837A] focus:outline-none py-1.5"
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#111111] text-white text-xs tracking-wider uppercase hover:bg-[#2A2825] transition-colors whitespace-nowrap"
            >
              Buscar
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Fechar busca"
              className="p-1.5 text-[#78726A] hover:text-[#111111]"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E5DDD0] bg-[#FAF8F5] px-4 py-5 space-y-4">
          <form onSubmit={handleSearch} className="flex items-center gap-2 border border-[#D8CFC2] bg-white px-3 py-2">
            <Search className="w-4 h-4 text-[#78726A] shrink-0" />
            <input
              type="search"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Pesquisar peças..."
              className="flex-1 text-sm bg-transparent focus:outline-none"
            />
            <button type="submit" className="text-xs font-medium uppercase tracking-wider text-[#111111]">
              Ir
            </button>
          </form>

          <nav className="flex flex-col space-y-1">
            {[
              { label: 'Início', route: { page: 'home' } as AppRoute },
              { label: 'Coleção Masculina', route: { page: 'catalog', gender: 'Masculino' } as AppRoute },
              { label: 'Coleção Feminina', route: { page: 'catalog', gender: 'Feminino' } as AppRoute },
              { label: 'Catálogo Completo', route: { page: 'catalog' } as AppRoute },
              { label: `Minha Conta & Favoritos (${favoritesCount})`, route: { page: 'account' } as AppRoute },
              { label: 'Rastrear Pedido', route: { page: 'track' } as AppRoute },
              { label: 'Trocas e Políticas', route: { page: 'policies' } as AppRoute },
              { label: 'Painel Administrativo', route: { page: 'admin' } as AppRoute },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onNavigate(item.route);
                  setMobileMenuOpen(false);
                }}
                className="text-left py-2.5 px-2 text-sm text-[#222222] hover:bg-[#F1ECE3] transition-colors border-b border-[#EFE8DD]"
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
