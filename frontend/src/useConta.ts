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
  const [ids, guardar] = useState<number[]>([]);
  const [ocupado, bloquear] = useState(true);
  const [erro, avisar] = useState("");
  const [falhaFavoritos, falhou] = useState(false);

  async function atualizar(conta: Sessao, signal?: AbortSignal) {
    if (signal?.aborted) return;
    try {
      const novos = conta.user ? await pedido<number[]>(favoritos, { signal }) : locais();
      if (signal?.aborted) return;
      guardar(novos);
      falhou(false);
      avisar("");
    } catch {
      if (signal?.aborted) return;
      guardar([]);
      falhou(true);
      avisar("Não foi possível carregar os favoritos da conta.");
    }
    definir(conta);
  }

  useEffect(() => {
    const c = new AbortController();
    pedido<Sessao>(url, { signal: c.signal })
      .then(s => atualizar(s, c.signal))
      .catch(() => {
        if (c.signal.aborted) return;
        falhou(true);
        avisar("Não foi possível confirmar a sessão.");
      })
      .finally(() => { if (!c.signal.aborted) bloquear(false); });
    return () => c.abort();
  }, []);

  async function autenticar(credenciais?: { username: string; password: string; nome?: string; organizador?: boolean }) {
    bloquear(true);
    try {
      const atual = sessao ?? await pedido<Sessao>(url);
      const conta = await pedido<Sessao>(credenciais?.nome ? "/api/contas/registo/" : url, {
        method: credenciais ? "POST" : "DELETE",
        headers: { "Content-Type": "application/json", "X-CSRFToken": atual.csrfToken },
        body: JSON.stringify(credenciais),
      });
      await atualizar(conta);
    } finally {
      bloquear(false);
    }
  }

  async function alternar(id: number) {
    if (ocupado || falhaFavoritos) return;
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
    if (!sessao?.user || ocupado) return;
    bloquear(true);
    try {
      definir(await pedido<Sessao>("/api/contas/validacao/", {
        method: "POST", headers: { "X-CSRFToken": sessao.csrfToken },
      }));
    } finally { bloquear(false); }
  }

  async function atualizarSessao() {
    if (ocupado) return;
    bloquear(true);
    try {
      await atualizar(await pedido<Sessao>(url));
    } finally { bloquear(false); }
  }

  async function recarregarConta() {
    try {
      await atualizarSessao();
    } catch {
      avisar("Não foi possível confirmar a sessão.");
    }
  }

  function atualizarPerfil(localidade: string) {
    definir(s => s?.user ? {...s, user: {...s.user, localidade}} : s);
  }

  return {
    atualizarPerfil, atualizarSessao, recarregarConta, pedirValidacao, utilizador: sessao?.user,
    csrf: sessao?.csrfToken, ids, ocupado, erro, falhaFavoritos, autenticar, alternar,
  };
}
