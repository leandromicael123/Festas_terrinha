import { useConta } from "./contexts/ContaContext";
import { useNavegacao } from "./hooks/useNavegacao";
import { usePesquisa } from "./hooks/usePesquisa";
import { datas, favoritosIniciais, inicial } from "./pesquisa";
import { Edicao } from "./pages/Edicao";
import { Organizador } from "./pages/Organizador";
import { Pesquisa } from "./pages/Pesquisa";
import { PaginaPublica } from "./components/organizacao/Pagina";
import { ContaForm } from "./components/ContaForm";
import { Dialogo } from "./components/ui/Dialogo";
import { EscolherFiltros } from "./components/EscolherFiltros";
import { Cabecalho } from "./components/Cabecalho";

export function App() {
  const conta = useConta();
  const navegacao = useNavegacao();
  const pesquisa = usePesquisa(navegacao);
  const { zona, dados } = pesquisa;
  const {
    filtros,
    favoritas,
    aplicar,
    janela,
    mostrar,
    ir,
    texto,
    escrever,
    detalhe,
    painel,
    mapa,
    abrir,
    caminho,
    voltar,
    pagina,
  } = navegacao;
  const data = datas(filtros.inicio, filtros.fim);
  function limpar() {
    zona.limpar();
    aplicar(favoritas ? favoritosIniciais : inicial);
  }
  const nome = conta.utilizador?.username.split("@")[0] || "Entrar";
  return (
    <>
      <a className="saltar" href="#resultados">
        Saltar para os resultados
      </a>
      <Cabecalho
        nome={nome}
        texto={texto}
        escrever={escrever}
        mostrar={mostrar}
        ir={ir}
        destino={detalhe || painel ? null : mapa ? "mapa" : favoritas ? "favoritos" : "explorar"}
        local={zona.ids ? "A minha zona" : filtros.concelho || filtros.distrito || "Todo o país"}
        data={data}
        comData={Boolean(filtros.inicio || filtros.fim)}
        pesquisar={() => aplicar({ q: texto.trim() })}
      />
      {detalhe ? (
        <Edicao abrir={abrir} key={caminho} entrar={() => mostrar("conta")} voltar={voltar} />
      ) : pagina ? (
        <PaginaPublica chave={pagina[1]} abrir={abrir} />
      ) : painel ? (
        <Organizador key={conta.utilizador?.id} entrar={() => mostrar("conta")} />
      ) : (
        <Pesquisa navegacao={navegacao} pesquisa={pesquisa} limpar={limpar} />
      )}
      <footer className="largura">
        Festas da Terrinha{!detalhe && !painel && filtros.ano && " — Calendário de " + filtros.ano}
      </footer>
      {janela && (
        <Dialogo
          titulo={
            janela === "conta"
              ? conta.utilizador
                ? "A minha conta"
                : "Entrar"
              : janela === "datas"
                ? "Quando?"
                : janela === "local"
                  ? "Onde?"
                  : "Filtros"
          }
          fechar={() => mostrar(null)}
        >
          {janela === "conta" ? (
            <ContaForm fechar={() => mostrar(null)} />
          ) : (
            <EscolherFiltros
              atuais={filtros}
              areas={dados?.areas ?? []}
              anos={dados?.anos ?? [2026]}
              localidade={conta.utilizador?.localidade}
              modo={janela}
              aplicar={(v) => {
                if (janela === "local" || v.concelho || v.distrito) zona.limpar();
                aplicar({ ...v, q: texto.trim() });
              }}
            />
          )}
        </Dialogo>
      )}
    </>
  );
}
