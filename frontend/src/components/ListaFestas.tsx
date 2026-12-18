import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { pesquisar, type Festa, type Resultados } from "../api";
import { CartaoFesta } from "./CartaoFesta";
import { Botao } from "./ui/Botao";

type Props = {
  dados: Resultados;
  consulta: string;
  mostrarAno: boolean;
  abrir: (item: Festa, opinioes?: boolean) => void;
};
const limite = 12;

export function ListaFestas({ dados, consulta, mostrarAno, abrir }: Props) {
  const primeira = Number(new URLSearchParams(consulta).get("pagina") || 1);
  const [extras, juntar] = useState<Festa[]>([]);
  const [pagina, avancar] = useState(primeira);
  const [fim, terminar] = useState(false);
  const [erro, avisar] = useState("");
  const [ocupado, bloquear] = useState(false);
  const sentinela = useRef<HTMLDivElement>(null);
  const ativo = useRef<AbortController | null>(null);
  const retomar = useRef(history.state?.lista);
  const foco = useRef<number | null>(null);
  const lista = useRef<HTMLUListElement>(null);
  const festas = useMemo(() => [...dados.resultados, ...extras], [dados.resultados, extras]);
  const mais = !fim && pagina * limite < dados.total;

  useEffect(
    () => () => {
      ativo.current?.abort();
      ativo.current = null;
    },
    [],
  );

  useLayoutEffect(() => {
    if (foco.current != null) {
      lista.current?.children[foco.current]?.querySelector("button")?.focus();
      foco.current = null;
    }
    const posicao = retomar.current;
    if (posicao && (pagina >= posicao.ate || !mais)) {
      window.scrollTo(0, posicao.y);
      retomar.current = null;
    }
  }, [pagina, mais]);

  const carregar = useCallback(
    async (manual = false) => {
      if (!mais || ativo.current) return;
      const c = new AbortController();
      ativo.current = c;
      bloquear(true);
      avisar("");
      const params = new URLSearchParams(consulta);
      params.set("pagina", String(pagina + 1));
      try {
        const proxima = await pesquisar(params.toString(), c.signal);
        if (c.signal.aborted) return;
        const ids = new Set(festas.map((f) => f.id));
        const novas = proxima.resultados.filter((f) => {
          if (ids.has(f.id)) return false;
          ids.add(f.id);
          return true;
        });
        if (manual && novas.length) foco.current = festas.length;
        juntar((anteriores) => [...anteriores, ...novas]);
        avancar(pagina + 1);
        if (proxima.resultados.length < limite || (pagina + 1) * limite >= proxima.total)
          terminar(true);
      } catch {
        if (!c.signal.aborted) avisar("Não foi possível carregar mais festas.");
      } finally {
        if (ativo.current === c) {
          ativo.current = null;
          bloquear(false);
        }
      }
    },
    [consulta, pagina, mais, festas],
  );

  useEffect(() => {
    if (!mais || ocupado || erro) return;
    if (retomar.current?.ate > pagina) {
      void carregar();
      return;
    }
    const alvo = sentinela.current;
    if (!alvo || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entrada]) => {
        if (entrada.isIntersecting) void carregar();
      },
      { rootMargin: "0px 0px 480px" },
    );
    observer.observe(alvo);
    return () => observer.disconnect();
  }, [carregar, mais, ocupado, erro, pagina]);

  function consultar(festa: Festa, notas?: boolean) {
    history.replaceState({ ...history.state, lista: { ate: pagina, y: window.scrollY } }, "");
    abrir(festa, notas);
  }

  return (
    <>
      <ul className="grelha" ref={lista} aria-busy={ocupado}>
        {festas.map((item) => (
          <CartaoFesta key={item.id} festa={item} mostrarAno={mostrarAno} abrir={consultar} />
        ))}
      </ul>
      <div className="fim-lista" ref={sentinela}>
        <span role="status">
          {ocupado
            ? "A carregar mais festas…"
            : mais
              ? festas.length + " de " + dados.total
              : festas.length > limite
                ? "Fim da lista"
                : ""}
        </span>
        {erro && <span role="alert">{erro}</span>}
        {mais && (
          <Botao variante="contorno" disabled={ocupado} onClick={() => carregar(true)}>
            {erro ? "Tentar novamente" : "Carregar mais festas"}
          </Botao>
        )}
        {!mais && festas.length > limite && <a href="#resultados">Voltar ao início da lista</a>}
      </div>
    </>
  );
}
