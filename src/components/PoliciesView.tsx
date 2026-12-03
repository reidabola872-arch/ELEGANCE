import { buildWhatsAppLink } from '../lib/format';

export function PoliciesView() {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="border-b border-[#E5DDD0] pb-6">
        <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D3F]">Transparência ÉLÉGANCE</p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-normal text-[#111111]">
          Entregas, Trocas e Devoluções
        </h1>
      </div>

      <section className="space-y-3">
        <h2 className="font-display text-2xl text-[#111111]">1. Política de Entregas &amp; Fornecedores Nacionais</h2>
        <p className="text-sm text-[#4A4742] leading-relaxed">
          A ÉLÉGANCE opera em modelo de curadoria direta com fornecedores e confecções brasileiras selecionadas, sem estoque intermediário inchado. Após a confirmação do pedido, o prazo de preparação no fornecedor varia entre 2 e 3 dias úteis, somando-se ao prazo da transportadora ou Correios conforme seu CEP.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-2xl text-[#111111]">2. Trocas e Devoluções (30 Dias)</h2>
        <p className="text-sm text-[#4A4742] leading-relaxed">
          Você conta com até 30 dias corridos após o recebimento para solicitar a primeira troca gratuita de tamanho ou cor (sujeito à disponibilidade do fornecedor). Para desistência da compra, garantimos devolução integral em até 7 dias corridos após o recebimento, conforme o Artigo 49 do Código de Defesa do Consumidor.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-2xl text-[#111111]">3. Ambiente Demonstrativo &amp; Pagamentos</h2>
        <p className="text-sm text-[#4A4742] leading-relaxed">
          Enquanto a loja encontra-se em fase de validação comercial, todos os itens pré-cadastrados estão identificados como peças demonstrativas e o checkout opera em modo Sandbox (teste). Nenhuma cobrança financeira real é realizada sem a ativação explícita de credenciais de pagamento em produção.
        </p>
      </section>

      <div className="bg-white border border-[#E5DDD0] p-6">
        <p className="text-sm font-medium text-[#111111]">Precisa falar com nossa equipe?</p>
        <p className="mt-1 text-sm text-[#5A544C]">
          Atendimento direto para dúvidas sobre modelagem, prazos ou parcerias com fornecedores.
        </p>
        <a
          href={buildWhatsAppLink('Olá, preciso de atendimento sobre a loja ÉLÉGANCE.')}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-block px-6 py-3 bg-[#111111] text-white text-xs font-semibold uppercase tracking-[0.16em]"
        >
          Atendimento via WhatsApp
        </a>
      </div>
    </main>
  );
}
