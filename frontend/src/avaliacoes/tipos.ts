export type Aspeto = "musica" | "gastronomia" | "precos" | "organizacao" | "acessos";

// os cinco aspetos opcionais da avaliação, pela ordem em que aparecem
export const ASPETOS: { campo: Aspeto; nome: string }[] = [
  { campo: "musica", nome: "Música" },
  { campo: "gastronomia", nome: "Gastronomia" },
  { campo: "precos", nome: "Preços" },
  { campo: "organizacao", nome: "Organização" },
  { campo: "acessos", nome: "Acessos" },
];

export interface Avaliacao {
  id: number;
  user: number;
  edicao: number;
  estrelas_globais: number;
  musica: number | null;
  gastronomia: number | null;
  precos: number | null;
  organizacao: number | null;
  acessos: number | null;
  etiquetas: string[];
  comentario: string;
  fotografia: string | null;
  autor_nome: string;
  resposta: string;
}

// resposta de GET /api/comunidade/avaliacoes/<id da edição>/
export interface DadosAvaliacoes {
  media_estrelas: number | null;
  medias_aspetos: Record<Aspeto, number | null>;
  // etiquetas que o servidor aceita; o formulário mostra uma caixa por cada uma
  etiquetas_possiveis: string[];
  avaliacoes: Avaliacao[];
}
