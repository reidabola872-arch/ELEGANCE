export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatZip(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

export function formatCpf(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function buildWhatsAppLink(message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/?text=${encoded}`;
}

export const GENERATED_STUDIO_IMAGES = [
  {
    label: 'Campanha Principal (Casal)',
    url: '/src/assets/images/hero_elegance_campaign_1796334257108.jpg',
  },
  {
    label: 'Editorial Alfaiataria Masculina',
    url: '/src/assets/images/editorial_mens_tailoring_1796334257333.jpg',
  },
  {
    label: 'Editorial Seda & Casaco Feminino',
    url: '/src/assets/images/editorial_womens_silk_1796334257430.jpg',
  },
  {
    label: 'Camisa Linho & Calça Masculina',
    url: '/src/assets/images/product_mens_linen_shirt_1796334257901.jpg',
  },
  {
    label: 'Conjunto Blazer & Pantalona',
    url: '/src/assets/images/product_womens_blazer_set_1796334257806.jpg',
  },
  {
    label: 'Bolsa Couro, Lenço & Cinto',
    url: '/src/assets/images/product_leather_accessories_1796334258925.jpg',
  },
];
