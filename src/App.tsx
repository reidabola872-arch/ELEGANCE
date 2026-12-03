import { useCallback, useEffect, useState } from 'react';
import type { CartItem, Category, CustomerProfile, Product, ProductColor } from './types/store';
import { Navbar, type AppRoute } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { CatalogView } from './components/CatalogView';
import { ProductDetailView } from './components/ProductDetailView';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutView } from './components/CheckoutView';
import { AccountView } from './components/AccountView';
import { TrackOrderView } from './components/TrackOrderView';
import { PoliciesView } from './components/PoliciesView';
import { AdminView } from './components/AdminView';
import { Footer } from './components/Footer';

function parsePathToRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/masculino') return { page: 'catalog', gender: 'Masculino' };
  if (clean === '/feminino') return { page: 'catalog', gender: 'Feminino' };
  if (clean === '/catalogo') return { page: 'catalog' };
  if (clean.startsWith('/produto/')) {
    return { page: 'product', slug: decodeURIComponent(clean.replace('/produto/', '')) };
  }
  if (clean === '/checkout') return { page: 'checkout' };
  if (clean === '/conta') return { page: 'account' };
  if (clean === '/rastrear') return { page: 'track' };
  if (clean === '/politicas') return { page: 'policies' };
  if (clean === '/admin') return { page: 'admin' };
  return { page: 'home' };
}

function routeToPath(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'catalog':
      if (route.gender === 'Masculino') return '/masculino';
      if (route.gender === 'Feminino') return '/feminino';
      return '/catalogo';
    case 'product':
      return `/produto/${encodeURIComponent(route.slug)}`;
    case 'checkout':
      return '/checkout';
    case 'account':
      return '/conta';
    case 'track':
      return '/rastrear';
    case 'policies':
      return '/politicas';
    case 'admin':
      return '/admin';
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => parsePathToRoute(window.location.pathname));
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);

  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);

  const loadCatalog = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog');
      const data = await res.json();
      if (Array.isArray(data.products)) setProducts(data.products);
      if (Array.isArray(data.categories)) setCategories(data.categories);
    } catch {
      // ignore transient error
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    const nextPath = routeToPath(nextRoute);
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSearchSubmit = (q: string) => {
    setSearchQuery(q);
    navigate({ page: 'catalog' });
  };

  const handleToggleFavorite = async (productId: number) => {
    const updated = favorites.includes(productId)
      ? favorites.filter((id) => id !== productId)
      : [...favorites, productId];
    setFavorites(updated);

    if (customerToken) {
      try {
        await fetch('/api/auth/favorites', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${customerToken}`,
          },
          body: JSON.stringify({ favorites: updated }),
        });
      } catch {
        // ignore
      }
    }
  };

  const handleAddToCart = (product: Product, color: ProductColor, size: string) => {
    const maxStock = product.stockBySize[size] ?? 0;
    if (maxStock <= 0) return;

    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.productId === product.id && i.color.name === color.name && i.size === size
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        const current = next[existingIdx];
        next[existingIdx] = {
          ...current,
          quantity: Math.min(maxStock, current.quantity + 1),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          categoryName: product.categoryName,
          gender: product.gender,
          image: product.images[0] || '',
          unitPrice: product.price,
          color,
          size,
          quantity: 1,
          maxStock,
          isDemo: product.isDemo,
        },
      ];
    });
    setCartOpen(true);
  };

  const handleUpdateCartQty = (index: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item, i) => {
          if (i !== index) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          return { ...item, quantity: Math.min(item.maxStock, nextQty) };
        })
        .filter((x): x is CartItem => x !== null)
    );
  };

  const handleRemoveCartItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCustomerAuthSuccess = (token: string, profile: CustomerProfile) => {
    setCustomerToken(token);
    setCustomer(profile);
    const mergedFavs = Array.from(new Set([...favorites, ...(profile.favorites || [])]));
    setFavorites(mergedFavs);
  };

  const handleCustomerLogout = () => {
    setCustomerToken(null);
    setCustomer(null);
  };

  const activeProduct =
    route.page === 'product' ? products.find((p) => p.slug === route.slug) ?? null : null;

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5] text-[#111111]">
      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        cartCount={cartCount}
        favoritesCount={favorites.length}
        onOpenCart={() => setCartOpen(true)}
        searchQuery={searchQuery}
        onSearchSubmit={handleSearchSubmit}
        isCustomerLoggedIn={Boolean(customer)}
      />

      <div className="flex-1">
        {loadingCatalog && route.page !== 'admin' ? (
          <div className="max-w-7xl mx-auto px-4 py-20 text-center text-sm text-[#6A635A]">
            Carregando coleção ÉLÉGANCE...
          </div>
        ) : (
          <>
            {route.page === 'home' && (
              <HomeView
                products={products}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                onNavigate={navigate}
              />
            )}

            {route.page === 'catalog' && (
              <CatalogView
                key={`${route.gender ?? 'all'}-${route.categorySlug ?? ''}`}
                products={products}
                categories={categories}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                onOpenProduct={(slug) => navigate({ page: 'product', slug })}
                initialGender={route.gender}
                initialCategorySlug={route.categorySlug}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
              />
            )}

            {route.page === 'product' && (
              activeProduct ? (
                <ProductDetailView
                  product={activeProduct}
                  relatedProducts={products.filter(
                    (p) => p.gender === activeProduct.gender && p.id !== activeProduct.id
                  )}
                  isFavorite={favorites.includes(activeProduct.id)}
                  onToggleFavorite={handleToggleFavorite}
                  onAddToCart={handleAddToCart}
                  onBack={() =>
                    navigate({ page: 'catalog', gender: activeProduct.gender })
                  }
                  onOpenProduct={(slug) => navigate({ page: 'product', slug })}
                />
              ) : (
                <main className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
                  <h1 className="font-display text-3xl">Peça não encontrada</h1>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'catalog' })}
                    className="px-6 py-3 bg-[#111111] text-white text-xs uppercase tracking-wider"
                  >
                    Voltar ao Catálogo
                  </button>
                </main>
              )
            )}

            {route.page === 'checkout' && (
              <CheckoutView
                items={cart}
                customer={customer}
                customerToken={customerToken}
                onOrderCreated={() => {
                  setCart([]);
                  loadCatalog();
                }}
                onBackToCatalog={() => navigate({ page: 'catalog' })}
                onTrackOrder={() => navigate({ page: 'track' })}
              />
            )}

            {route.page === 'account' && (
              <AccountView
                customer={customer}
                customerToken={customerToken}
                products={products}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                onAuthSuccess={handleCustomerAuthSuccess}
                onLogout={handleCustomerLogout}
                onOpenProduct={(slug) => navigate({ page: 'product', slug })}
              />
            )}

            {route.page === 'track' && <TrackOrderView />}

            {route.page === 'policies' && <PoliciesView />}

            {route.page === 'admin' && <AdminView onCatalogChanged={loadCatalog} />}
          </>
        )}
      </div>

      <Footer onNavigate={navigate} />

      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={() => {
          setCartOpen(false);
          navigate({ page: 'checkout' });
        }}
        onExploreCatalog={() => navigate({ page: 'catalog' })}
      />
    </div>
  );
}
