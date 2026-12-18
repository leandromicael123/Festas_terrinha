import { organizacao } from "../../services/organizacao";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, MapPin } from "lucide-react";
import { pedido, type Festa } from "../../api";
import { Botao } from "../ui/Botao";
import { CartaoFesta } from "../CartaoFesta";
import { AvisoConta } from "../Festa";
import { datas } from "../../pesquisa";

export type Bloco = { tipo: "texto" | "categoria" | "destaque"; titulo: string; valor: string };
export type Perfil = {
  nome: string;
  descricao: string;
  localidade: string;
  site: string;
  cor: string;
  blocos: Bloco[];
};
type Pagina = Perfil & { festas: Festa[]; hoje: string };
type Acoes = { abrir: (f: Festa, notas?: boolean) => void };

export function Conteudo({
  perfil,
  festas,
  hoje,
  acoes,
}: {
  perfil: Perfil;
  festas: Festa[];
  hoje: string;
  acoes?: Acoes;
}) {
  const usadas = new Set<number>();
  const blocos = perfil.blocos.map(({ tipo, titulo, valor }, i) => {
    if (tipo === "texto")
      return (
        <section key={i}>
          <h2>{titulo}</h2>
          <p>{valor}</p>
        </section>
      );
    const itens = festas.filter((f) =>
      tipo === "categoria" ? f.categoria === valor : String(f.id) === valor,
    );
    itens.forEach((f) => usadas.add(f.id));
    return grupo(titulo, itens, i);
  });
  const restantes = festas.filter((f) => !usadas.has(f.id));
  const proximas = restantes.filter((f) => f.data_fim >= hoje);
  const anteriores = restantes.filter((f) => f.data_fim < hoje).reverse();
  function grupo(titulo: string, itens: Festa[], key: string | number) {
    if (!itens.length) return null;
    return (
      <section key={key}>
        <h2>{titulo}</h2>
        {acoes ? (
          <ul className="grelha">
            {itens.map((f) => (
              <CartaoFesta key={f.id} festa={f} {...acoes} mostrarAno />
            ))}
          </ul>
        ) : (
          itens.map((f) => (
            <p key={f.id}>
              {f.nome_festa} · {datas(f.data_inicio, f.data_fim)} {f.ano}
            </p>
          ))
        )}
      </section>
    );
  }
  return (
    <div className="pagina-org" data-cor={perfil.cor}>
      <div className="sobre-org">
        <div className="identidade-org">
          <span className="monograma-org" aria-hidden="true">
            {Array.from(perfil.nome)[0]?.toLocaleUpperCase("pt-PT")}
          </span>
          <div>
            {acoes ? <h1>{perfil.nome}</h1> : <h2>{perfil.nome}</h2>}
            <div className="metadados-org">
              {perfil.localidade && (
                <span>
                  <MapPin size={16} />
                  {perfil.localidade}
                </span>
              )}
              {perfil.site.startsWith("https://") && (
                <a href={perfil.site}>
                  Site oficial <ArrowUpRight size={16} />
                </a>
              )}
            </div>
          </div>
        </div>
        {perfil.descricao && <p>{perfil.descricao}</p>}
        {festas.length > 0 && (
          <p className="categorias-org">
            {[...new Set(festas.map((f) => f.categoria))].join(" · ")}
          </p>
        )}
      </div>
      <div className="programacao-org">
        {blocos}
        {grupo("Próximas festas", proximas, "proximas")}
        {grupo("Edições anteriores", anteriores, "anteriores")}
        {!festas.length && <p className="vazio-org">Ainda não há festas publicadas.</p>}
      </div>
    </div>
  );
}

export function PaginaPublica({ chave, ...acoes }: Acoes & { chave: string }) {
  const [dados, definir] = useState<Pagina>();
  const [erro, avisar] = useState(false);
  const [tentativa, repetir] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    avisar(false);
    definir(undefined);
    pedido<Pagina>(organizacao.publica(chave), { signal: c.signal })
      .then((p) => {
        if (!c.signal.aborted) definir(p);
      })
      .catch(() => {
        if (!c.signal.aborted) avisar(true);
      });
    return () => c.abort();
  }, [chave, tentativa]);
  return (
    <main className="largura publica-org" id="resultados">
      <a href="/">
        <ArrowLeft size={17} />
        Explorar festas
      </a>
      <AvisoConta />
      {erro ? (
        <p role="alert">
          Página indisponível.{" "}
          <Botao variante="texto" onClick={() => repetir((n) => n + 1)}>
            Tentar novamente
          </Botao>
        </p>
      ) : dados ? (
        <Conteudo perfil={dados} festas={dados.festas} hoje={dados.hoje} acoes={acoes} />
      ) : (
        <p role="status">A carregar a página…</p>
      )}
    </main>
  );
}
