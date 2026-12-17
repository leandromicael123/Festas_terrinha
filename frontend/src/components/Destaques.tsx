import { Botao } from "./ui/Botao";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Flame } from "lucide-react";
import type { Festa } from "../api";
import type { useConta } from "../useConta";
import { CartaoFesta } from "./CartaoFesta";

export function Destaques({ festas, conta, abrir, pessoal, proximoAno, mudarAno }: {
  proximoAno?: number; mudarAno: (ano: number) => void;
  pessoal: boolean; festas: Festa[]; conta: ReturnType<typeof useConta>; abrir: (f: Festa, opinioes?: boolean) => void;
}) {
  const lista = useRef<HTMLUListElement>(null);
  const [indice, atualizar] = useState(1);
  const [antes, anterior] = useState(false);
  const [depois, seguinte] = useState(false);

  function limites() {
    const el = lista.current;
    if (!el) return;
    const passo = el.children[1] instanceof HTMLElement ? el.children[1].offsetLeft - (el.children[0] as HTMLElement).offsetLeft : el.clientWidth;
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
    el.scrollBy({ left: sentido * el.clientWidth * .85 });
  }

  return <section className="destaques" aria-labelledby="titulo-destaques">
    <div className="topo-destaques">
      <h2 id="titulo-destaques"><Flame aria-hidden="true" />{pessoal ? "Sugestões para ti" : "Em destaque"}</h2>
      {proximoAno && <Botao variante="texto" onClick={() => mudarAno(proximoAno)}>
        Ver {proximoAno}
      </Botao>}
    </div>
    <div className="carrossel">
      <span className="posicao" aria-live="polite">{indice} / {festas.length}</span>
      <ul ref={lista} onScroll={limites}>
        {festas.map(f => <CartaoFesta key={f.id} festa={f} destaque mostrarAno={pessoal} conta={conta} abrir={abrir} />)}
      </ul>
      {antes && <Botao aria-label="Destaques anteriores" className="seta anterior" onClick={() => mover(-1)}><ChevronLeft /></Botao>}
      {depois && <Botao aria-label="Mais destaques" className="seta seguinte" onClick={() => mover(1)}><ChevronRight /></Botao>}
    </div>
  </section>;
}
