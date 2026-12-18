import { organizacao } from "../../services/organizacao";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { pedido, type Festa } from "../../api";
import { Botao } from "../ui/Botao";
import { Conteudo, type Perfil, type Bloco } from "./Pagina";

const base = organizacao.pagina;
const tipos = { texto: "Texto", categoria: "Categoria", destaque: "Festa em destaque" };

export function EditorPagina({ lista, csrf }: { lista: Festa[]; csrf: string }) {
  const [perfil, definir] = useState<Perfil>();
  const [erro, avisar] = useState("");
  const [tentativa, repetir] = useState(0);
  const [ocupado, bloquear] = useState(false);
  const [gravado, confirmar] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    avisar("");
    pedido<Perfil>(base, { signal: c.signal })
      .then((p) => {
        if (!c.signal.aborted) definir(p);
      })
      .catch(() => {
        if (!c.signal.aborted) avisar("Não foi possível carregar a página.");
      });
    return () => c.abort();
  }, [tentativa]);
  if (!perfil)
    return erro ? (
      <p role="alert">
        {erro}{" "}
        <Botao variante="texto" onClick={() => repetir((n) => n + 1)}>
          Tentar novamente
        </Botao>
      </p>
    ) : (
      <p role="status">A carregar editor…</p>
    );
  const { blocos } = perfil;
  const publicadas = lista.filter((f) => f.aprovada);
  const categorias = [...new Set(lista.map((f) => f.categoria))];
  const opcoes = (tipo: Bloco["tipo"]) =>
    tipo === "categoria"
      ? categorias.map((c) => [c, c])
      : lista.map((f) => [
          String(f.id),
          f.nome_festa + " " + f.ano + (f.aprovada ? "" : " (em análise)"),
        ]);
  const mudar = (alteracao: Partial<Perfil>) => {
    definir({ ...perfil, ...alteracao });
    confirmar(false);
    avisar("");
  };
  function mover(i: number, destino: number) {
    const novos = [...blocos];
    novos.splice(destino, 0, ...novos.splice(i, 1));
    mudar({ blocos: novos });
  }
  function alterar(i: number, novos: Partial<Bloco>) {
    mudar({ blocos: blocos.map((b, j) => (i === j ? { ...b, ...novos } : b)) });
  }
  return (
    <div className="editor-org">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          bloquear(true);
          avisar("");
          confirmar(false);
          try {
            definir(
              await pedido<Perfil>(base, {
                method: "PUT",
                headers: { "Content-Type": "application/json", "X-CSRFToken": csrf },
                body: JSON.stringify(perfil),
              }),
            );
            confirmar(true);
          } catch (e) {
            avisar(e instanceof Error ? e.message : "Não foi possível publicar.");
          } finally {
            bloquear(false);
          }
        }}
      >
        <fieldset disabled={ocupado}>
          <legend>Identidade da organização</legend>
          <label>
            Nome público
            <input
              required
              maxLength={120}
              value={perfil.nome}
              onChange={(e) => mudar({ nome: e.target.value })}
            />
          </label>
          <label>
            Apresentação
            <textarea
              rows={3}
              maxLength={1000}
              value={perfil.descricao}
              onChange={(e) => mudar({ descricao: e.target.value })}
            />
          </label>
          <label>
            Localidade
            <input
              maxLength={120}
              value={perfil.localidade}
              onChange={(e) => mudar({ localidade: e.target.value })}
            />
          </label>
          <label>
            Site oficial
            <input
              type="url"
              pattern="https://.+"
              placeholder="https://"
              maxLength={200}
              value={perfil.site}
              onChange={(e) => mudar({ site: e.target.value })}
            />
          </label>
          <label>
            Cor da página
            <select value={perfil.cor} onChange={(e) => mudar({ cor: e.target.value })}>
              <option value="verde">Verde manjerico</option>
              <option value="azul">Azul azulejo</option>
              <option value="vinho">Vinho</option>
            </select>
          </label>
        </fieldset>
        <fieldset disabled={ocupado}>
          <legend>Blocos da página</legend>
          <p>As festas em análise só aparecem depois de aprovadas.</p>
          {blocos.map((b, i) => (
            <div className="bloco-org" key={i}>
              <div className="linha-org">
                <strong>{tipos[b.tipo]}</strong>
                <div>
                  <Botao
                    variante="icone"
                    disabled={!i}
                    aria-label="Subir bloco"
                    onClick={() => mover(i, i - 1)}
                  >
                    <ArrowUp size={18} />
                  </Botao>
                  <Botao
                    variante="icone"
                    disabled={i === blocos.length - 1}
                    aria-label="Descer bloco"
                    onClick={() => mover(i, i + 1)}
                  >
                    <ArrowDown size={18} />
                  </Botao>
                  <Botao
                    variante="icone"
                    aria-label="Remover bloco"
                    onClick={() => mudar({ blocos: blocos.filter((_, j) => j !== i) })}
                  >
                    <Trash2 size={18} />
                  </Botao>
                </div>
              </div>
              <label>
                Título do bloco
                <input
                  required
                  maxLength={90}
                  value={b.titulo}
                  onChange={(e) => alterar(i, { titulo: e.target.value })}
                />
              </label>
              {b.tipo === "texto" ? (
                <label>
                  Conteúdo
                  <textarea
                    required
                    rows={3}
                    maxLength={800}
                    value={b.valor}
                    onChange={(e) => alterar(i, { valor: e.target.value })}
                  />
                </label>
              ) : (
                <label>
                  {tipos[b.tipo]}
                  <select
                    required
                    value={b.valor}
                    onChange={(e) => alterar(i, { valor: e.target.value })}
                  >
                    {opcoes(b.tipo).map(([v, n]) => (
                      <option key={v} value={v}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          ))}
          <div className="acoes-org">
            {(Object.keys(tipos) as Bloco["tipo"][]).map((tipo) => {
              const livre = opcoes(tipo).find(
                ([v]) => !blocos.some((b) => b.tipo === tipo && b.valor === v),
              );
              return (
                <Botao
                  variante="contorno"
                  key={tipo}
                  disabled={blocos.length >= 12 || (tipo !== "texto" && !livre)}
                  onClick={() =>
                    mudar({
                      blocos: [
                        ...blocos,
                        {
                          tipo,
                          titulo:
                            tipo === "categoria"
                              ? livre![0]
                              : tipo === "texto"
                                ? ""
                                : "Em destaque",
                          valor: tipo === "texto" ? "" : livre![0],
                        },
                      ],
                    })
                  }
                >
                  <Plus size={16} />
                  {tipos[tipo]}
                </Botao>
              );
            })}
          </div>
        </fieldset>
        {erro && <p role="alert">{erro}</p>}
        {gravado && <p role="status">Página publicada.</p>}
        <Botao disabled={ocupado} variante="principal" type="submit">
          Publicar alterações
        </Botao>
      </form>
      <section className="previa-org">
        <h3>Pré-visualização</h3>
        <Conteudo
          perfil={perfil}
          festas={publicadas}
          hoje={new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Lisbon" }).format(new Date())}
        />
      </section>
    </div>
  );
}
