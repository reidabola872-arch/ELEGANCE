import { useState } from 'react';
import { ArrowRight, Check, MessageCircle, ShieldCheck, Truck } from 'lucide-react';
import type { Product } from '../types/store';
import type { AppRoute } from './Navbar';
import { ProductCard } from './ProductCard';
import { buildWhatsAppLink } from '../lib/format';

interface HomeViewProps {
  products: Product[];
  favorites: number[];
  onToggleFavorite: (id: number) => void;
  onNavigate: (route: AppRoute) => void;
}

type ShowcaseTab = 'featured' | 'launch' | 'seasonal';

export function HomeView({
  products,
  favorites,
  onToggleFavorite,
  onNavigate,
}: HomeViewProps) {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('featured');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [newsletterMessage, setNewsletterMessage] = useState('');

  const showcaseProducts = products
    .filter((p) => {
      if (activeTab === 'launch') return p.isLaunch;
      if (activeTab === 'seasonal') return p.isSeasonal;
      return p.isFeatured;
    })
    .slice(0, 6);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterStatus('loading');
    setNewsletterMessage('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNewsletterStatus('error');
        setNewsletterMessage(data.error || 'Erro ao registrar e-mail.');
        return;
      }
      setNewsletterStatus('success');
      setNewsletterMessage(data.message || 'Inscrição realizada com sucesso.');
      setNewsletterEmail('');
    } catch {
      setNewsletterStatus('error');
      setNewsletterMessage('Falha de conexão. Tente novamente.');
    }
  };

  return (
    <main>
      {/* 1. HERO CAMPAIGN */}
      <section className="relative bg-[#111111] text-[#FAF8F5] overflow-hidden">
        <div className="relative min-h-[540px] lg:min-h-[640px] flex items-end">
          <img
            src="/src/assets/images/hero_elegance_campaign_1796334257108.jpg"
            alt="Campanha ÉLÉGANCE — Moda Masculina e Feminina"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/15"
            aria-hidden="true"
          />

          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.24em] text-[#E5D5C0] mb-3">
                Coleção Atelier 2026 · Catálogo Demonstrativo
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight leading-[1.08] text-white text-balance">
                Elegância que acompanha você.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#EAE4DA] leading-relaxed max-w-xl">
                Alfaiataria contemporânea, linho puro e seda fluida para compor um guarda-roupa masculino e feminino atemporal, com fornecedores nacionais selecionados.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'catalog' })}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#FAF8F5] text-[#111111] text-xs font-semibold tracking-[0.18em] uppercase hover:bg-[#E5D5C0] transition-colors min-h-[44px]"
                >
                  <span>EXPLORAR COLEÇÃO</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'catalog', gender: 'Feminino' })}
                  className="px-6 py-3.5 border border-white/40 text-white text-xs font-medium tracking-[0.16em] uppercase hover:bg-white/10 transition-colors min-h-[44px]"
                >
                  Moda Feminina
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'catalog', gender: 'Masculino' })}
                  className="px-6 py-3.5 border border-white/40 text-white text-xs font-medium tracking-[0.16em] uppercase hover:bg-white/10 transition-colors min-h-[44px]"
                >
                  Moda Masculina
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. COLEÇÃO MASCULINA & FEMININA (Editorial Split) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">Universos ÉLÉGANCE</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-normal text-[#111111]">
              Curadoria Masculina &amp; Feminina
            </h2>
          </div>
          <p className="text-sm text-[#6A635A] max-w-md">
            Peças demonstrativas selecionadas para apresentar cortes limpos, tecidos naturais e proporções equilibradas.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 items-stretch">
          {/* Masculino Card */}
          <div className="group relative aspect-[4/5] sm:aspect-[16/11] lg:aspect-[4/5] overflow-hidden bg-[#181818]">
            <img
              src="/src/assets/images/editorial_mens_tailoring_1796334257333.jpg"
              alt="Coleção Masculina ÉLÉGANCE"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 text-white">
              <p className="text-xs uppercase tracking-[0.2em] text-[#E5D5C0]">
                Camisas · Alfaiataria · Jaquetas · Acessórios
              </p>
              <h3 className="mt-1.5 font-display text-3xl font-normal">Coleção Masculina</h3>
              <p className="mt-2 text-sm text-[#E5E0D8] max-w-md">
                Linho europeu, algodão Pima e lã fria em modelagens precisas do P ao GG.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'catalog', gender: 'Masculino' })}
                className="mt-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-white border-b border-[#B08D57] pb-1 hover:text-[#E5D5C0] transition-colors"
              >
                <span>Ver Coleção Masculina</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Feminino Card */}
          <div className="group relative aspect-[4/5] sm:aspect-[16/11] lg:aspect-[4/5] overflow-hidden bg-[#181818]">
            <img
              src="/src/assets/images/editorial_womens_silk_1796334257430.jpg"
              alt="Coleção Feminina ÉLÉGANCE"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 text-white">
              <p className="text-xs uppercase tracking-[0.2em] text-[#E5D5C0]">
                Vestidos · Blusas · Conjuntos · Saias · Bolsas
              </p>
              <h3 className="mt-1.5 font-display text-3xl font-normal">Coleção Feminina</h3>
              <p className="mt-2 text-sm text-[#E5E0D8] max-w-md">
                Cetim champagne, conjuntos em linho estruturado e couro legítimo em tons neutros.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'catalog', gender: 'Feminino' })}
                className="mt-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-white border-b border-[#B08D57] pb-1 hover:text-[#E5D5C0] transition-colors"
              >
                <span>Ver Coleção Feminina</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. VITRINE CURADORIA (Mais Vendidos / Lançamentos / Seleção Sazonal) */}
      <section className="bg-[#F1ECE3]/65 border-y border-[#E5DDD0] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">
                Seleção Demonstrativa
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-normal text-[#111111]">
                Peças em Destaque
              </h2>
            </div>

            <div className="inline-flex items-center bg-white border border-[#DED5C7] p-1 self-start">
              {[
                { id: 'featured' as ShowcaseTab, label: 'Mais Procurados' },
                { id: 'launch' as ShowcaseTab, label: 'Lançamentos' },
                { id: 'seasonal' as ShowcaseTab, label: 'Curadoria Sazonal' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-[#111111] text-white'
                      : 'text-[#5A544C] hover:text-[#111111]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {showcaseProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isFavorite={favorites.includes(product.id)}
                onToggleFavorite={onToggleFavorite}
                onOpenProduct={(slug) => onNavigate({ page: 'product', slug })}
              />
            ))}
          </div>

          <div className="mt-12 text-center">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'catalog' })}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 border border-[#111111] text-[#111111] text-xs font-semibold uppercase tracking-[0.18em] hover:bg-[#111111] hover:text-white transition-colors min-h-[44px]"
            >
              <span>Ver Todas as 14 Categorias</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. CONFIANÇA, AVALIAÇÕES TRANSPARENTES & NEWSLETTER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-14 border-b border-[#E5DDD0]">
          <div className="flex items-start gap-4">
            <Truck className="w-5 h-5 text-[#8C6D3F] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-sans text-sm font-semibold text-[#111111] uppercase tracking-wider">
                Fornecedores Nacionais
              </h3>
              <p className="mt-1.5 text-sm text-[#5A544C] leading-relaxed">
                Envio direto de ateliês e confecções brasileiras selecionadas, com código de rastreamento atualizado no seu pedido.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <ShieldCheck className="w-5 h-5 text-[#8C6D3F] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-sans text-sm font-semibold text-[#111111] uppercase tracking-wider">
                Troca e Devolução em 30 Dias
              </h3>
              <p className="mt-1.5 text-sm text-[#5A544C] leading-relaxed">
                Primeira troca de tamanho sem custo adicional e direito de arrependimento em até 7 dias após o recebimento (CDC).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-4">
            <MessageCircle className="w-5 h-5 text-[#8C6D3F] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-sans text-sm font-semibold text-[#111111] uppercase tracking-wider">
                Atendimento Humano
              </h3>
              <p className="mt-1.5 text-sm text-[#5A544C] leading-relaxed">
                Consultoria de medidas e acompanhamento de pedidos diretamente pelo WhatsApp ou e-mail.
              </p>
              <a
                href={buildWhatsAppLink('Olá, gostaria de informações sobre a coleção ÉLÉGANCE.')}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-xs font-medium text-[#8C6D3F] underline underline-offset-4 hover:text-[#111111]"
              >
                Falar com consultoria
              </a>
            </div>
          </div>
        </div>

        <div className="pt-14 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="bg-white border border-[#E5DDD0] p-6 sm:p-8">
            <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">
              Transparência &amp; Avaliações
            </p>
            <h3 className="mt-2 font-display text-2xl font-normal text-[#111111]">
              Compromisso com Avaliações Reais
            </h3>
            <p className="mt-3 text-sm text-[#5A544C] leading-relaxed">
              Na ÉLÉGANCE, não publicamos depoimentos fictícios nem contadores artificiais. Assim que os primeiros pedidos oficiais forem entregues, esta seção exibirá exclusivamente avaliações verificadas de clientes reais.
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-xs text-[#6A635A]">
              <span>Pagamentos em modo teste (Sandbox)</span>
              <span aria-hidden="true">·</span>
              <span>Peças identificadas como demonstrativas</span>
            </div>
          </div>

          <div className="bg-[#111111] text-[#FAF8F5] p-6 sm:p-8">
            <p className="text-xs uppercase tracking-[0.2em] text-[#E5D5C0]">Newsletter Privée</p>
            <h3 className="mt-2 font-display text-2xl font-normal">
              Receba o lançamento oficial da coleção
            </h3>
            <p className="mt-2 text-sm text-[#D6CFC4]">
              Cadastre seu e-mail para ser avisado quando novas peças entrarem em operação comercial.
            </p>

            <form onSubmit={handleNewsletterSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="seu.email@exemplo.com"
                aria-label="Seu e-mail para newsletter"
                className="flex-1 bg-white/10 border border-white/20 px-4 py-3 text-sm text-white placeholder:text-[#A8A095] focus:outline-none focus:border-[#B08D57]"
              />
              <button
                type="submit"
                disabled={newsletterStatus === 'loading'}
                className="px-6 py-3 bg-[#E5D5C0] text-[#111111] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-white transition-colors whitespace-nowrap disabled:opacity-60 min-h-[44px]"
              >
                {newsletterStatus === 'loading' ? 'Enviando...' : 'Inscrever-se'}
              </button>
            </form>

            {newsletterMessage && (
              <p
                className={`mt-3 text-xs flex items-center gap-1.5 ${
                  newsletterStatus === 'success' ? 'text-[#E5D5C0]' : 'text-red-300'
                }`}
              >
                {newsletterStatus === 'success' && <Check className="w-3.5 h-3.5" />}
                <span>{newsletterMessage}</span>
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
