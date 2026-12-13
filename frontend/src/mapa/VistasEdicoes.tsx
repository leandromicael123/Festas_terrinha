import { useState } from "react";
import type { ReactNode } from "react";
import type { EdicaoFesta } from "../api";
import CalendarioEdicoes from "./CalendarioEdicoes";
import MapaEdicoes from "./MapaEdicoes";
import "./mapa.css";

interface Props {
  edicoes: EdicaoFesta[];
  aoAbrir: (edicao: EdicaoFesta) => void;
  // a lista de resultados da pesquisa (tarefa 13)
  children: ReactNode;
}

type Vista = "lista" | "mapa" | "calendario";

// Alternar entre lista, mapa e calendário (página P1); as três vistas mostram os mesmos resultados
function VistasEdicoes({ edicoes, aoAbrir, children }: Props) {
  const [vista, setVista] = useState<Vista>("lista");

  return (
    <div className="vistas-edicoes">
      <div className="vistas-botoes">
        <button type="button" className={vista === "lista" ? "ativa" : ""} onClick={() => setVista("lista")}>
          Lista
        </button>
        <button type="button" className={vista === "mapa" ? "ativa" : ""} onClick={() => setVista("mapa")}>
          Mapa
        </button>
        <button type="button" className={vista === "calendario" ? "ativa" : ""} onClick={() => setVista("calendario")}>
          Calendário
        </button>
      </div>
      {vista === "lista" && children}
      {vista === "mapa" && <MapaEdicoes edicoes={edicoes} aoAbrir={aoAbrir} />}
      {vista === "calendario" && <CalendarioEdicoes edicoes={edicoes} aoAbrir={aoAbrir} />}
    </div>
  );
}

export default VistasEdicoes;
