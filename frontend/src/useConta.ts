import { useEffect, useState } from "react";
import { pedido, type Sessao } from "./api";

const chave = "terrinha.favoritos.2026";
const url = "/api/contas/sessao/";
const favoritos = "/api/contas/favoritos/";

function locais(): number[] {
  try {
    const ids = JSON.parse(localStorage.getItem(chave) || "[]");
    return Array.isArray(ids) ? ids.filter(Number.isSafeInteger) : [];
  } catch {
    return [];
  }
}

export function useConta() {
  const [sessao, definir] = useState<Sessao>();
  const [ids, guardar] = useState(locais);
  const [ocupado, bloquear] = useState(true);
  const [erro, avisar] = useState("");

  async function atualizar(conta: Sessao, signal?: AbortSignal) {
    const novos = conta.user ? await pedido<number[]>(favoritos, { signal }) : locais();
    if (!signal?.aborted) {
      definir(conta);
      guardar(novos);
    }
  }

  useEffect(() => {
    const c = new AbortController();
    pedido<Sessao>(url, { signal: c.signal })
      .then(s => atualizar(s, c.signal))
      .catch(() => { if (!c.signal.aborted) avisar("Não foi possível ler a conta. Os favoritos ficam neste dispositivo."); })
      .finally(() => { if (!c.signal.aborted) bloquear(false); });
    return () => c.abort();
  }, []);

  async function autenticar(credenciais?: { username: string; password: string; nome?: string; organizador?: boolean }) {
    bloquear(true);
    avisar("");
    try {
      const atual = sessao ?? await pedido<Sessao>(url);
      const conta = await pedido<Sessao>(credenciais?.nome ? "/api/contas/registo/" : url, {
        method: credenciais ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json", "X-CSRFToken": atual.csrfToken },
        body: JSON.stringify(credenciais),
      });
      definir(conta);
      guardar([]);
      await atualizar(conta);
    } finally {
      bloquear(false);
    }
  }

  async function alternar(id: number) {
    if (ocupado) return;
    bloquear(true);
    avisar("");
    const existe = ids.includes(id);
    const novos = existe ? ids.filter(valor => valor !== id) : [...ids, id];
    try {
      if (sessao?.user) {
        await pedido(favoritos + id + "/", {
          method: existe ? "DELETE" : "PUT",
          headers: { "X-CSRFToken": sessao.csrfToken },
        });
      } else {
        localStorage.setItem(chave, JSON.stringify(novos));
      }
      guardar(novos);
    } catch {
      avisar("Não foi possível alterar os favoritos. Tenta novamente.");
    } finally {
      bloquear(false);
    }
  }

  async function pedirValidacao() {
    if (!sessao?.user) return;
    definir(await pedido<Sessao>("/api/contas/validacao/", {
      method: "POST", headers: { "X-CSRFToken": sessao.csrfToken },
    }));
  }

  function atualizarPerfil(localidade: string) {
    definir(s => s?.user ? {...s, user: {...s.user, localidade}} : s);
  }

  return { atualizarPerfil, pedirValidacao, utilizador: sessao?.user, csrf: sessao?.csrfToken, ids, ocupado, erro, autenticar, alternar };
}
