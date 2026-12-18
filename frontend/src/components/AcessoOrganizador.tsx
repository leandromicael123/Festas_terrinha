import { useConta } from "../contexts/ContaContext";
import { useState } from "react";
import { Botao } from "./ui/Botao";

export function AcessoOrganizador() {
  const conta = useConta();
  const [ocupado, bloquear] = useState(false);
  const [erro, avisar] = useState("");
  const pendente = conta.utilizador?.pendente;

  async function executar() {
    bloquear(true);
    avisar("");
    try {
      await (pendente ? conta.atualizarSessao() : conta.pedirValidacao());
    } catch {
      avisar("Não foi possível atualizar o pedido. Tenta novamente.");
    } finally {
      bloquear(false);
    }
  }

  return (
    <div className="acesso-organizador">
      <p role="status">
        {pendente
          ? "A validação de organizador está pendente."
          : "Pede a validação de organizador para criar e gerir as tuas edições."}
      </p>
      {erro && <p role="alert">{erro}</p>}
      <Botao variante="contorno" disabled={ocupado || conta.ocupado} onClick={executar}>
        {ocupado
          ? "A atualizar…"
          : pendente
            ? "Verificar validação"
            : "Pedir acesso de organizador"}
      </Botao>
    </div>
  );
}
