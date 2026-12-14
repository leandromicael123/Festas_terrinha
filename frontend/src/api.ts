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
  autor_foto: string;
  fonte_foto: string;
  licenca: string;
  url_licenca: string;
}

export type Notas = { media: number | null; total: number; demonstracao: boolean };
export const aspetos = {
  musica: "Música", gastronomia: "Gastronomia", precos: "Preços", organizacao: "Organização", acessos: "Acessos",
};
export type NotasAspetos = Partial<Record<keyof typeof aspetos, number | null>>;
export type Publicacao = {id: number; autor: string; texto: string};
export type Ficha = Festa & {
  historico: {id: number; ano: number; data_inicio: string}[];
  cartaz: {atividade: string; artista: string; inicio: string}[];
  fotos: string[];
  publicacoes: (Publicacao & {comentarios: Publicacao[]})[];
};
export type Avaliacao = {
  aspetos: NotasAspetos; resposta: string;
  id: number; nome: string; estrelas: number; comentario: string; minha: boolean; demonstracao: boolean;
};
export type Opinioes = { aspetos: NotasAspetos; minha: Avaliacao | null; avaliacoes: Avaliacao[]; paginas: number };
export type Area = { festa__concelho: string; festa__distrito: string; latitude: number; longitude: number };
export type Resultados = { areas: Area[]; anos: number[]; total: number; resultados: Festa[]; distritos: string[]; destaques: Festa[] };
export type Sessao = { user: { id: number; username: string; organizador: boolean; pendente: boolean; localidade: string; admin: boolean } | null; csrfToken: string };

export async function pedido<T>(url: string, opcoes: RequestInit = {}): Promise<T> {
  const sinais = [AbortSignal.timeout(15000)];
  if (opcoes.signal) sinais.push(opcoes.signal);
  const resposta = await fetch(url, { ...opcoes, signal: AbortSignal.any(sinais) });
  if (!resposta.ok) {
    if (resposta.status === 400 && url.includes("/registo/")) {
      const erro = await resposta.json();
      throw new Error(erro.detail || "Verifica os dados da conta.");
    }
    throw new Error(resposta.status === 401 ? "Verifica o nome de utilizador e a palavra-passe." :
      resposta.status === 400 ? "Verifica os filtros e as datas do ano selecionado." :
      "Não foi possível concluir o pedido.");
  }
  return resposta.status === 204 ? undefined as T : resposta.json();
}

export function obterEdicoes(signal: AbortSignal) {
  return pedido<EdicaoFesta[]>("/api/catalogo/edicoes/", { signal });
}

export async function pesquisar(query: string, signal: AbortSignal) {
  const dados = await pedido<Resultados>("/api/catalogo/edicoes/pesquisa/?" + query, { signal });
  if (!Array.isArray(dados.resultados) || !Array.isArray(dados.distritos) || !Array.isArray(dados.destaques) ||
      !Number.isInteger(dados.total)) throw new Error("Não foi possível ler o calendário.");
  return dados;
}
