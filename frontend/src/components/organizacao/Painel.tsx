import { organizacao } from "../../services/organizacao";
import { useConta } from "../../contexts/ContaContext";
import { useState } from "react";
import { ArrowUpRight, Braces, CalendarDays, Image, MapPin, Pencil, Plus } from "lucide-react";
import { pedido, type Festa } from "../../api";
import { datas } from "../../pesquisa";
import { Botao } from "../ui/Botao";
import { Dialogo } from "../ui/Dialogo";
import { Atividade } from "./Atividade";
import { EditorPagina } from "./EditorPagina";

type Props = {
  lista: Festa[];
  ativa?: number;
  abrir: (item: Festa | null, origem?: Festa) => void;
  programa: (item: Festa) => void;
  selecionar: (id: number) => void;
  atualizar: () => void;
};

function Importar({
  csrf,
  fechar,
  guardar,
}: {
  csrf: string;
  fechar: () => void;
  guardar: (id: number) => void;
}) {
  const [erro, avisar] = useState("");
  const [texto, escrever] = useState("");
  const [ocupado, bloquear] = useState(false);
  return (
    <Dialogo
      titulo="Importar pela API"
      fechar={() => {
        if (!ocupado) fechar();
      }}
    >
      <form
        className="opcoes"
        onSubmit={async (e) => {
          e.preventDefault();
          bloquear(true);
          avisar("");
          try {
            const lote = JSON.parse(texto);
            const linhas = Array.isArray(lote) ? lote : [lote];
            if (
              !linhas.length ||
              linhas.length > 30 ||
              linhas.some((x) => !x || typeof x !== "object" || Array.isArray(x))
            ) {
              avisar("Indica entre 1 e 30 objetos JSON.");
              return;
            }
            const criadas = await pedido<{ id: number }[]>(organizacao.gestao, {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-CSRFToken": csrf },
              body: JSON.stringify(linhas),
            });
            guardar(criadas[0].id);
          } catch (e) {
            avisar(
              e instanceof SyntaxError
                ? "JSON inválido. Confirma as vírgulas e as aspas."
                : e instanceof Error
                  ? e.message
                  : "Não foi possível importar.",
            );
          } finally {
            bloquear(false);
          }
        }}
      >
        <p>Envia até 30 festas diferentes para aprovação. Se uma falhar, o lote fica por gravar.</p>
        <details>
          <summary>Formato do pedido</summary>
          <code>POST {organizacao.gestao}</code>
          <p>
            Usa a tua sessão e o cabeçalho X-CSRFToken. Cada objeto deve ter nome, categoria,
            localidade, concelho, distrito, data_inicio e data_fim (AAAA-MM-DD), recinto, latitude e
            longitude. Podes incluir preco e descricao.
          </p>
        </details>
        <label>
          Ficheiro JSON
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 500000) {
                avisar("Escolhe um ficheiro até 500 kB.");
                escrever("");
                return;
              }
              try {
                escrever(await f.text());
                avisar("");
              } catch {
                avisar("Não foi possível ler o ficheiro.");
              }
            }}
          />
        </label>
        <label>
          Dados JSON
          <textarea
            rows={8}
            required
            maxLength={500000}
            spellCheck={false}
            value={texto}
            onChange={(e) => escrever(e.target.value)}
          />
        </label>
        {erro && <p role="alert">{erro}</p>}
        <Botao variante="principal" type="submit" disabled={ocupado}>
          Enviar para aprovação
        </Botao>
      </form>
    </Dialogo>
  );
}

export function PainelOrganizador({ lista, abrir, programa, ativa, selecionar, atualizar }: Props) {
  const conta = useConta();
  const [editor, editar] = useState(false);
  const [api, importar] = useState(false);
  const festa = lista.find((f) => f.id === ativa) ?? lista[0];
  return (
    <div className="painel-org">
      <div className="linha-org topo-org">
        <h1>Área do organizador</h1>
        {!editor && (
          <div className="acoes-org">
            <Botao variante="contorno" onClick={() => importar(true)}>
              <Braces size={19} />
              Importar pela API
            </Botao>
            <Botao variante="principal" onClick={() => abrir(null)}>
              <Plus size={19} />
              Criar festa
            </Botao>
          </div>
        )}
      </div>
      <nav className="abas-org" aria-label="Gestão">
        <Botao aria-pressed={!editor} onClick={atualizar}>
          As minhas festas
        </Botao>
        <Botao aria-pressed={editor} onClick={() => editar(true)}>
          Editar página pública
        </Botao>
        <a href={"/organizadores/conta-" + conta.utilizador!.id}>
          Ver página pública <ArrowUpRight size={17} />
        </a>
      </nav>
      {editor ? (
        <EditorPagina lista={lista} csrf={conta.csrf!} />
      ) : !festa ? (
        <p className="vazio-org">
          Ainda não criaste nenhuma edição. Cria a primeira festa ou importa um ficheiro JSON.
        </p>
      ) : (
        <>
          {lista.length > 1 && (
            <label className="escolha-org">
              Escolher edição
              <select value={festa.id} onChange={(e) => selecionar(Number(e.target.value))}>
                {lista.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nome_festa} · {f.ano}
                  </option>
                ))}
              </select>
            </label>
          )}
          <article className="linha-org evento-org">
            <div>
              <h2>
                {festa.nome_festa} {festa.ano}
              </h2>
              <div className="metadados-org">
                <span>
                  <CalendarDays size={16} />
                  {datas(festa.data_inicio, festa.data_fim)}
                </span>
                <span>
                  <MapPin size={16} />
                  {festa.localidade}
                </span>
                {festa.aprovada ? (
                  <a href={"/edicoes/" + festa.id}>Ver edição publicada</a>
                ) : (
                  <strong>A aguardar aprovação</strong>
                )}
              </div>
            </div>
            <div className="acoes-org">
              <Botao onClick={() => abrir(festa)}>
                <Pencil size={16} />
                Editar edição
              </Botao>
              <Botao onClick={() => programa(festa)}>
                <Image size={16} />
                Cartaz e multimédia
              </Botao>
              <Botao onClick={() => abrir(null, festa)}>
                <Plus size={17} />
                Criar edição de outro ano
              </Botao>
            </div>
          </article>
          <Atividade key={festa.id} festa={festa} csrf={conta.csrf!} />
        </>
      )}
      {api && (
        <Importar
          csrf={conta.csrf!}
          fechar={() => importar(false)}
          guardar={(id) => {
            importar(false);
            selecionar(id);
            atualizar();
          }}
        />
      )}
    </div>
  );
}
