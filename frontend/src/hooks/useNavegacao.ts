import { useCallback, useState, useEffect, useRef } from "react";
import { useConta } from "../contexts/ContaContext";
import { registarClique, type Festa } from "../api";
import { favoritosIniciais, inicial, lerFiltros, parametros, type Filtros } from "../pesquisa";
import type { Janela, Destino } from "../components/Cabecalho";

export function useNavegacao() {
  const [filtros, definirFiltros] = useState(() => lerFiltros(location.search));
  const [texto, escrever] = useState(filtros.q);
  const [janela, mostrar] = useState<Janela>(null);
  const [caminho, navegar] = useState(location.pathname);
  const detalhe = /^\/(festas|edicoes)\/\d+\/?$/.test(caminho);
  const pagina = /^\/organizadores\/((?:conta|externa|arquivo)-\d+)\/?$/.exec(caminho);
  const painel = caminho === "/organizador" || Boolean(pagina);
  const conta = useConta();
  const csrfClique = useRef("");
  useEffect(() => {
    csrfClique.current = conta.csrf ?? "";
  }, [conta.csrf]);
  // Guardar o percurso permite voltar à lista original após abrir festas relacionadas.
  const abrir = useCallback((item: Festa, avaliacoes = false) => {
    const destino = "/edicoes/" + item.id;
    registarClique(item.id, csrfClique.current);
    const pesquisa = location.pathname === "/" || location.pathname.startsWith("/organizadores/");
    const origem = pesquisa ? location.search : history.state?.origem;
    const passos = pesquisa ? 1 : (history.state?.passos ?? 0) + 1;
    history.pushState({ origem, passos }, "", destino + (avaliacoes ? "#avaliacoes" : ""));
    navegar(destino);
    window.scrollTo(0, 0);
  }, []);
  type Vista = "lista" | "mapa" | "calendario";
  const [vista, escolherVista] = useState<Vista>(() => history.state?.vista ?? "lista");
  function mudarVista(valor: Vista) {
    history.replaceState({ ...history.state, vista: valor }, "");
    escolherVista(valor);
  }
  const mapa = vista === "mapa";
  const calendario = vista === "calendario";
  const completa = vista !== "lista";
  useEffect(() => {
    function voltar() {
      const restaurados = lerFiltros(location.search);
      definirFiltros(restaurados);
      escrever(restaurados.q);
      navegar(location.pathname);
      escolherVista(history.state?.vista ?? "lista");
      mostrar(null);
    }
    window.addEventListener("popstate", voltar);
    return () => window.removeEventListener("popstate", voltar);
  }, []);

  const pesquisa = parametros(filtros, conta.utilizador ? undefined : conta.ids);
  const favoritas = Boolean(filtros.favoritos);
  function aplicar(alteracoes: Partial<Filtros>) {
    const novos = { ...filtros, pagina: "1", ...alteracoes };
    const nova = parametros(novos);
    if (caminho !== "/" || nova !== location.search.slice(1))
      history.pushState({ vista }, "", "/" + (nova ? "?" + nova : ""));
    navegar("/");
    if (detalhe || painel || nova !== pesquisa) window.scrollTo(0, 0);
    definirFiltros(novos);
    escrever(novos.q);
    mostrar(null);
  }

  function ir(destino: Destino) {
    if (destino === "favoritos") {
      if (!favoritas) aplicar(favoritosIniciais);
      else if (detalhe || mapa || calendario) aplicar({});
      else aplicar(inicial);
    } else if (destino === "explorar" && favoritas) {
      aplicar(inicial);
    } else if (detalhe || painel) aplicar({});
    mudarVista(destino === "mapa" ? "mapa" : "lista");
    window.scrollTo(0, 0);
  }

  function recordar() {
    history.replaceState({ ...history.state, lista: { ate: 1, y: window.scrollY } }, "");
  }
  const voltar = () => {
    if (history.state?.origem != null) history.go(-(history.state.passos ?? 1));
    else location.assign("/" + (history.state?.origem || ""));
  };

  return {
    filtros,
    definirFiltros,
    texto,
    escrever,
    janela,
    mostrar,
    caminho,
    detalhe,
    pagina,
    painel,
    abrir,
    mudarVista,
    mapa,
    calendario,
    completa,
    pesquisa,
    favoritas,
    aplicar,
    ir,
    recordar,
    voltar,
  };
}
