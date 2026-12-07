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
  preco: string;
  aprovada: boolean;
}

export async function obterEdicoes(signal: AbortSignal): Promise<EdicaoFesta[]> {
  const resposta = await fetch("/api/catalogo/edicoes/", { signal });
  if (!resposta.ok) throw new Error("Falha na consulta das edições.");
  return resposta.json();
}

export interface Favorito {
  id: number;
  edicao: number;
  nome_festa: string;
}

function obterCSRFToken() {
  return document.cookie.split("; ").find(linha => linha.startsWith("csrftoken="))?.split("=")[1] ?? "";
}

export async function obterFavoritos(): Promise<Favorito[]> {
  const resposta = await fetch("/api/comunidade/favoritos/");
  if (!resposta.ok) throw new Error("Falha na consulta dos favoritos.");
  return resposta.json();
}

export async function guardarFavorito(edicao: number) {
  const resposta = await fetch("/api/comunidade/favoritos/", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-CSRFToken": obterCSRFToken() },
    body: JSON.stringify({ edicao }),
  });
  if (!resposta.ok) throw new Error("Falha ao guardar o favorito.");
}

export async function removerFavorito(edicao: number) {
  const resposta = await fetch("/api/comunidade/favoritos/" + edicao + "/", {
    method: "DELETE",
    headers: { "X-CSRFToken": obterCSRFToken() },
  });
  if (!resposta.ok) throw new Error("Falha ao remover o favorito.");
}