import { Botao } from "./ui/Botao";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Festa } from "../api";
import { CartaoFesta } from "./CartaoFesta";

export function Destaques({
  festas,
  abrir,
  pessoal,
  relacionadas,
}: {
  pessoal?: boolean;
  relacionadas?: boolean;
  festas: (Festa & { motivo?: string })[];
  abrir: (f: Festa, opinioes?: boolean) => void;
}) {
  const lista = useRef<HTMLUListElement>(null);
  const [indice, atualizar] = useState(1);
  const [antes, anterior] = useState(false);
  const [depois, seguinte] = useState(false);

  function limites() {
    const el = lista.current;
    if (!el) return;
    const passo =
      el.children[1] instanceof HTMLElement
        ? el.children[1].offsetLeft - (el.children[0] as HTMLElement).offsetLeft
        : el.clientWidth;
    atualizar(Math.round(el.scrollLeft / passo) + 1);
    anterior(el.scrollLeft > 1);
    seguinte(el.scrollWidth - el.clientWidth - el.scrollLeft > 1);
  }

  useEffect(() => {
    lista.current!.scrollLeft = 0;
    const observer = new ResizeObserver(limites);
    observer.observe(lista.current!);
    return () => observer.disconnect();
  }, [festas]);

  function mover(sentido: number) {
    const el = lista.current!;
    el.scrollBy({ left: sentido * el.clientWidth * 0.85 });
  }

  return (
    <section
      className={relacionadas ? "destaques relacionadas" : "destaques"}
      aria-labelledby="titulo-destaques"
    >
      <div className="topo-destaques">
        {relacionadas ? (
          <div>
            <h2 id="titulo-destaques">Quem viu esta festa também viu</h2>
            <p>Sugestões por semelhança</p>
          </div>
        ) : (
          <h2 id="titulo-destaques">{pessoal ? "Sugestões para ti" : "Próximas festas"}</h2>
        )}
      </div>
      <div className="carrossel">
        <span className="posicao" aria-live="polite">
          {indice} / {festas.length}
        </span>
        <ul ref={lista} onScroll={limites}>
          {festas.map((f) => (
            <CartaoFesta key={f.id} festa={f} destaque mostrarAno motivo={f.motivo} abrir={abrir} />
          ))}
        </ul>
        {antes && (
          <Botao
            aria-label={relacionadas ? "Sugestões anteriores" : "Destaques anteriores"}
            className="seta anterior"
            onClick={() => mover(-1)}
          >
            <ChevronLeft />
          </Botao>
        )}
        {depois && (
          <Botao
            aria-label={relacionadas ? "Mais sugestões" : "Mais destaques"}
            className="seta seguinte"
            onClick={() => mover(1)}
          >
            <ChevronRight />
          </Botao>
        )}
      </div>
    </section>
  );
}
