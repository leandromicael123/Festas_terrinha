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
  musica: "Música", gastronomia: "Gastronomia", precos: "Preços", organizacao: "Organização", acessos: "Acessos",
};
export type NotasAspetos = Partial<Record<keyof typeof aspetos, number | null>>;
export type Comentario = {id: number; autor: string; texto: string; minha: boolean};
export type Publicacao = Comentario & {
  comentarios: Comentario[]; data: string; fotos: string[]; total: number; gostei: boolean;
};
export type Ficha = Festa & {
  organizacao?: {nome: string; chave: string};
  historico: {id: number; ano: number; data_inicio: string}[];
  cartaz: {atividade: string; artista: string; inicio: string | null; dia: string | null; fonte: string}[];
  cartaz_url: string;
  semelhantes: (Festa & { motivo: string })[];
  fotos: string[];
  publicacoes: Publicacao[];
  videos: string[];
};
export type Avaliacao = {
  aspetos: NotasAspetos; resposta: string; etiquetas: string[]; fotografia: string | null;
  id: number; nome: string; estrelas: number; comentario: string; minha: boolean; demonstracao: boolean;
};
export type Opinioes = { exemplos: number; total: number; media_estrelas: number | null; etiquetas_possiveis: string[]; aspetos: NotasAspetos; minha: Avaliacao | null; avaliacoes: Avaliacao[]; paginas: number };
export type Area = { pk: number; ano: number; festa__concelho: string; festa__distrito: string; latitude: number; longitude: number };
export type Resultados = { categorias: Festa[]; areas: Area[]; anos: number[]; total: number; resultados: Festa[]; distritos: string[]; destaques: Festa[] };
export type Sessao = { user: { id: number; username: string; organizador: boolean; pendente: boolean; localidade: string; admin: boolean } | null; csrfToken: string };

export async function enviar(url: string, opcoes: RequestInit = {}) {
  const sinais = [AbortSignal.timeout(15000)];
  if (opcoes.signal) sinais.push(opcoes.signal);
  try {
    return await fetch(url, { ...opcoes, signal: AbortSignal.any(sinais) });
  } catch (erro) {
    if (opcoes.signal?.aborted) throw erro;
    throw new Error(SEM_SERVIDOR);
  }
}

function explicar(valor: unknown): string {
  if (Array.isArray(valor)) return valor.map(explicar).join(" ");
  if (valor && typeof valor === "object") return Object.entries(valor)
    .map(([k, v]) => (k === "detail" ? "" : k + " – ") + explicar(v)).join(" ");
  return String(valor);
}

export async function pedido<T>(url: string, opcoes: RequestInit = {}): Promise<T> {
  const resposta = await enviar(url, opcoes);
  if (!resposta.ok) {
    if (resposta.status === 400 && (url.includes("/registo/") || url.includes("/gestao/"))) {
      const erro = await resposta.json();
      throw new Error(erro.detail || (url.includes("/gestao/")
        ? explicar(erro) || "Verifica os dados da edição."
        : "Verifica os dados da conta."));
    }
    throw new Error(resposta.status === 401 ? "Verifica o nome de utilizador e a palavra-passe." :
      resposta.status === 400 && url.includes("/pesquisa/") ? "Verifica os filtros e as datas do ano selecionado." :
      "Não foi possível concluir o pedido.");
  }
  try {
    const texto = await resposta.text();
    return texto ? JSON.parse(texto) as T : undefined as T;
  } catch (erro) {
    if (opcoes.signal?.aborted) throw erro;
    throw new Error("Não foi possível ler a resposta do servidor.");
  }
}

export function obterEdicoes(signal: AbortSignal) {
  return pedido<EdicaoFesta[]>("/api/catalogo/edicoes/", { signal });
}

export async function pesquisar(query: string, signal: AbortSignal, completa = false) {
  const params = new URLSearchParams(query);
  if (!["ano", "inicio", "fim", "ids", "favoritos"].some(k => params.has(k))) {
    params.set("proximas", "1");
  } else if (!params.has("ordem")) {
    params.set("ordem", "data");
  }
  if (completa) {
    params.delete("pagina");
    params.set("vista", "agenda");
  }
  const dados = await pagina(params.toString(), signal);
  // A lista é paginada. Mapa e calendário incluem todos os resultados.
  if (completa && dados.resultados.length && dados.total > dados.resultados.length) {
    const paginas = Math.ceil(dados.total / dados.resultados.length);
    for (let i = 2; i <= paginas; i++) {
      params.set("pagina", String(i));
      const extra = await pagina(params.toString(), signal);
      dados.resultados.push(...extra.resultados);
    }
  }
  return dados;
}

async function pagina(query: string, signal: AbortSignal) {
  const dados = await pedido<Resultados>("/api/catalogo/edicoes/pesquisa/?" + query, { signal });
  if (!Array.isArray(dados?.resultados) || !Array.isArray(dados.categorias) || !Array.isArray(dados.distritos) || !Array.isArray(dados.destaques) ||
      !Array.isArray(dados.areas) || !Array.isArray(dados.anos) || !Number.isSafeInteger(dados.total) ||
      dados.total < 0) throw new Error("Não foi possível ler o calendário.");
  return dados;
}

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


export const SEM_SERVIDOR = "Não foi possível contactar o servidor.";
export const PEDIDO_FALHADO = "O pedido falhou. Tenta novamente.";
