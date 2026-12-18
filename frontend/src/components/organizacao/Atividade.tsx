import { organizacao } from "../../services/organizacao";
import { useEffect, useState } from "react";
import { Eye, Heart, MessageSquare, MousePointerClick, Star, ThumbsUp, Trash2 } from "lucide-react";
import { aspetos, pedido, type Festa, type NotasAspetos, type Publicacao } from "../../api";
import { media } from "../Festa";
import { Botao } from "../ui/Botao";
import { Dialogo } from "../ui/Dialogo";

type Dia = { dia: string; consultas: number; cliques: number };
type Dados = {
  consultas: number;
  cliques: number;
  favoritos: number;
  gostos: number;
  serie: Dia[];
  publicacoes: Publicacao[];
  media: number | null;
  aspetos: NotasAspetos;
  avaliacoes: { autor: string; nota: number; texto: string; resposta: string }[];
};

const data = (dia: string) => dia.slice(8, 10) + "/" + dia.slice(5, 7);

function Grafico({ serie }: { serie: Dia[] }) {
  const max = Math.max(1, ...serie.flatMap((d) => [d.cliques, d.consultas]));
  return (
    <div className="grafico-org">
      {serie.map((d, i) => {
        const texto = data(d.dia) + " · " + d.cliques + " cliques · " + d.consultas + " consultas";
        return (
          <div key={d.dia} role="img" aria-label={texto} title={texto}>
            <div>
              <i style={{ height: (100 * d.cliques) / max + "%" }} />
              <i style={{ height: (100 * d.consultas) / max + "%" }} />
            </div>
            <span>{serie.length === 7 || i === 0 || i === 29 || i === 14 ? data(d.dia) : ""}</span>
          </div>
        );
      })}
    </div>
  );
}

export function Atividade({ festa, csrf }: { festa: Festa; csrf: string }) {
  const base = organizacao.edicao(festa.id);
  const [dias, periodo] = useState(7);
  const [dados, definir] = useState<Dados>();
  const [erro, avisar] = useState("");
  const [tentativa, repetir] = useState(0);
  const [alvo, confirmar] = useState<number>();
  const [ocupado, bloquear] = useState(false);
  const [falha, falhar] = useState("");
  useEffect(() => {
    const c = new AbortController();
    avisar("");
    pedido<Dados>(base + "painel/?dias=" + dias, { signal: c.signal })
      .then((d) => {
        if (!c.signal.aborted) definir(d);
      })
      .catch(() => {
        if (!c.signal.aborted) avisar("Não foi possível carregar as estatísticas.");
      });
    return () => c.abort();
  }, [base, dias, tentativa]);
  if (erro)
    return (
      <p role="alert">
        {erro}{" "}
        <Botao variante="texto" onClick={() => repetir((n) => n + 1)}>
          Tentar novamente
        </Botao>
      </p>
    );
  if (!dados) return <p role="status">A carregar estatísticas…</p>;
  const notas = dados.avaliacoes;
  const total = dados.publicacoes.reduce((s, p) => s + p.comentarios.length, 0);
  const indicadores = [
    { nome: "Cliques", valor: dados.cliques, Icone: MousePointerClick },
    { nome: "Consultas", valor: dados.consultas, Icone: Eye },
    { nome: "Favoritos", valor: dados.favoritos, Icone: Heart },
    { nome: "Gostos", valor: dados.gostos, Icone: ThumbsUp },
    { nome: "Comentários", valor: total, Icone: MessageSquare },
    {
      nome: "Nota média",
      valor: dados.media == null ? "—" : media.format(dados.media),
      Icone: Star,
    },
  ];
  return (
    <>
      <dl className="numeros-org">
        {indicadores.map(({ nome, valor, Icone }) => (
          <div key={nome}>
            <dt>
              <Icone size={18} />
              {nome}
            </dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
      <div className="conteudo-org">
        <section>
          <div className="linha-org">
            <h3>Atividade diária</h3>
            <select
              aria-label="Período do gráfico"
              value={dias}
              onChange={(e) => periodo(Number(e.target.value))}
            >
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
            </select>
          </div>
          <div className="legenda-org">
            <span>Cliques nos cartões</span>
            <span>Consultas da ficha</span>
          </div>
          {dados.serie.some((d) => d.consultas || d.cliques) ? (
            <Grafico serie={dados.serie} />
          ) : (
            <p className="vazio-org">
              {festa.aprovada
                ? "Sem atividade neste período."
                : "O gráfico começa a registar visitas quando a festa for publicada."}
            </p>
          )}
          <details>
            <summary>Como são contados os acessos?</summary>
            <p>
              Os totais incluem visitas repetidas desde o início da contagem. Uma ligação direta à
              ficha conta como consulta. Os teus acessos e os da administração ficam de fora.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Dia</th>
                  <th>Cliques</th>
                  <th>Consultas</th>
                </tr>
              </thead>
              <tbody>
                {dados.serie.map((d) => (
                  <tr key={d.dia}>
                    <td>{data(d.dia)}</td>
                    <td>{d.cliques}</td>
                    <td>{d.consultas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
        <section>
          <h3>Publicações e comentários</h3>
          {!dados.publicacoes.length && <p>Ainda não há publicações nesta edição.</p>}
          {dados.publicacoes.map((p) => (
            <div key={p.id} className="post-org">
              <strong>{p.autor}</strong> · {data(p.data)}
              <p>{p.texto}</p>
              {p.fotos.map((url) => (
                <a key={url} href={url}>
                  <img src={url} alt="Fotografia da publicação" loading="lazy" />
                </a>
              ))}
              {p.comentarios.map((c) => (
                <div key={c.id} className="comentario-org">
                  <div>
                    <strong>{c.autor}</strong>
                    <p>{c.texto}</p>
                  </div>
                  <Botao
                    variante="icone"
                    aria-label={"Remover comentário de " + c.autor}
                    onClick={() => {
                      falhar("");
                      confirmar(c.id);
                    }}
                  >
                    <Trash2 size={18} />
                  </Botao>
                </div>
              ))}
            </div>
          ))}
          <h3>Avaliações ({notas.length})</h3>
          {!notas.length && <p>Ainda não há avaliações nesta edição.</p>}
          {(Object.keys(aspetos) as (keyof typeof aspetos)[]).map((k) => {
            const valor = dados.aspetos?.[k];
            return valor == null ? null : (
              <label key={k} className="nota-org">
                {aspetos[k]}
                <progress max={5} value={valor} />
                <strong>{media.format(valor)}</strong>
              </label>
            );
          })}
          {notas.map((n, i) => (
            <div className="post-org" key={i}>
              <strong>
                {n.autor} · {n.nota}/5
              </strong>
              <p>{n.texto}</p>
              {n.resposta && <p>Resposta da organização — {n.resposta}</p>}
            </div>
          ))}
        </section>
      </div>
      {alvo && (
        <Dialogo
          titulo="Remover comentário?"
          fechar={() => {
            if (!ocupado) confirmar(undefined);
          }}
        >
          <p>
            O comentário deixa de estar visível na festa. A administração mantém o registo para
            moderação.
          </p>
          {falha && <p role="alert">{falha}</p>}
          <div className="linha-org">
            <Botao variante="texto" disabled={ocupado} onClick={() => confirmar(undefined)}>
              Cancelar
            </Botao>
            <Botao
              variante="principal"
              disabled={ocupado}
              onClick={async () => {
                bloquear(true);
                try {
                  await pedido(base + "comentarios/" + alvo + "/", {
                    method: "DELETE",
                    headers: { "X-CSRFToken": csrf },
                  });
                  confirmar(undefined);
                  definir(undefined);
                  repetir((n) => n + 1);
                } catch {
                  falhar("Não foi possível remover este comentário. Tenta novamente.");
                } finally {
                  bloquear(false);
                }
              }}
            >
              Remover comentário
            </Botao>
          </div>
        </Dialogo>
      )}
    </>
  );
}
