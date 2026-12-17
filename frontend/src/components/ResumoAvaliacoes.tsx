import { Star } from "lucide-react";
import { aspetos, type NotasAspetos } from "../api";
import { media } from "./Festa";

const chaves = Object.keys(aspetos) as (keyof typeof aspetos)[];

export function Estrelas({ nota }: { nota: number }) {
  const estrelas = [1, 2, 3, 4, 5].map(i => <Star key={i} size={16} />);
  return <span className="estrelas" aria-hidden="true">
    {estrelas}
    <span style={{ width: nota * 20 + "%" }}>{estrelas}</span>
  </span>;
}

type Props = { nota: number; total: number; valores: NotasAspetos; ano: number };

export function ResumoAvaliacoes({ nota, total, valores, ano }: Props) {
  return <div className="balanco">
    <div className="linha-nota">
      <div>
        <h2>Experiência geral</h2>
        <p>{total} {total === 1 ? "avaliação" : "avaliações"} da edição de {ano}</p>
      </div>
      <div className="nota-geral">
        <b>{media.format(nota)}<span className="sr"> em 5</span></b>
        <Estrelas nota={nota} />
      </div>
    </div>
    {chaves.map(k => {
      const valor = valores[k];
      if (valor == null) return null;
      return <div className="criterio" key={k}>
        <span>{aspetos[k]}</span>
        <div className="escala-nota" role="meter" aria-label={aspetos[k]} aria-valuenow={valor}
          aria-valuemin={0} aria-valuemax={5} aria-valuetext={media.format(valor) + " em 5"}>
          <div style={{ width: valor * 20 + "%" }} />
        </div>
        <b aria-hidden="true">{media.format(valor)}</b>
      </div>;
    })}
  </div>;
}

export function ExemploAvaliacoes({ ano }: { ano: number }) {
  const exemplos = [
    { nome: "Inês", nota: 5, texto: "Da última fila ouvia-se bem o concerto. Valeu a pena ficar até ao fim." },
    { nome: "Manuel", nota: 3, texto: "Gostei das tasquinhas. Faltavam indicações entre a paragem e a entrada." },
    { nome: "Joana", nota: 4, texto: "Chegámos antes das sete e ainda havia mesas à sombra para jantar." },
  ];
  return <div className="exemplo-notas">
    <p>Pré-visualização com opiniões fictícias</p>
    <ResumoAvaliacoes ano={ano} nota={4} total={exemplos.length}
      valores={{ musica: 14/3, gastronomia: 13/3, precos: 11/3, organizacao: 4, acessos: 10/3 }} />
    <div className="comentarios">{exemplos.map(({ nome, nota, texto }) =>
      <article key={nome}>
        <div><b>{nome}</b><Estrelas nota={nota} /><span className="sr">{nota} em 5</span></div>
        <p>{texto}</p>
      </article>
    )}</div>
  </div>;
}
