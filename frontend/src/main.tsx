import { Botao } from "./components/ui/Botao";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useProximidade } from "./useProximidade";
import { pedido, pesquisar, type Festa, type Resultados } from "./api";
import { datas, favoritosIniciais, inicial, lerFiltros, parametros, type Filtros } from "./pesquisa";
import { useConta } from "./useConta";
import { Edicao } from "./components/Edicao";
import { Organizador } from "./components/Organizador";
import { BarraFiltros } from "./components/BarraFiltros";
import { ListaFestas } from "./components/ListaFestas";
import { Categorias } from "./components/Categorias";
import { AvisoConta } from "./components/Festa";
import { Destaques } from "./components/Destaques";
import { ContaForm } from "./components/ContaForm";
import { Dialogo } from "./components/ui/Dialogo";
import { EscolherFiltros } from "./components/EscolherFiltros";
import { Cabecalho, type Destino, type Janela } from "./components/Cabecalho";
import "@fontsource/anton/latin.css";
import "@fontsource/bree-serif/latin.css";
import "@fontsource-variable/archivo";
import "./styles/tema.css";
import "./components/ui/botoes.css";
import "./styles.css";
import "./descoberta.css";
import "./edicao.css";
import "./styles/mobile.css";
import "./styles/descobrir.css";
import "./styles/explorar.css";
import "./styles/organizacao.css";
import { PaginaPublica } from "./components/organizacao/Pagina";
import CalendarioEdicoes from "./mapa/CalendarioEdicoes";

const Mapa = lazy(() => import("./components/Mapa"));

function App() {
  const [f, definir] = useState(() => lerFiltros(location.search));
  const [texto, escrever] = useState(f.q);
  const [janela, mostrar] = useState<Janela>(null);
  const [caminho, navegar] = useState(location.pathname);
  const detalhe = /^\/(festas|edicoes)\/\d+\/?$/.test(caminho);
  const pagina = /^\/organizadores\/((?:conta|externa|arquivo)-\d+)\/?$/.exec(caminho);
  const painel = caminho === "/organizador" || Boolean(pagina);
  const csrfClique = useRef("");
  const abrir = useCallback((item: Festa, reviews = false) => {
    const destino = "/edicoes/" + item.id;
    void fetch("/api/catalogo/edicoes/" + item.id + "/clique/", {
      method: "POST", headers: {"X-CSRFToken": csrfClique.current}, keepalive: true
    }).catch(() => undefined);
    const pesquisa = location.pathname === "/" || location.pathname.startsWith("/organizadores/");
    const origem = pesquisa ? location.search : history.state?.origem;
    const passos = pesquisa ? 1 : (history.state?.passos ?? 0) + 1;
    history.pushState({ origem, passos }, "", destino + (reviews ? "#avaliacoes" : ""));
    navegar(destino);
    window.scrollTo(0,0);
  }, []);
  const [sugestoes, sugerir] = useState<Festa[]>([]);
  type Vista = "lista" | "mapa" | "calendario";
  const [vista, escolherVista] = useState<Vista>(() => history.state?.vista ?? "lista");
  function mudarVista(valor: Vista) {
    history.replaceState({...history.state, vista:valor}, "");
    escolherVista(valor);
  }
  const mapa = vista === "mapa";
  const calendario = vista === "calendario";
  const completa = vista !== "lista";
  const [dados, receber] = useState<Resultados>();
  const [erro, avisar] = useState("");
  const [tentativa, repetir] = useState(0);
  const conta = useConta();
  csrfClique.current = conta.csrf ?? "";
  const pesquisa = parametros(f, conta.utilizador ? undefined : conta.ids);
  const favoritas = Boolean(f.favoritos);
  const inicio = !completa && !favoritas && !pesquisa;
  const permitirPerto = !favoritas && !f.concelho && !f.distrito && !f.q;
  const zona = useProximidade(dados?.areas, permitirPerto, inicio && !detalhe && !painel);
  const pedidoLista = new URLSearchParams(pesquisa);
  if (zona.ids) pedidoLista.set("perto", zona.ids);
  const consulta = pedidoLista.toString();
  const selecao = favoritas ? conta.ids : null;
  const aguardarConta = favoritas && (!conta.csrf || conta.falhaFavoritos);

  useEffect(() => {
    function voltar() {
      const filtros = lerFiltros(location.search);
      definir(filtros);
      escrever(filtros.q);
      navegar(location.pathname);
      escolherVista(history.state?.vista ?? "lista");
      mostrar(null);
    }
    window.addEventListener("popstate", voltar);
    return () => window.removeEventListener("popstate", voltar);
  }, []);

  useEffect(() => {
    sugerir([]);
    if (!conta.utilizador || detalhe || painel || consulta) return;
    const c = new AbortController();
    pedido<Festa[]>("/api/catalogo/sugestoes/", { signal:c.signal })
      .then(valor => { if (!c.signal.aborted) sugerir(valor); })
      .catch(() => { if (!c.signal.aborted) sugerir([]); });
    return () => c.abort();
  }, [conta.utilizador, conta.ids, detalhe, painel, consulta]);

  useEffect(() => receber(undefined), [consulta, completa]);

  useEffect(() => {
    if (detalhe || painel || aguardarConta) return;
    const pedido = new AbortController();
    avisar("");
    pesquisar(consulta, pedido.signal, completa)
      .then(valor => {
        if (pedido.signal.aborted) return;
        const ultima = Math.max(1, Math.ceil(valor.total / 12));
        if (!completa && Number(f.pagina) > ultima) {
          const corrigidos = { ...f, pagina: String(ultima) };
          const query = parametros(corrigidos);
          history.replaceState(history.state, "", query ? "/?" + query : "/");
          definir(corrigidos);
          return;
        }
        receber(valor);
      })
      .catch(e => { if (!pedido.signal.aborted) avisar(e.message); });
    return () => pedido.abort();
  }, [consulta, tentativa, detalhe, painel, completa, selecao, aguardarConta]);

  function aplicar(alteracoes: Partial<Filtros>) {
    const novos = { ...f, pagina: "1", ...alteracoes };
    const nova = parametros(novos);
    if (caminho !== "/" || nova !== location.search.slice(1)) history.pushState({vista}, "", "/" + (nova ? "?" + nova : ""));
    navegar("/");
    if (detalhe || painel || nova !== pesquisa) window.scrollTo(0,0);
    definir(novos);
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

  const data = datas(f.inicio, f.fim);
  function limpar() {
    zona.limpar();
    aplicar(favoritas ? favoritosIniciais : inicial);
  }
  const nome = conta.utilizador?.username.split("@")[0] || "Entrar";
  const pessoais = zona.ids ? [] : sugestoes;
  const destaques = pessoais.length ? pessoais : dados?.destaques ?? [];
  function recordar() {
    history.replaceState({ ...history.state, lista: { ate: 1, y: window.scrollY } }, "");
  }
  const voltar = () => {
    if (history.state?.origem != null) history.go(-(history.state.passos ?? 1));
    else location.assign("/" + (history.state?.origem || ""));
  };
  return <>
    <a className="saltar" href="#resultados">Saltar para os resultados</a>
    <Cabecalho nome={nome} texto={texto} escrever={escrever} mostrar={mostrar} ir={ir}
      destino={detalhe || painel ? null : mapa ? "mapa" : favoritas ? "favoritos" : "explorar"}
      local={zona.ids ? "A minha zona" : f.concelho || f.distrito || "Todo o país"} data={data} comData={Boolean(f.inicio || f.fim)}
      pesquisar={() => aplicar({ q: texto.trim() })} />
    {detalhe ? <Edicao abrir={abrir} key={caminho} conta={conta} entrar={() => mostrar("conta")} voltar={voltar} /> :
      pagina ? <PaginaPublica chave={pagina[1]} conta={conta} abrir={abrir} /> :
      painel ? <Organizador key={conta.utilizador?.id} conta={conta} entrar={() => mostrar("conta")} /> :
    <main className="largura pesquisa-festas">
      <h1 className="sr">{favoritas ? "Favoritos" : "Procurar festas"}</h1>
      <BarraFiltros filtros={f} total={dados?.total} aplicar={aplicar} limpar={limpar}
        abrir={() => mostrar("filtros")} local={() => mostrar("local")}
        perto={!!zona.ids} localizar={permitirPerto && dados ? zona.localizar : undefined}
        calendario={calendario} mapa={mapa} inicio={inicio}
        verMapa={() => mudarVista(mapa ? "lista" : "mapa")}
        alternar={() => mudarVista(calendario ? "lista" : "calendario")} />
      {zona.aviso && <p className="aviso-local" role="status">{zona.aviso}</p>}
      <AvisoConta conta={conta} />
      {inicio && dados && !erro && destaques.length > 0 &&
        <Destaques pessoal={!!pessoais.length} festas={destaques} conta={conta}
          abrir={(item, notas) => { recordar(); abrir(item, notas); }} />}
      {inicio && dados && !erro && <Categorias festas={dados.categorias} conta={conta}
        abrir={(item, notas) => { recordar(); abrir(item, notas); }}
        escolher={categoria => { recordar(); aplicar({ categoria }); }} />}
      <div id="resultados" tabIndex={-1}>
        {aguardarConta ? !conta.falhaFavoritos && <p role="status">A carregar favoritos…</p> :
          erro ? <div className="estado" role="alert">
          <p>{erro}</p><Botao variante="principal" onClick={() => repetir(t => t + 1)}>Tentar novamente</Botao>
          <Botao variante="texto" onClick={limpar}>Repor pesquisa</Botao>
        </div> : !dados ? <p role="status">A carregar festas…</p> :
          !dados.resultados.length ? <div className="estado" role="status">
            {favoritas && !conta.ids.length ? <>
              <h2>Ainda não guardaste festas</h2>
              <p>Usa o coração na fotografia para guardar uma festa {conta.utilizador ? "na tua conta" : "neste dispositivo"}.</p>
              <Botao variante="principal" onClick={() => aplicar(inicial)}>Explorar festas</Botao>
            </> : <>
              <h2>Não encontrámos festas</h2>
              <p>{zona.ids ? "Não há festas nesta área. Experimenta ver todo o país." :
                "Experimenta outra localidade ou escolhe um ano nos filtros para consultar o arquivo."}</p>
              <Botao variante="principal" onClick={limpar}>Ver todas</Botao>
            </>}
          </div> : <>
            {inicio && <div className="titulo-colecao"><h2>Todas as festas</h2>
              <span>{dados.total} edições</span></div>}
            <span className="sr" role="status">{dados.total} resultados{f.ano && " em " + f.ano}</span>
            {calendario ? <CalendarioEdicoes edicoes={dados.resultados} aoAbrir={abrir}
              key={consulta} inicio={f.inicio} fim={f.fim} /> :
            mapa ? <Suspense fallback={<p>A abrir o mapa…</p>}><Mapa festas={dados.resultados} abrir={abrir} /></Suspense> :
              <ListaFestas key={consulta} consulta={consulta} dados={dados} conta={conta}
                mostrarAno={!f.ano} abrir={abrir} />}
          </>}
      </div>
    </main>}
    <footer className="largura">Festas da Terrinha{!detalhe && !painel && f.ano && " — Calendário de " + f.ano}</footer>
    {janela && <Dialogo titulo={janela === "conta" ? (conta.utilizador ? "A minha conta" : "Entrar") :
      janela === "datas" ? "Quando?" : janela === "local" ? "Onde?" : "Filtros"} fechar={() => mostrar(null)}>
      {janela === "conta" ? <ContaForm conta={conta} fechar={() => mostrar(null)} /> :
        <EscolherFiltros atuais={f} areas={dados?.areas ?? []} anos={dados?.anos ?? [2026]} localidade={conta.utilizador?.localidade} modo={janela}
          aplicar={v => {
            if (janela === "local" || v.concelho || v.distrito) zona.limpar();
            aplicar({ ...v, q: texto.trim() });
          }} />}
    </Dialogo>}

  </>;
}

createRoot(document.getElementById("root")!).render(<App />);
