import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Calendar, ChevronDown, Heart, List, Map as MapaIcone, MapPin, Search, SlidersHorizontal, UserRound, X } from "lucide-react";
import { pedido, pesquisar, type Festa, type Resultados } from "./api";
import { categorias, datas, inicial, lerFiltros, ordens, parametros, type Filtros } from "./pesquisa";
import { useConta } from "./useConta";
import { Edicao } from "./components/Edicao";
import { Organizador } from "./components/Organizador";
import { Pontuacao } from "./components/Avaliacoes";
import { Destaques } from "./components/Destaques";
import { ContaForm, Dialogo, EscolherFiltros, Foto, Guardar } from "./components/Dialogo";
import "@fontsource/anton/latin.css";
import "@fontsource/bree-serif/latin.css";
import "@fontsource-variable/archivo";
import "./styles.css";
import "./descoberta.css";
import "./edicao.css";

const Mapa = lazy(() => import("./components/Mapa"));
type Janela = "datas" | "filtros" | "conta" | null;

function App() {
  const [f, definir] = useState(() => lerFiltros(location.search));
  const [texto, escrever] = useState(f.q);
  const [janela, mostrar] = useState<Janela>(null);
  const [caminho, navegar] = useState(location.pathname);
  const detalhe = /^\/(festas|edicoes)\/\d+\/?$/.test(caminho);
  const painel = caminho === "/organizador";
  const abrir = useCallback((item: Festa, reviews = false) => {
    const destino = "/edicoes/" + item.id;
    history.pushState({ origem: location.search }, "", destino + (reviews ? "#avaliacoes" : ""));
    navegar(destino);
    window.scrollTo(0,0);
  }, []);
  const [sugestoes, sugerir] = useState<Festa[]>([]);
  const [mapa, verMapa] = useState(false);
  const [dados, receber] = useState<Resultados>();
  const [erro, avisar] = useState("");
  const [tentativa, repetir] = useState(0);
  const conta = useConta();
  const consulta = parametros(f, conta.ids);
  const favoritas = Boolean(f.favoritos);

  useEffect(() => {
    function voltar() {
      const filtros = lerFiltros(location.search);
      definir(filtros);
      escrever(filtros.q);
      navegar(location.pathname);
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
  }, [conta.utilizador?.id, conta.ids, detalhe, painel, consulta]);

  useEffect(() => receber(undefined), [consulta]);

  useEffect(() => {
    if (detalhe || painel) return;
    const pedido = new AbortController();
    avisar("");
    pesquisar(consulta, pedido.signal)
      .then(valor => { if (!pedido.signal.aborted) receber(valor); })
      .catch(e => { if (!pedido.signal.aborted) avisar(e.message); });
    return () => pedido.abort();
  }, [consulta, tentativa, detalhe, painel]);

  function aplicar(alteracoes: Partial<Filtros>) {
    const novos = { ...f, pagina: "1", ...alteracoes };
    const nova = parametros(novos);
    if (caminho !== "/" || nova !== location.search.slice(1)) history.pushState(null, "", "/" + (nova ? "?" + nova : ""));
    navegar("/");
    if (detalhe || painel) window.scrollTo(0,0);
    definir(novos);
    escrever(novos.q);
    mostrar(null);
  }

  const data = datas(f.inicio, f.fim);
  const ativos: [string, Partial<Filtros>][] = [
    [f.q, { q: "" }],
    [f.inicio || f.fim ? data : "", { inicio: "", fim: "" }],
    [f.ano !== "2026" ? f.ano : "", { ano:"2026", inicio:"", fim:"" }],
    [f.concelho, { concelho: "" }],
    [f.nota ? f.nota.replace(".", ",") + " estrelas ou mais" : "", { nota: "" }],
    [f.distrito, { distrito: "" }],
    [f.entrada === "livre" ? "Entrada livre" : f.entrada ? "Entrada paga" : "", { entrada: "" }],
  ];
  const filtrar = ativos.some(([valor]) => valor);
  const limpar = () => aplicar({ ...inicial, favoritos: f.favoritos });
  const nome = conta.utilizador?.username || "Entrar";
  const paginas = Math.ceil((dados?.total || 0) / 12);
  const pagina = Number(f.pagina);
  const voltar = () => {
    if (history.state?.origem != null) history.back();
    else location.assign("/" + (history.state?.origem || ""));
  };
  return <>
    <a className="saltar" href="#resultados">Saltar para os resultados</a>
    <header>
      <div className="barra largura">
        <a className="marca" href="/" aria-label="Festas da Terrinha">
          <img src="/manjerico.svg" alt="" /><span>Festas da<br />Terrinha</span>
        </a>
        <form className="pesquisa" role="search" onSubmit={e => {
          e.preventDefault(); aplicar({ q: texto.trim() });
        }}>
          <label><MapPin /><input type="search" aria-label="Festa ou localidade" maxLength={100}
            placeholder="Festa ou localidade" value={texto} onChange={e => escrever(e.target.value)} /></label>
          <button type="button" className="quando" data-ativo={Boolean(f.inicio || f.fim)}
            aria-label={"Escolher datas, " + data}
            onClick={() => mostrar("datas")}><Calendar /><span>{data}</span></button>
          <button aria-label="Pesquisar" className="lupa"><Search /></button>
        </form>
        <nav aria-label="Conta">
          <button aria-pressed={favoritas} aria-label="Favoritos" onClick={() => {
            aplicar({ ...inicial, favoritos: favoritas ? "" : "1" });
          }}><Heart fill={favoritas ? "currentColor" : "none"} /><span>Favoritos</span></button>
          <button onClick={() => mostrar("conta")} aria-label={nome}><UserRound /><span>{nome}</span></button>
        </nav>
      </div>
    </header>
    {detalhe ? <Edicao key={caminho} conta={conta} entrar={() => mostrar("conta")} voltar={voltar} /> :
      painel ? <Organizador conta={conta} entrar={() => mostrar("conta")} /> :
    <main className="largura">
      <div className="titulo">
        <h1>{favoritas ? "Favoritos" : "Festas e romarias em Portugal"}</h1>
        <button className="principal ver-mapa" onClick={() => verMapa(!mapa)}>
          {mapa ? <List /> : <MapaIcone />}
          <span>{mapa ? "Ver lista" : "Ver no mapa"}</span>
          <b aria-hidden="true">{mapa ? "Lista" : "Mapa"}</b>
        </button>
      </div>
      {!mapa && !favoritas && !consulta && !!(sugestoes.length || dados?.destaques.length) &&
        <Destaques pessoal={!!sugestoes.length} festas={sugestoes.length ? sugestoes : dados!.destaques} conta={conta} abrir={abrir} />}
      <div className="ferramentas">
        <div className="categorias" role="group" aria-label="Categorias">
          {["", ...categorias].map(c => <button key={c} aria-pressed={f.categoria === c}
            onClick={() => aplicar({ categoria: c })}>{c || "Todas"}</button>)}
        </div>
        <div className="controlos">
          <button className="filtros" onClick={() => mostrar("filtros")}><SlidersHorizontal />Filtros</button>
          <label className="ordem">
            {ordens[f.ordem as keyof typeof ordens].replace("2026",f.ano)}<ChevronDown />
            <select aria-label="Ordenar por" value={f.ordem} onChange={e => aplicar({ ordem: e.target.value })}>
              {Object.entries(ordens).map(([v, texto]) => <option key={v} value={v}>{texto.replace("2026",f.ano)}</option>)}
            </select>
          </label>
        </div>
      </div>
      {(filtrar || f.categoria || favoritas) && <div className="ativos">
        {dados && <b>{dados.total} {dados.total === 1 ? "festa" : "festas"}</b>}
        {f.categoria && <button className="categoria-ativa" onClick={() => aplicar({ categoria: "" })}
          aria-label={"Remover " + f.categoria}>{f.categoria}<X size={16} /></button>}
        {ativos.map(([valor, mudanca], i) => valor && <button key={i} onClick={() => aplicar(mudanca)}
          aria-label={"Remover " + valor}>{valor}<X size={16} /></button>)}
        {(filtrar || f.categoria) && <button className="limpar" onClick={limpar}>Limpar filtros</button>}
        {favoritas && <button className="limpar" onClick={() => aplicar(inicial)}>Ver todas as festas</button>}
      </div>}
      {conta.erro && <p role="alert">{conta.erro}</p>}
      <div id="resultados" tabIndex={-1}>
        {erro ? <div className="estado" role="alert">
          <p>{erro}</p><button className="principal" onClick={() => repetir(t => t + 1)}>Tentar novamente</button>
          <button className="limpar" onClick={limpar}>Repor pesquisa</button>
        </div> : !dados ? <p role="status">A carregar festas…</p> :
          !dados.resultados.length ? <div className="estado" role="status">
            {favoritas && !conta.ids.length ? <>
              <h2>Ainda não guardaste festas</h2>
              <p>Usa o coração na fotografia para guardar uma festa {conta.utilizador ? "na tua conta" : "neste dispositivo"}.</p>
              <button className="principal" onClick={() => aplicar(inicial)}>Explorar festas</button>
            </> : <>
              <h2>Não encontrámos festas</h2>
              <p>Experimenta outra localidade ou escolhe outras datas de {f.ano}.</p>
              <button className="principal" onClick={limpar}>Ver todas</button>
            </>}
          </div> : <>
            <span className="sr" role="status">{dados.total} resultados em {f.ano}</span>
            {mapa ? <Suspense fallback={<p>A abrir o mapa…</p>}><Mapa festas={dados.resultados} abrir={abrir} /></Suspense> :
              <ul className="grelha">
                {dados.resultados.map(item => <li key={item.id}>
                  <button className="resultado" onClick={() => abrir(item)}>
                    <Foto festa={item} />
                    <strong>{datas(item.data_inicio, item.data_fim)}</strong>
                    <span className="nome">{item.nome_festa}</span>
                    <span className="local"><MapPin />{item.localidade}</span>
                  </button>
                  <button className="ver-opinioes" aria-label={"Avaliações de " + item.nome_festa}
                    onClick={() => abrir(item, true)}><Pontuacao notas={item.notas} /></button>
                  <Guardar festa={item} conta={conta} />
                </li>)}
              </ul>}
            {paginas > 1 && <div className="paginacao">
              <button disabled={pagina === 1} onClick={() => aplicar({ pagina: String(pagina - 1) })}>Anterior</button>
              {pagina} de {paginas}
              <button disabled={pagina === paginas} onClick={() => aplicar({ pagina: String(pagina + 1) })}>Seguinte</button>
            </div>}
          </>}
      </div>
    </main>}
    <footer className="largura">Festas da Terrinha{!detalhe && !painel && " — Calendário de " + f.ano}</footer>
    {janela && <Dialogo titulo={janela === "conta" ? (conta.utilizador ? "A minha conta" : "Entrar") :
      janela === "datas" ? "Quando?" : "Filtros"} fechar={() => mostrar(null)}>
      {janela === "conta" ? <ContaForm conta={conta} fechar={() => mostrar(null)} /> :
        <EscolherFiltros atuais={f} areas={dados?.areas ?? []} anos={dados?.anos ?? [2026]} localidade={conta.utilizador?.localidade} distritos={dados?.distritos ?? []} soData={janela === "datas"}
          aplicar={v => aplicar({ ...v, q: texto.trim() })} />}
    </Dialogo>}

  </>;
}

createRoot(document.getElementById("root")!).render(<App />);
