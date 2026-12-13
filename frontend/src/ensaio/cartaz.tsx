import { useState } from "react";
import { createRoot } from "react-dom/client";
import type { EdicaoFesta } from "../api";
import Cartaz from "../cartaz/Cartaz";
import EditorCartaz from "../cartaz/EditorCartaz";
import EditorMultimedia from "../cartaz/EditorMultimedia";
import GaleriaEdicao from "../cartaz/GaleriaEdicao";
import type { Utilizador } from "../utilizador";
import EscolherEdicao from "./EscolherEdicao";
import SessaoEnsaio from "./SessaoEnsaio";
import "../styles.css";
import "./ensaio.css";

// Página de ensaio da tarefa 09, a retirar quando as páginas P3 e P7 existirem
function Ensaio() {
  const [edicao, setEdicao] = useState<EdicaoFesta | null>(null);
  const [utilizador, setUtilizador] = useState<Utilizador | null>(null);
  // sobe uma unidade sempre que o editor grava, para a parte de leitura se atualizar
  const [versao, setVersao] = useState(0);

  const eOrganizador = edicao !== null && utilizador !== null && utilizador.id === edicao.organizador;

  return (
    <>
      <div className="ensaio-barra">
        <strong>Ensaio: cartaz e multimédia</strong>
        <EscolherEdicao aoEscolher={setEdicao} />
        <SessaoEnsaio aoMudar={setUtilizador} />
      </div>
      {edicao && (
        <main>
          <h1>{edicao.nome_festa}</h1>
          <Cartaz edicao={edicao} versao={versao} />
          <GaleriaEdicao edicao={edicao} versao={versao} />
          {eOrganizador && (
            <>
              <EditorCartaz edicao={edicao} aoAlterar={() => setVersao(versao + 1)} />
              <EditorMultimedia edicao={edicao} aoAlterar={() => setVersao(versao + 1)} />
            </>
          )}
        </main>
      )}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Ensaio />);
