import Estrelas from "./Estrelas";
import { ASPETOS, type DadosAvaliacoes } from "./tipos";

interface Props {
  dados: DadosAvaliacoes;
}

// uma casa decimal, com vírgula
function formatar(media: number) {
  return media.toLocaleString("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

// Média global e média de cada aspeto de uma edição
function ResumoAvaliacoes({ dados }: Props) {
  if (dados.media_estrelas === null) {
    return <p className="resumo-avaliacoes">Esta edição ainda não tem avaliações.</p>;
  }
  return (
    <div className="resumo-avaliacoes">
      <p className="resumo-global">
        <strong>{formatar(dados.media_estrelas)}</strong> <Estrelas nota={dados.media_estrelas} />{" "}
        <span>
          ({dados.avaliacoes.length} {dados.avaliacoes.length === 1 ? "avaliação" : "avaliações"})
        </span>
      </p>
      <dl>
        {ASPETOS.map((aspeto) => {
          const media = dados.medias_aspetos[aspeto.campo];
          return (
            <div key={aspeto.campo}>
              <dt>{aspeto.nome}</dt>
              <dd>{media === null ? "sem notas" : formatar(media)}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export default ResumoAvaliacoes;
