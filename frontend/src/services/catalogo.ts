import { pedido, enviar } from "./http";
import type { Festa, Ficha, EdicaoFesta, Resultados } from "../types";

export function obterFicha(caminho: string, signal: AbortSignal) {
  const rota = caminho.replace(/\/$/, "");
  const sufixo = rota.startsWith("/festas/") ? "/" : "/ficha/";
  return pedido<Ficha>("/api/catalogo" + rota + sufixo, { signal });
}

export function obterSugestoes(signal: AbortSignal) {
  return pedido<Festa[]>("/api/catalogo/sugestoes/", { signal });
}

export function registarClique(id: number, csrf: string) {
  // Uma falha na contagem nunca deve impedir a abertura da ficha.
  void enviar("/api/catalogo/edicoes/" + id + "/clique/", {
    method: "POST",
    headers: { "X-CSRFToken": csrf },
    keepalive: true,
  }).catch(() => undefined);
}

export function obterEdicoes(signal: AbortSignal) {
  return pedido<EdicaoFesta[]>("/api/catalogo/edicoes/", { signal });
}

export async function pesquisar(query: string, signal: AbortSignal, completa = false) {
  const params = new URLSearchParams(query);
  if (!["ano", "inicio", "fim", "ids", "favoritos"].some((k) => params.has(k))) {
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
  if (
    !Array.isArray(dados?.resultados) ||
    !Array.isArray(dados.categorias) ||
    !Array.isArray(dados.distritos) ||
    !Array.isArray(dados.destaques) ||
    !Array.isArray(dados.areas) ||
    !Array.isArray(dados.anos) ||
    !Number.isSafeInteger(dados.total) ||
    dados.total < 0
  )
    throw new Error("Não foi possível ler o calendário.");
  return dados;
}
