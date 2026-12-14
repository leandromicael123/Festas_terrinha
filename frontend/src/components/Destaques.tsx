import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Flame } from "lucide-react";
import type { Festa } from "../api";
import type { useConta } from "../useConta";
import { datas } from "../pesquisa";
import { Foto, Guardar } from "./Dialogo";
import { Pontuacao } from "./Avaliacoes";

export function Destaques({ festas, conta, abrir, pessoal }: {
  pessoal: boolean; festas: Festa[]; conta: ReturnType<typeof useConta>; abrir: (f: Festa, opinioes?: boolean) => void;
}) {
  const lista = useRef<HTMLUListElement>(null);
  const [antes, anterior] = useState(false);
  const [depois, seguinte] = useState(false);

  function limites() {
    const el = lista.current;
    if (!el) return;
    anterior(el.scrollLeft > 1);
    seguinte(el.scrollWidth - el.clientWidth - el.scrollLeft > 1);
  }

  useEffect(() => {
    const observer = new ResizeObserver(limites);
    observer.observe(lista.current!);
    return () => observer.disconnect();
  }, [festas]);

  function mover(sentido: number) {
    const el = lista.current!;
    el.scrollBy({ left: sentido * el.clientWidth * .85 });
  }

  return <section className="destaques" aria-labelledby="titulo-destaques">
    <h2 id="titulo-destaques"><Flame aria-hidden="true" />{pessoal ? "Sugestões para ti" : "Em destaque"}</h2>
    <div className="carrossel">
      <ul ref={lista} onScroll={limites}>
        {festas.map(f => <li key={f.id}>
          <button className="chamada" onClick={() => abrir(f)}>
            <Foto festa={f} />
            <b>{f.nome_festa}</b>
            <span>{f.localidade}</span>
            <time dateTime={f.data_inicio}>{datas(f.data_inicio, f.data_fim)}{pessoal && " " + f.ano}</time>
          </button>
          <button className="ver-opinioes" aria-label={"Avaliações em destaque de " + f.nome_festa}
            onClick={() => abrir(f, true)}><Pontuacao notas={f.notas} /></button>
          <Guardar festa={f} conta={conta} />
        </li>)}
      </ul>
      {antes && <button aria-label="Destaques anteriores" className="seta anterior" onClick={() => mover(-1)}><ChevronLeft /></button>}
      {depois && <button aria-label="Mais destaques" className="seta seguinte" onClick={() => mover(1)}><ChevronRight /></button>}
    </div>
  </section>;
}
