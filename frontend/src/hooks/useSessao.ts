import { useCallback, useEffect, useState } from "react";
import type { Sessao } from "../types";
import {
  obterSessao,
  alterarSessao,
  validarOrganizador,
  type Credenciais,
} from "../services/conta";
import { useFavoritos } from "./useFavoritos";

export function useSessao() {
  const { ids, falhaFavoritos, carregarFavoritos, alternarFavorito } = useFavoritos();
  const [sessao, definirSessao] = useState<Sessao>();
  const [ocupado, definirOcupado] = useState(true);
  const [falhaSessao, definirFalhaSessao] = useState(false);
  const [erro, definirErro] = useState("");
  const sincronizarConta = useCallback(
    async (conta: Sessao, signal?: AbortSignal) => {
      if (signal?.aborted) return;
      const mensagem = await carregarFavoritos(conta, signal);
      if (signal?.aborted) return;
      definirFalhaSessao(false);
      definirErro(mensagem ?? "");
      definirSessao(conta);
    },
    [carregarFavoritos],
  );
  useEffect(() => {
    const controlador = new AbortController();
    obterSessao(controlador.signal)
      .then((s) => sincronizarConta(s, controlador.signal))
      .catch(() => {
        if (controlador.signal.aborted) return;

        definirFalhaSessao(true);
        definirErro("Não foi possível confirmar a sessão.");
      })
      .finally(() => {
        if (!controlador.signal.aborted) definirOcupado(false);
      });
    return () => controlador.abort();
  }, [sincronizarConta]);

  async function autenticar(credenciais?: Credenciais) {
    definirOcupado(true);
    try {
      const atual = sessao ?? (await obterSessao());
      const conta = await alterarSessao(atual, credenciais);
      await sincronizarConta(conta);
    } finally {
      definirOcupado(false);
    }
  }

  async function alternar(id: number) {
    if (ocupado || falhaSessao || falhaFavoritos) return;
    definirOcupado(true);
    definirErro("");
    try {
      await alternarFavorito(id, sessao);
    } catch {
      definirErro("Não foi possível alterar os favoritos. Tenta novamente.");
    } finally {
      definirOcupado(false);
    }
  }

  async function pedirValidacao() {
    if (!sessao?.user || ocupado) return;
    definirOcupado(true);
    try {
      definirSessao(await validarOrganizador(sessao.csrfToken));
    } finally {
      definirOcupado(false);
    }
  }

  async function atualizarSessao() {
    if (ocupado) return;
    definirOcupado(true);
    try {
      await sincronizarConta(await obterSessao());
    } finally {
      definirOcupado(false);
    }
  }

  async function recarregarConta() {
    try {
      await atualizarSessao();
    } catch {
      definirFalhaSessao(true);
      definirErro("Não foi possível confirmar a sessão.");
    }
  }

  function atualizarPerfil(localidade: string) {
    definirSessao((s) => (s?.user ? { ...s, user: { ...s.user, localidade } } : s));
  }

  return {
    atualizarPerfil,
    atualizarSessao,
    recarregarConta,
    pedirValidacao,
    utilizador: sessao?.user,
    csrf: sessao?.csrfToken,
    ids,
    ocupado,
    erro,
    falhaFavoritos: falhaSessao || falhaFavoritos,
    autenticar,
    alternar,
  };
}
