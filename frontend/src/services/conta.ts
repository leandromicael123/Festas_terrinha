import { pedido } from "./http";
import type { Sessao } from "../types";

const url = "/api/contas/sessao/";
const favoritos = "/api/contas/favoritos/";
export type Credenciais = {
  username: string;
  password: string;
  nome?: string;
  organizador?: boolean;
};

export function obterSessao(signal?: AbortSignal) {
  return pedido<Sessao>(url, { signal });
}
export function alterarSessao(atual: Sessao, credenciais?: Credenciais) {
  return pedido<Sessao>(credenciais?.nome ? "/api/contas/registo/" : url, {
    method: credenciais ? "POST" : "DELETE",
    headers: { "Content-Type": "application/json", "X-CSRFToken": atual.csrfToken },
    body: JSON.stringify(credenciais),
  });
}
export function validarOrganizador(csrf: string) {
  return pedido<Sessao>("/api/contas/validacao/", {
    method: "POST",
    headers: { "X-CSRFToken": csrf },
  });
}
export function obterFavoritos(signal?: AbortSignal) {
  return pedido<number[]>(favoritos, { signal });
}
export function alterarFavorito(id: number, existe: boolean, csrf: string) {
  return pedido(favoritos + id + "/", {
    method: existe ? "DELETE" : "PUT",
    headers: { "X-CSRFToken": csrf },
  });
}

export const perfil = {
  dados: "/api/contas/perfil/",
  interesses: "/api/contas/interesses/",
};
