import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { obterEdicoes, type EdicaoFesta } from "../api";
import ComoChegar from "../mapa/ComoChegar";
import { periodo } from "../mapa/datas";
import VistasEdicoes from "../mapa/VistasEdicoes";
import "../styles.css";
import "./ensaio.css";

// edições fictícias A, B e C da divisão de trabalho (simulam 15 de junho de 2026);
// a última é a edição de A do ano anterior, no mesmo local, para ver o marcador partilhado
const BASE = { festa: 0, organizador: 0, ano: 2026, preco: "0.00", aprovada: true };
const FICTICIAS: EdicaoFesta[] = [
  { ...BASE, id: 901, nome_festa: "Festa A", localidade: "Lisboa", recinto: "Largo A", latitude: 38.7116, longitude: -9.1295, data_inicio: "2026-06-14", data_fim: "2026-06-16" },
  { ...BASE, id: 902, nome_festa: "Festa B", localidade: "Porto", recinto: "Praça B", latitude: 41.1412, longitude: -8.6163, data_inicio: "2026-06-15", data_fim: "2026-06-15" },
  { ...BASE, id: 903, nome_festa: "Festa C", localidade: "Lisboa", recinto: "Jardim C", latitude: 38.7369, longitude: -9.1427, data_inicio: "2026-06-16", data_fim: "2026-06-16" },
  { ...BASE, id: 904, ano: 2025, nome_festa: "Festa A", localidade: "Lisboa", recinto: "Largo A", latitude: 38.7116, longitude: -9.1295, data_inicio: "2025-06-14", data_fim: "2025-06-15" },
];

// Página de ensaio da tarefa 10, a retirar quando as páginas P1 e P3 existirem
function Ensaio() {
  const [origem, setOrigem] = useState("api");
  const [daApi, setDaApi] = useState<EdicaoFesta[]>([]);
  const [aberta, setAberta] = useState<EdicaoFesta | null>(null);

  useEffect(() => {
    const pedido = new AbortController();
    obterEdicoes(pedido.signal)
      .then(setDaApi)
      .catch(() => {});
    return () => pedido.abort();
  }, []);

  const edicoes = origem === "api" ? daApi : FICTICIAS;

  const mudarOrigem = (nova: string) => {
    setOrigem(nova);
    setAberta(null);
  };

  return (
    <>
      <div className="ensaio-barra">
        <strong>Ensaio: mapa e calendário</strong>
        <label>
          <input type="radio" name="origem" checked={origem === "api"} onChange={() => mudarOrigem("api")} /> Edições da base de dados
        </label>
        <label>
          <input type="radio" name="origem" checked={origem === "ficticias"} onChange={() => mudarOrigem("ficticias")} /> Edições fictícias A, B e C
          (e a de A em 2025)
        </label>
      </div>
      <main>
        <h1>Explorar festas</h1>
        <VistasEdicoes edicoes={edicoes} aoAbrir={setAberta}>
          <div className="ensaio-lista">
            {edicoes.map((edicao) => (
              <p key={edicao.id}>
                <button type="button" onClick={() => setAberta(edicao)}>
                  {edicao.nome_festa}
                </button>{" "}
                {periodo(edicao)}
              </p>
            ))}
          </div>
        </VistasEdicoes>
        {aberta && (
          <section className="ensaio-aberta">
            <h2>{aberta.nome_festa}</h2>
            <p>
              {aberta.recinto}, {aberta.localidade}. {periodo(aberta)}.
            </p>
            <ComoChegar edicao={aberta} />
          </section>
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Ensaio />);
