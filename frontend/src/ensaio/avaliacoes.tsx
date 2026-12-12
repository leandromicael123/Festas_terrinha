import { useState } from "react";
import { createRoot } from "react-dom/client";
import type { EdicaoFesta } from "../api";
import Avaliacoes from "../avaliacoes/Avaliacoes";
import type { Utilizador } from "../utilizador";
import EscolherEdicao from "./EscolherEdicao";
import SessaoEnsaio from "./SessaoEnsaio";
import "../styles.css";
import "./ensaio.css";

// Página de ensaio da tarefa 12, a retirar quando a página P3 existir
function Ensaio() {
  const [edicao, setEdicao] = useState<EdicaoFesta | null>(null);
  const [utilizador, setUtilizador] = useState<Utilizador | null>(null);

  return (
    <>
      <div className="ensaio-barra">
        <strong>Ensaio: avaliações</strong>
        <EscolherEdicao aoEscolher={setEdicao} />
        <SessaoEnsaio aoMudar={setUtilizador} />
      </div>
      <main>{edicao && <Avaliacoes edicao={edicao} utilizador={utilizador} />}</main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Ensaio />);
