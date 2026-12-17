import { CalendarDays, List, ArrowDownUp, ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { useRef } from "react";
import { Categorias } from "./Categorias";
import { datas, inicial, ordens, type Filtros } from "../pesquisa";
import { Botao } from "./ui/Botao";

type Props = {
  filtros: Filtros;
  total?: number;
  titulo: string;
  calendario: boolean;
  alternar: () => void;
  aplicar: (v: Partial<Filtros>) => void;
  limpar: () => void;
  abrir: () => void;
};

export function BarraFiltros({ filtros: f, total, titulo, calendario, alternar, aplicar, limpar, abrir }: Props) {
  const referencia = useRef<HTMLDivElement>(null);
  const favoritas = Boolean(f.favoritos);
  const anoBase = favoritas ? "" : inicial.ano;
  const opcoes = { ...ordens, destaques: f.ano ? "Destaques de " + f.ano : ordens.destaques };
  const data = datas(f.inicio, f.fim);
  const ativos: [string, Partial<Filtros>][] = [
    [f.q, { q: "" }],
    [f.inicio || f.fim ? data : "", { inicio: "", fim: "" }],
    [f.ano !== anoBase ? f.ano : "", { ano:anoBase, inicio:"", fim:"" }],
    [f.concelho, { concelho: "" }],
    [f.nota ? f.nota.replace(".", ",") + " estrelas ou mais" : "", { nota: "" }],
    [f.distrito, { distrito: "" }],
    [f.entrada === "livre" ? "Entrada livre" : f.entrada ? "Entrada paga" : "", { entrada: "" }],
  ];
  const filtrar = ativos.some(([valor]) => valor);
  return <>
    <div ref={referencia} className="ferramentas">
      <Categorias valor={f.categoria} escolher={categoria => {
        const barra = referencia.current;
        if (barra && barra.getBoundingClientRect().top <= 0) barra.scrollIntoView();
        aplicar({ categoria });
      }} />
      <div className="controlos">
        <h2 className="titulo-mobile">{titulo}</h2>
        <Botao variante="icone" className="agenda-mobile" onClick={alternar}
          aria-label={calendario ? "Ver lista" : "Calendário"}>
          {calendario ? <List /> : <CalendarDays />}
        </Botao>
        <Botao variante="contorno" className="filtros" onClick={abrir}><SlidersHorizontal />Filtros</Botao>
        <label className="ordem">
          <ArrowDownUp className="ordenar-mobile" />
          <span>{opcoes[f.ordem as keyof typeof opcoes]}</span><ChevronDown />
          <select aria-label="Ordenar por" value={f.ordem} onChange={e => aplicar({ ordem: e.target.value })}>
            {Object.entries(opcoes).map(([v, texto]) => <option key={v} value={v}>{texto}</option>)}
          </select>
        </label>
      </div>
    </div>
    {(filtrar || f.categoria || favoritas) && <div className="ativos">
      {total !== undefined && <b>{total} {total === 1 ? "festa" : "festas"}</b>}
      {f.categoria && <Botao className="categoria-ativa" onClick={() => aplicar({ categoria: "" })}
        aria-label={"Remover " + f.categoria}>{f.categoria}<X size={16} /></Botao>}
      {ativos.map(([valor, mudanca], i) => valor && <Botao key={i} onClick={() => aplicar(mudanca)}
        aria-label={"Remover " + valor}>{valor}<X size={16} /></Botao>)}
      {(filtrar || f.categoria) && <Botao variante="texto" onClick={limpar}>Limpar filtros</Botao>}
      {favoritas && <Botao variante="texto" onClick={() => aplicar(inicial)}>Ver todas as festas</Botao>}
    </div>}
  </>;
}
