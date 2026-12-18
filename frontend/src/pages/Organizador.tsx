import { organizacao } from "../services/organizacao";
import { useConta } from "../contexts/ContaContext";
import { PainelOrganizador } from "../components/organizacao/Painel";
import EditorCartaz from "../cartaz/EditorCartaz";
import EditorMultimedia from "../cartaz/EditorMultimedia";
import { Botao } from "../components/ui/Botao";
import { useEffect, useRef, useState } from "react";
import { pedido, type Festa } from "../api";
import { categorias, datas } from "../pesquisa";
import { Dialogo } from "../components/ui/Dialogo";
import { AcessoOrganizador } from "../components/AcessoOrganizador";
import { DataCivil } from "../components/ui/DataCivil";
import { AvisoConta } from "../components/Festa";

const base = organizacao.gestao;

export function Organizador({ entrar }: { entrar: () => void }) {
  const conta = useConta();
  const [programa, escolherPrograma] = useState<Festa>();
  const [ativa, selecionar] = useState<number>();
  const [lista, definirEdicoes] = useState<Festa[]>();
  const [edicao, editar] = useState<Festa | null>();
  const [anterior, escolher] = useState<Festa>();
  const [erro, definirErro] = useState("");
  const [ocupado, definirOcupado] = useState(false);
  const [versao, atualizar] = useState(0);
  const [inicio, desde] = useState("");
  const [fim, ate] = useState("");
  const mensagemErro = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (erro && mensagemErro.current) {
      mensagemErro.current.focus({ preventScroll: true });
      mensagemErro.current.scrollIntoView({ block: "center" });
    }
  }, [erro]);
  useEffect(() => {
    definirEdicoes(undefined);
    definirErro("");
    if (!conta.utilizador?.organizador) return;
    const controlador = new AbortController();
    pedido<Festa[]>(base, { signal: controlador.signal })
      .then((valor) => {
        if (!controlador.signal.aborted) definirEdicoes(valor);
      })
      .catch(() => {
        if (!controlador.signal.aborted) definirErro("Não foi possível ler as edições.");
      });
    return () => controlador.abort();
  }, [conta.utilizador, versao]);
  function abrir(item: Festa | null, origem?: Festa) {
    definirErro("");
    editar(item);
    escolher(origem);
    desde(item?.data_inicio ?? "");
    ate(item?.data_fim ?? "");
  }
  return (
    <main className="largura gestao" id="resultados">
      {!conta.utilizador?.organizador && <h1>Área do organizador</h1>}
      <AvisoConta />
      {conta.ocupado && !conta.utilizador ? (
        <p role="status">A carregar conta…</p>
      ) : !conta.utilizador ? (
        <Botao variante="principal" onClick={entrar}>
          Entrar
        </Botao>
      ) : !conta.utilizador.organizador ? (
        <AcessoOrganizador />
      ) : !lista ? (
        erro ? (
          <div role="alert">
            {erro}
            <Botao variante="texto" onClick={() => atualizar((n) => n + 1)}>
              Tentar novamente
            </Botao>
          </div>
        ) : (
          <p role="status">A carregar edições…</p>
        )
      ) : (
        <>
          <PainelOrganizador
            lista={lista}
            abrir={abrir}
            programa={escolherPrograma}
            ativa={ativa}
            selecionar={selecionar}
            atualizar={() => {
              definirEdicoes(undefined);
              atualizar((n) => n + 1);
            }}
          />
          {programa && (
            <Dialogo
              titulo={programa.nome_festa + " " + programa.ano}
              classe="programa"
              fechar={() => {
                escolherPrograma(undefined);
                atualizar((n) => n + 1);
              }}
            >
              <p>
                {datas(programa.data_inicio, programa.data_fim)} em {programa.localidade} · Hora de
                Lisboa
              </p>
              <EditorCartaz edicao={programa} csrf={conta.csrf!} />
              <EditorMultimedia edicao={programa} csrf={conta.csrf!} />
            </Dialogo>
          )}
          {edicao !== undefined && (
            <Dialogo
              titulo={edicao ? "Editar edição" : (anterior?.nome_festa ?? "Criar festa")}
              fechar={() => editar(undefined)}
            >
              <form
                className="opcoes"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const campos = Object.fromEntries(new FormData(e.currentTarget));
                  definirOcupado(true);
                  try {
                    const guardada = await pedido<{ id: number }>(
                      base + (edicao ? edicao.id + "/" : ""),
                      {
                        method: edicao ? "PUT" : "POST",
                        headers: { "Content-Type": "application/json", "X-CSRFToken": conta.csrf! },
                        body: JSON.stringify({
                          ...campos,
                          preco: campos.preco || null,
                          festa: anterior?.festa,
                        }),
                      },
                    );
                    selecionar(guardada.id);
                    editar(undefined);
                    atualizar((n) => n + 1);
                  } catch (e) {
                    definirErro(
                      e instanceof Error
                        ? e.message
                        : "Não foi possível guardar. Confirma os dados.",
                    );
                  } finally {
                    definirOcupado(false);
                  }
                }}
              >
                {!edicao && !anterior && (
                  <>
                    <label>
                      Nome da festa
                      <input name="nome" required maxLength={160} />
                    </label>
                    <label>
                      Categoria
                      <select name="categoria">
                        {categorias.map((controlador) => (
                          <option key={controlador}>{controlador}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Localidade
                      <input name="localidade" required maxLength={120} />
                    </label>
                    <label>
                      Concelho
                      <input name="concelho" required maxLength={120} />
                    </label>
                    <label>
                      Distrito ou região autónoma
                      <input name="distrito" required maxLength={120} />
                    </label>
                    <label>
                      Descrição
                      <textarea name="descricao" rows={3} />
                    </label>
                  </>
                )}
                <div className="datas">
                  <DataCivil
                    nome="Início"
                    campo="data_inicio"
                    valor={inicio}
                    mudar={desde}
                    min="1900-01-01"
                    max="2200-12-31"
                    required
                  />
                  <DataCivil nome="Fim" campo="data_fim" valor={fim} mudar={ate} required />
                </div>
                <label>
                  Recinto
                  <input
                    name="recinto"
                    defaultValue={(edicao ?? anterior)?.recinto}
                    required
                    maxLength={180}
                  />
                </label>
                <div className="datas">
                  <label>
                    Latitude
                    <input
                      type="number"
                      step="0.000001"
                      min="-90"
                      max="90"
                      name="latitude"
                      defaultValue={(edicao ?? anterior)?.latitude}
                      required
                    />
                  </label>
                  <label>
                    Longitude
                    <input
                      type="number"
                      step="0.000001"
                      min="-180"
                      max="180"
                      name="longitude"
                      defaultValue={(edicao ?? anterior)?.longitude}
                      required
                    />
                  </label>
                </div>
                <label>
                  Preço em euros (0 para entrada livre)
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    name="preco"
                    defaultValue={edicao?.preco ?? ""}
                  />
                </label>
                <p>Depois de guardar, a edição fica em análise até ser aprovada.</p>
                {erro && (
                  <p role="alert" tabIndex={-1} ref={mensagemErro}>
                    {erro}
                  </p>
                )}
                <div className="acoes">
                  <Botao type="submit" disabled={ocupado} variante="principal">
                    Enviar para aprovação
                  </Botao>
                </div>
              </form>
            </Dialogo>
          )}
        </>
      )}
    </main>
  );
}
