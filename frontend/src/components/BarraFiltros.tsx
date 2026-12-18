import {
  CalendarDays,
  List,
  LocateFixed,
  Map,
  MapPin,
  ArrowDownUp,
  ChevronDown,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { datas, inicial, ordens, type Filtros } from "../pesquisa";
import { raioKm } from "../hooks/useProximidade";
import { Botao } from "./ui/Botao";

type Props = {
  filtros: Filtros;
  total?: number;
  inicio: boolean;
  mapa: boolean;
  verMapa: () => void;
  local: () => void;
  perto: boolean;
  localizar?: () => void;
  calendario: boolean;
  alternar: () => void;
  aplicar: (v: Partial<Filtros>) => void;
  limpar: () => void;
  abrir: () => void;
};

export function BarraFiltros({
  filtros: f,
  total,
  calendario,
  alternar,
  aplicar,
  limpar,
  abrir,
  inicio,
  mapa,
  verMapa,
  local,
  perto,
  localizar,
}: Props) {
  const zona = f.concelho || f.distrito || "Todo o país";
  const favoritas = Boolean(f.favoritos);
  const anoBase = favoritas ? "" : inicial.ano;
  const opcoes = { ...ordens, destaques: f.ano ? "Destaques de " + f.ano : ordens.destaques };
  const data = datas(f.inicio, f.fim);
  const ativos: [string, Partial<Filtros>][] = [
    [f.q, { q: "" }],
    [f.inicio || f.fim ? data : "", { inicio: "", fim: "" }],
    [f.ano !== anoBase ? f.ano : "", { ano: anoBase, inicio: "", fim: "" }],
    [f.concelho, { concelho: "" }],
    [f.nota ? f.nota.replace(".", ",") + " estrelas ou mais" : "", { nota: "" }],
    [f.distrito, { distrito: "" }],
    [f.entrada === "livre" ? "Entrada livre" : f.entrada ? "Entrada paga" : "", { entrada: "" }],
  ];
  const filtrar = ativos.some(([valor]) => valor);
  return (
    <>
      <div className="ferramentas">
        <div className="controlos">
          <div className="zona">
            <Botao className="zona-desktop" aria-label={"Alterar zona, " + zona} onClick={local}>
              <MapPin />
              <span>{perto ? "A minha zona" : zona}</span>
              <ChevronDown />
            </Botao>
            {localizar && (
              <Botao className="perto" aria-pressed={perto} onClick={localizar}>
                <LocateFixed />
                {perto ? `Até ${raioKm} km` : "Perto de mim"}
              </Botao>
            )}
          </div>
          <Botao
            className="calendario"
            onClick={alternar}
            aria-label={calendario ? "Ver lista" : "Calendário"}
          >
            {calendario ? <List /> : <CalendarDays />}
            <span>{calendario ? "Ver lista" : "Calendário"}</span>
          </Botao>
          <Botao className="ver-mapa" onClick={verMapa}>
            {mapa ? <List /> : <Map />}
            {mapa ? "Ver lista" : "Ver no mapa"}
          </Botao>
          <Botao className="filtros" onClick={abrir}>
            <SlidersHorizontal />
            Filtros
          </Botao>
          {!inicio && !mapa && !calendario && (
            <label className="ordem">
              <ArrowDownUp className="ordenar-mobile" />
              <span>{opcoes[f.ordem as keyof typeof opcoes]}</span>
              <ChevronDown />
              <select
                aria-label="Ordenar por"
                value={f.ordem}
                onChange={(e) => aplicar({ ordem: e.target.value })}
              >
                {Object.entries(opcoes).map(([v, texto]) => (
                  <option key={v} value={v}>
                    {texto}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>
      {(filtrar || f.categoria || favoritas) && (
        <div className="ativos">
          {total !== undefined && (
            <b>
              {total} {total === 1 ? "festa" : "festas"}
            </b>
          )}
          {f.categoria && (
            <Botao
              className="categoria-ativa"
              onClick={() => aplicar({ categoria: "" })}
              aria-label={"Remover " + f.categoria}
            >
              {f.categoria}
              <X size={16} />
            </Botao>
          )}
          {ativos.map(
            ([valor, mudanca], i) =>
              valor && (
                <Botao key={i} onClick={() => aplicar(mudanca)} aria-label={"Remover " + valor}>
                  {valor}
                  <X size={16} />
                </Botao>
              ),
          )}
          {(filtrar || f.categoria) && (
            <Botao variante="texto" onClick={limpar}>
              Limpar filtros
            </Botao>
          )}
          {favoritas && (
            <Botao variante="texto" onClick={() => aplicar(inicial)}>
              Ver todas as festas
            </Botao>
          )}
        </div>
      )}
    </>
  );
}
