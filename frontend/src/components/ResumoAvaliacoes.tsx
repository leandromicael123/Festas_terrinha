import { Star } from "lucide-react";
import { aspetos, type NotasAspetos } from "../api";
import { media } from "./Festa";

const chaves = Object.keys(aspetos) as (keyof typeof aspetos)[];

export function Estrelas({ nota }: { nota: number }) {
  const estrelas = [1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} />);
  return (
    <span className="estrelas" aria-hidden="true">
      {estrelas}
      <span style={{ width: nota * 20 + "%" }}>{estrelas}</span>
    </span>
  );
}

type Props = { nota: number; total: number; valores: NotasAspetos; ano: number };

export function ResumoAvaliacoes({ nota, total, valores, ano }: Props) {
  return (
    <div className="balanco">
      <div className="linha-nota">
        <div>
          <h2>Experiência geral</h2>
          <p>
            {total} {total === 1 ? "avaliação" : "avaliações"} da edição de {ano}
          </p>
        </div>
        <div className="nota-geral">
          <b>
            {media.format(nota)}
            <span className="sr"> em 5</span>
          </b>
          <Estrelas nota={nota} />
        </div>
      </div>
      {chaves.map((k) => {
        const valor = valores[k];
        if (valor == null) return null;
        return (
          <div className="criterio" key={k}>
            <span>{aspetos[k]}</span>
            <div
              className="escala-nota"
              role="meter"
              aria-label={aspetos[k]}
              aria-valuenow={valor}
              aria-valuemin={0}
              aria-valuemax={5}
              aria-valuetext={media.format(valor) + " em 5"}
            >
              <div style={{ width: valor * 20 + "%" }} />
            </div>
            <b aria-hidden="true">{media.format(valor)}</b>
          </div>
        );
      })}
    </div>
  );
}
