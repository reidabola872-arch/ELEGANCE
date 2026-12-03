import type { AppRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#111111] text-[#EAE4DA] border-t border-[#282521]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3">
          <p className="font-display text-2xl tracking-[0.22em] text-white">ÉLÉGANCE</p>
          <p className="text-sm text-[#C5B9A5]">Elegância que acompanha você.</p>
          <p className="text-xs text-[#8E867B] leading-relaxed">
            Moda masculina e feminina com curadoria de alfaiataria, tecidos naturais e fornecedores nacionais selecionados.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="text-xs uppercase tracking-[0.18em] text-[#B08D57] mb-3">Coleções</p>
          <div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'catalog', gender: 'Masculino' })}
              className="text-[#D6CFC4] hover:text-white transition-colors"
            >
              Moda Masculina
            </button>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'catalog', gender: 'Feminino' })}
              className="text-[#D6CFC4] hover:text-white transition-colors"
            >
              Moda Feminina
            </button>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'catalog' })}
              className="text-[#D6CFC4] hover:text-white transition-colors"
            >
              Catálogo Completo
            </button>
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="text-xs uppercase tracking-[0.18em] text-[#B08D57] mb-3">Atendimento</p>
          <div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'track' })}
              className="text-[#D6CFC4] hover:text-white transition-colors"
            >
              Rastrear Pedido
            </button>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'policies' })}
              className="text-[#D6CFC4] hover:text-white transition-colors"
            >
              Entregas, Trocas e Devoluções
            </button>
          </div>
          <div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'account' })}
              className="text-[#D6CFC4] hover:text-white transition-colors"
            >
              Minha Conta &amp; Pedidos
            </button>
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="text-xs uppercase tracking-[0.18em] text-[#B08D57] mb-3">Gestão &amp; Transparência</p>
          <div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin' })}
              className="text-[#D6CFC4] hover:text-white transition-colors"
            >
              Painel do Proprietário (Admin)
            </button>
          </div>
          <p className="text-xs text-[#8E867B] leading-relaxed pt-1">
            Pagamentos em ambiente de teste (Pix, Crédito e Débito). Peças demonstrativas sinalizadas.
          </p>
        </div>
      </div>

      <div className="border-t border-[#24211D] py-5 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8E867B]">
        <p>© {new Date().getFullYear()} ÉLÉGANCE. Todos os direitos reservados.</p>
        <p>Elegância que acompanha você.</p>
      </div>
    </footer>
  );
}
