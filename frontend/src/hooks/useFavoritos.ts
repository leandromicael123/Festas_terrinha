import { useState, useCallback } from "react";
import { obterFavoritos, alterarFavorito } from "../services/conta";
import type { Sessao } from "../types";

const chave = "terrinha.favoritos.2026";
function locais(): number[] {
  try {
    const ids = JSON.parse(localStorage.getItem(chave) || "[]");
    return Array.isArray(ids) ? ids.filter(Number.isSafeInteger) : [];
  } catch {
    return [];
  }
}

export function useFavoritos() {
  const [ids, definirIds] = useState<number[]>([]);
  const [falhaFavoritos, definirFalha] = useState(false);

  // Uma sessão autenticada nunca deve herdar os favoritos anónimos do navegador.
  const carregarFavoritos = useCallback(async (sessao: Sessao, signal?: AbortSignal) => {
    try {
      const novos = sessao.user ? await obterFavoritos(signal) : locais();
      if (signal?.aborted) return;
      definirIds(novos);
      definirFalha(false);
      return "";
    } catch {
      if (signal?.aborted) return;
      definirIds([]);
      definirFalha(true);
      return "Não foi possível carregar os favoritos da conta.";
    }
  }, []);
  async function alternarFavorito(id: number, sessao?: Sessao) {
    const existe = ids.includes(id);
    const novos = existe ? ids.filter((valor) => valor !== id) : [...ids, id];
    if (sessao?.user) await alterarFavorito(id, existe, sessao.csrfToken);
    else localStorage.setItem(chave, JSON.stringify(novos));
    definirIds(novos);
  }
  return { ids, falhaFavoritos, carregarFavoritos, alternarFavorito };
}
