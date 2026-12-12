import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { obterEdicoes, obterFavoritos, guardarFavorito, removerFavorito, type EdicaoFesta, type Favorito } from "./api";
import EditarPerfil from "./EditarPerfil";
import "./styles.css";

const moeda = new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR" });
const data = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function dataCivil(valor: string) {
  return data.format(new Date(valor + "T00:00:00Z"));
}

function App() {
  const [edicoes, setEdicoes] = useState<EdicaoFesta[] | null>(null);
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const pedido = new AbortController();
    setErro(false);
    setEdicoes(null);
    obterEdicoes(pedido.signal)
      .then(setEdicoes)
      .catch(() => { if (!pedido.signal.aborted) setErro(true); });
    return () => pedido.abort();
  }, [tentativa]);

  const [favoritos, setFavoritos] = useState<Favorito[] | null>(null);

  function carregarFavoritos() {
    obterFavoritos().then(setFavoritos).catch(() => setFavoritos(null));
  }

  useEffect(() => { carregarFavoritos(); }, []);

  function alternarFavorito(edicao: number) {
    const guardada = favoritos?.some(f => f.edicao === edicao);
    const pedido = guardada ? removerFavorito(edicao) : guardarFavorito(edicao);
    pedido.then(carregarFavoritos).catch(() => alert("Não foi possível atualizar os favoritos."));
  }

  return (
    <>
      <header>Rota do Arraial</header>
      <main>
        <h1>Explorar festas</h1>
        {erro ? (
          <p role="alert">Não foi possível consultar as edições. <button onClick={() => setTentativa(n => n + 1)}>Tentar novamente</button></p>
        ) : edicoes === null ? (
          <p role="status">A carregar edições…</p>
        ) : edicoes.length === 0 ? (
          <p>Ainda não há edições aprovadas.</p>
        ) : (
          <ul>{edicoes.map(edicao => (
            <li key={edicao.id}>
              <time dateTime={edicao.data_inicio}>{dataCivil(edicao.data_inicio)}</time>
              <h2>{edicao.nome_festa}</h2>
              <p>{edicao.recinto}, {edicao.localidade}</p>
              <p>{Number(edicao.preco) === 0 ? "Entrada livre" : moeda.format(Number(edicao.preco))}</p>
              {favoritos && (
                <button onClick={() => alternarFavorito(edicao.id)}>
                  {favoritos.some(f => f.edicao === edicao.id) ? "Remover dos favoritos" : "Guardar nos favoritos"}
                </button>
              )}
            </li>
          ))}</ul>
        )}
        {favoritos === null ? (
          <p>Entra na tua conta para guardares edições favoritas.</p>
        ) : (
          <section>
            <h2>Os meus favoritos</h2>
            {favoritos.length === 0 ? (
              <p>Ainda não guardaste nenhuma edição.</p>
            ) : (
              <ol>{favoritos.map(f => <li key={f.id}>{f.nome_festa}</li>)}</ol>
            )}
          </section>
        )}
        <EditarPerfil />
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
