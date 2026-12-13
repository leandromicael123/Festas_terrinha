import { useEffect, useState } from "react";
import { obterEdicoes, type EdicaoFesta } from "../api";

interface Props {
  aoEscolher: (edicao: EdicaoFesta | null) => void;
}

// Só para as páginas de ensaio: escolher uma das edições aprovadas
function EscolherEdicao({ aoEscolher }: Props) {
  const [edicoes, setEdicoes] = useState<EdicaoFesta[]>([]);
  const [escolhida, setEscolhida] = useState(0);

  useEffect(() => {
    const pedido = new AbortController();
    obterEdicoes(pedido.signal)
      .then((lista) => {
        setEdicoes(lista);
        if (lista.length > 0) {
          setEscolhida(lista[0].id);
          aoEscolher(lista[0]);
        }
      })
      .catch(() => {});
    return () => pedido.abort();
  }, []);

  const mudar = (id: number) => {
    setEscolhida(id);
    aoEscolher(edicoes.find((edicao) => edicao.id === id) ?? null);
  };

  return (
    <label className="ensaio-edicao">
      Edição:{" "}
      <select value={escolhida} onChange={(e) => mudar(Number(e.target.value))}>
        {edicoes.map((edicao) => (
          <option key={edicao.id} value={edicao.id}>
            {edicao.nome_festa} ({edicao.ano})
          </option>
        ))}
      </select>
    </label>
  );
}

export default EscolherEdicao;
