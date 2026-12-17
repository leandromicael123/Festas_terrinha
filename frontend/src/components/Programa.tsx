import { useState } from "react";
import type { Ficha } from "../api";
import { Botao } from "./ui/Botao";

const zona = "Europe/Lisbon";
const dia = new Intl.DateTimeFormat("pt-PT", { timeZone: zona, day: "numeric", month: "short" });
const hora = new Intl.DateTimeFormat("pt-PT", { timeZone: zona, hour: "2-digit", minute: "2-digit" });

export function Programa({ horarios }: { horarios: Ficha["cartaz"] }) {
  const [completo, mostrar] = useState(false);
  if (!horarios.length) return null;
  const visiveis = completo ? horarios : horarios.slice(0, 3);
  const fontes = [...new Set(horarios.map(h => h.fonte).filter(Boolean))];
  return <section className="programa-festa" aria-label="Cartaz">
    <h2>Cartaz</h2>
    <ul id="horarios">
      {visiveis.map(({atividade, artista, inicio}, i) => {
        const data = new Date(inicio);
        return <li key={inicio + i}>
          <time dateTime={inicio}><small>{dia.format(data)}</small>{hora.format(data)}</time>
          <div><b>{artista || atividade}</b>{artista && <span>{atividade}</span>}</div>
        </li>;
      })}
    </ul>
    {horarios.length > 3 && <Botao variante="texto" aria-controls="horarios"
      aria-expanded={completo} onClick={() => mostrar(!completo)}>
      {completo ? "Ver menos" : "Ver os " + horarios.length + " horários"}
    </Botao>}
    {fontes.length > 0 && <div className="fontes-cartaz">
      {fontes.map(fonte => <a href={fonte} key={fonte} target="_blank" rel="noreferrer">
        Horários em {new URL(fonte).hostname.replace(/^www\./, "")}
      </a>)}
    </div>}
  </section>;
}
