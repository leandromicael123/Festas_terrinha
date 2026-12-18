import { useState } from "react";
import type { Ficha } from "../api";
import { Botao } from "./ui/Botao";

type Props = { horarios: Ficha["cartaz"]; cartazUrl: string; distrito: string };

export function Programa({ horarios, cartazUrl, distrito }: Props) {
  const [completo, mostrar] = useState(false);
  if (!horarios.length && !cartazUrl) return null;
  const timeZone =
    distrito === "Açores"
      ? "Atlantic/Azores"
      : distrito === "Madeira"
        ? "Atlantic/Madeira"
        : "Europe/Lisbon";
  const dia = new Intl.DateTimeFormat("pt-PT", { timeZone, day: "numeric", month: "short" });
  const hora = new Intl.DateTimeFormat("pt-PT", { timeZone, hour: "2-digit", minute: "2-digit" });
  const visiveis = completo ? horarios : horarios.slice(0, 3);
  const semHora = horarios.some((i) => !i.inicio);
  const fontes = new Set(horarios.map((h) => h.fonte).filter(Boolean));
  return (
    <section className="programa-festa" aria-label="Cartaz">
      <h2>Cartaz</h2>
      {cartazUrl && (
        <a className="original" href={cartazUrl} target="_blank" rel="noreferrer">
          Ver cartaz original
        </a>
      )}
      {horarios.length > 0 && (
        <ul id="horarios">
          {visiveis.map(({ atividade, artista, inicio, dia: data, fonte }, i) => {
            const instante = new Date(inicio ?? data + "T12:00:00Z");
            const nome = artista || atividade;
            return (
              <li key={i}>
                <time dateTime={inicio ?? data ?? undefined}>
                  <small>{dia.format(instante)}</small>
                  {inicio && hora.format(instante)}
                </time>
                <div>
                  <b>
                    {fontes.size > 1 && fonte ? (
                      <a href={fonte} target="_blank" rel="noreferrer">
                        {nome}
                      </a>
                    ) : (
                      nome
                    )}
                  </b>
                  {artista && atividade !== artista && <span>{atividade}</span>}
                  {!inicio && <small>Hora por anunciar</small>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {horarios.length > 3 && (
        <Botao
          variante="texto"
          aria-controls="horarios"
          aria-expanded={completo}
          onClick={() => mostrar(!completo)}
        >
          {completo
            ? "Ver menos"
            : semHora
              ? "Ver programa completo"
              : "Ver os " + horarios.length + " horários"}
        </Botao>
      )}
      {fontes.size === 1 && (
        <div className="fontes-cartaz">
          {[...fontes].map((fonte) => (
            <a href={fonte} key={fonte} target="_blank" rel="noreferrer">
              Programa em {new URL(fonte).hostname.replace(/^www\./, "")}
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
