export interface EdicaoFesta {
  id: number;
  festa: number;
  nome_festa: string;
  localidade: string;
  organizador: number;
  ano: number;
  data_inicio: string;
  data_fim: string;
  recinto: string;
  latitude: number;
  longitude: number;
  preco: string | null;
  aprovada: boolean;
}

export interface Festa extends EdicaoFesta {
  notas: Notas;
  categoria: string;
  distrito: string;
  concelho: string;
  descricao: string;
  fonte: string;
  capa: string;
  foto_organizacao: string | null;
  autor_foto: string;
  fonte_foto: string;
  licenca: string;
  url_licenca: string;
}

export type Notas = { media: number | null; total: number; demonstracao: boolean };
export const aspetos = {
  musica: "Música",
  gastronomia: "Gastronomia",
  precos: "Preços",
  organizacao: "Organização",
  acessos: "Acessos",
};
export type NotasAspetos = Partial<Record<keyof typeof aspetos, number | null>>;
export type Comentario = { id: number; autor: string; texto: string; minha: boolean };
export type Publicacao = Comentario & {
  comentarios: Comentario[];
  data: string;
  fotos: string[];
  total: number;
  gostei: boolean;
};
export type Ficha = Festa & {
  organizacao?: { nome: string; chave: string };
  historico: { id: number; ano: number; data_inicio: string }[];
  cartaz: {
    atividade: string;
    artista: string;
    inicio: string | null;
    dia: string | null;
    fonte: string;
  }[];
  cartaz_url: string;
  semelhantes: (Festa & { motivo: string })[];
  fotos: string[];
  publicacoes: Publicacao[];
  videos: string[];
};
export type Avaliacao = {
  aspetos: NotasAspetos;
  resposta: string;
  etiquetas: string[];
  fotografia: string | null;
  id: number;
  nome: string;
  estrelas: number;
  comentario: string;
  minha: boolean;
  demonstracao: boolean;
};
export type Opinioes = {
  exemplos: number;
  total: number;
  media_estrelas: number | null;
  etiquetas_possiveis: string[];
  aspetos: NotasAspetos;
  minha: Avaliacao | null;
  avaliacoes: Avaliacao[];
  paginas: number;
};
export type Area = {
  pk: number;
  ano: number;
  festa__concelho: string;
  festa__distrito: string;
  latitude: number;
  longitude: number;
};
export type Resultados = {
  categorias: Festa[];
  areas: Area[];
  anos: number[];
  total: number;
  resultados: Festa[];
  distritos: string[];
  destaques: Festa[];
};
export type Sessao = {
  user: {
    id: number;
    username: string;
    organizador: boolean;
    pendente: boolean;
    localidade: string;
    admin: boolean;
  } | null;
  csrfToken: string;
};

export interface Interesse {
  id: number;
  nome: string;
}

export interface Perfil {
  id: number;
  username: string;
  nome_publico: string;
  fotografia: string | null;
  biografia: string;
  localidade_preferida: string;
  interesses: number[];
  organizador_validado: boolean;
}
