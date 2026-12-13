import { useState } from "react";
import { createRoot } from "react-dom/client";
import type { EdicaoFesta } from "../api";
import GostosComentarios from "../GostosComentarios";
import Publicacoes from "../publicacoes/Publicacoes";
import type { Utilizador } from "../utilizador";
import EscolherEdicao from "./EscolherEdicao";
import SessaoEnsaio from "./SessaoEnsaio";
import "../styles.css";
import "./ensaio.css";

// Página de ensaio da tarefa 11, a retirar quando a página P3 existir
function Ensaio() {
  const [edicao, setEdicao] = useState<EdicaoFesta | null>(null);
  const [utilizador, setUtilizador] = useState<Utilizador | null>(null);

  return (
    <>
      <div className="ensaio-barra">
        <strong>Ensaio: publicações</strong>
        <EscolherEdicao aoEscolher={setEdicao} />
        <SessaoEnsaio aoMudar={setUtilizador} />
      </div>
      <main>
        {edicao && (
          <Publicacoes
            edicao={edicao}
            utilizador={utilizador}
            rodape={publicacao => <GostosComentarios post={publicacao.id} utilizador={utilizador} />}
          />
        )}
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Ensaio />);