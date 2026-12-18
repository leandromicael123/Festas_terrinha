import { useEffect, useState } from "react";
import { obterSugestoes, pesquisar, type Festa, type Resultados } from "../api";
import { useConta } from "../contexts/ContaContext";
import { parametros } from "../pesquisa";
import { useProximidade } from "./useProximidade";
import type { useNavegacao } from "./useNavegacao";

export function usePesquisa({
  filtros,
  definirFiltros,
  detalhe,
  painel,
  pesquisa,
  favoritas,
  completa,
}: ReturnType<typeof useNavegacao>) {
  const conta = useConta();
  const [sugestoes, definirSugestoes] = useState<Festa[]>([]);
  const [dados, definirResultados] = useState<Resultados>();
  const [erro, definirErro] = useState("");
  const [tentativa, repetir] = useState(0);
  const inicio = !completa && !favoritas && !pesquisa;
  const permitirPerto = !favoritas && !filtros.concelho && !filtros.distrito && !filtros.q;
  const zona = useProximidade(dados?.areas, permitirPerto, inicio && !detalhe && !painel);
  const pedidoLista = new URLSearchParams(pesquisa);
  if (zona.ids) pedidoLista.set("perto", zona.ids);
  const consulta = pedidoLista.toString();
  const selecao = favoritas ? conta.ids : null;
  const aguardarConta = favoritas && (!conta.csrf || conta.falhaFavoritos);

  useEffect(() => {
    definirSugestoes([]);
    if (!conta.utilizador || detalhe || painel || consulta) return;
    const controlador = new AbortController();
    obterSugestoes(controlador.signal)
      .then((valor) => {
        if (!controlador.signal.aborted) definirSugestoes(valor);
      })
      .catch(() => {
        if (!controlador.signal.aborted) definirSugestoes([]);
      });
    return () => controlador.abort();
  }, [conta.utilizador, conta.ids, detalhe, painel, consulta]);

  useEffect(() => definirResultados(undefined), [consulta, completa]);

  useEffect(() => {
    if (detalhe || painel || aguardarConta) return;
    const controlador = new AbortController();
    definirErro("");
    pesquisar(consulta, controlador.signal, completa)
      .then((valor) => {
        if (controlador.signal.aborted) return;
        // Uma alteração dos favoritos pode eliminar a última página da lista.
        const ultima = Math.max(1, Math.ceil(valor.total / 12));
        if (!completa && Number(filtros.pagina) > ultima) {
          const corrigidos = { ...filtros, pagina: String(ultima) };
          const query = parametros(corrigidos);
          history.replaceState(history.state, "", query ? "/?" + query : "/");
          definirFiltros(corrigidos);
          return;
        }
        definirResultados(valor);
      })
      .catch((e) => {
        if (!controlador.signal.aborted) definirErro(e.message);
      });
    return () => controlador.abort();
  }, [
    consulta,
    tentativa,
    detalhe,
    painel,
    completa,
    selecao,
    aguardarConta,
    filtros,
    definirFiltros,
  ]);

  const pessoais = zona.ids ? [] : sugestoes;
  const destaques = pessoais.length ? pessoais : (dados?.destaques ?? []);

  return {
    inicio,
    permitirPerto,
    zona,
    consulta,
    aguardarConta,
    dados,
    erro,
    repetir,
    destaques,
    pessoais,
  };
}
