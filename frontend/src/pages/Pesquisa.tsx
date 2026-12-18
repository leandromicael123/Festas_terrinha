import { lazy, Suspense } from "react";
import { Botao } from "../components/ui/Botao";
import { useConta } from "../contexts/ContaContext";
import { inicial } from "../pesquisa";
import type { useNavegacao } from "../hooks/useNavegacao";
import type { usePesquisa } from "../hooks/usePesquisa";
import CalendarioEdicoes from "../mapa/CalendarioEdicoes";
import { BarraFiltros } from "../components/BarraFiltros";
import { ListaFestas } from "../components/ListaFestas";
import { Categorias } from "../components/Categorias";
import { AvisoConta } from "../components/Festa";
import { Destaques } from "../components/Destaques";

const Mapa = lazy(() => import("../components/Mapa"));
type Props = {
  navegacao: ReturnType<typeof useNavegacao>;
  pesquisa: ReturnType<typeof usePesquisa>;
  limpar: () => void;
};
export function Pesquisa({ navegacao, pesquisa, limpar }: Props) {
  const conta = useConta();
  const { filtros, favoritas, aplicar, mostrar, calendario, mapa, mudarVista, recordar, abrir } =
    navegacao;
  const {
    inicio,
    dados,
    zona,
    permitirPerto,
    erro,
    destaques,
    pessoais,
    aguardarConta,
    repetir,
    consulta,
  } = pesquisa;
  return (
    <main className="largura pesquisa-festas">
      <h1 className="sr">{favoritas ? "Favoritos" : "Procurar festas"}</h1>
      <BarraFiltros
        filtros={filtros}
        total={dados?.total}
        aplicar={aplicar}
        limpar={limpar}
        abrir={() => mostrar("filtros")}
        local={() => mostrar("local")}
        perto={!!zona.ids}
        localizar={permitirPerto && dados ? zona.localizar : undefined}
        calendario={calendario}
        mapa={mapa}
        inicio={inicio}
        verMapa={() => mudarVista(mapa ? "lista" : "mapa")}
        alternar={() => mudarVista(calendario ? "lista" : "calendario")}
      />
      {zona.aviso && (
        <p className="aviso-local" role="status">
          {zona.aviso}
        </p>
      )}
      <AvisoConta />
      {inicio && dados && !erro && destaques.length > 0 && (
        <Destaques
          pessoal={!!pessoais.length}
          festas={destaques}
          abrir={(item, notas) => {
            recordar();
            abrir(item, notas);
          }}
        />
      )}
      {inicio && dados && !erro && (
        <Categorias
          festas={dados.categorias}
          abrir={(item, notas) => {
            recordar();
            abrir(item, notas);
          }}
          escolher={(categoria) => {
            recordar();
            aplicar({ categoria });
          }}
        />
      )}
      <div id="resultados" tabIndex={-1}>
        {aguardarConta ? (
          !conta.falhaFavoritos && <p role="status">A carregar favoritos…</p>
        ) : erro ? (
          <div className="estado" role="alert">
            <p>{erro}</p>
            <Botao variante="principal" onClick={() => repetir((t) => t + 1)}>
              Tentar novamente
            </Botao>
            <Botao variante="texto" onClick={limpar}>
              Repor pesquisa
            </Botao>
          </div>
        ) : !dados ? (
          <p role="status">A carregar festas…</p>
        ) : !dados.resultados.length ? (
          <div className="estado" role="status">
            {favoritas && !conta.ids.length ? (
              <>
                <h2>Ainda não guardaste festas</h2>
                <p>
                  Usa o coração na fotografia para guardar uma festa{" "}
                  {conta.utilizador ? "na tua conta" : "neste dispositivo"}.
                </p>
                <Botao variante="principal" onClick={() => aplicar(inicial)}>
                  Explorar festas
                </Botao>
              </>
            ) : (
              <>
                <h2>Não encontrámos festas</h2>
                <p>
                  {zona.ids
                    ? "Não há festas nesta área. Experimenta ver todo o país."
                    : "Experimenta outra localidade ou escolhe um ano nos filtros para consultar o arquivo."}
                </p>
                <Botao variante="principal" onClick={limpar}>
                  Ver todas
                </Botao>
              </>
            )}
          </div>
        ) : (
          <>
            {inicio && (
              <div className="titulo-colecao">
                <h2>Todas as festas</h2>
                <span>{dados.total} edições</span>
              </div>
            )}
            <span className="sr" role="status">
              {dados.total} resultados{filtros.ano && " em " + filtros.ano}
            </span>
            {calendario ? (
              <CalendarioEdicoes
                edicoes={dados.resultados}
                aoAbrir={abrir}
                key={consulta}
                inicio={filtros.inicio}
                fim={filtros.fim}
              />
            ) : mapa ? (
              <Suspense fallback={<p>A abrir o mapa…</p>}>
                <Mapa festas={dados.resultados} abrir={abrir} />
              </Suspense>
            ) : (
              <ListaFestas
                key={consulta}
                consulta={consulta}
                dados={dados}
                mostrarAno={!filtros.ano}
                abrir={abrir}
              />
            )}
          </>
        )}
      </div>
    </main>
  );
}
