interface Props {
  nota: number;
}

// Mostra uma nota de 1 a 5 com cinco estrelas, cheias até à nota arredondada
function Estrelas({ nota }: Props) {
  const posicoes = [1, 2, 3, 4, 5];
  // texto para os leitores de ecrã: a nota com uma casa decimal no máximo ("4,3 em 5 estrelas")
  const texto = nota.toLocaleString("pt-PT", { maximumFractionDigits: 1 }) + " em 5 estrelas";
  return (
    <span className="estrelas" role="img" aria-label={texto}>
      {posicoes.map((posicao) => (
        <span key={posicao} className={posicao <= Math.round(nota) ? "estrela cheia" : "estrela"}>
          ★
        </span>
      ))}
    </span>
  );
}

export default Estrelas;
