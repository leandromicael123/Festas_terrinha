import { useState } from "react";
import type { FormEvent } from "react";
import { lerCookie } from "../csrf";
import { PEDIDO_FALHADO, SEM_SERVIDOR } from "../pedidos";
import Estrelas from "./Estrelas";
import { ASPETOS, type Avaliacao } from "./tipos";

interface Props {
  avaliacao: Avaliacao;
  // verdadeiro quando quem tem sessão é o organizador da edição
  podeResponder: boolean;
  aoResponder: () => void;
}

// o mesmo limite que o servidor impõe (backend/comunidade/views.py)
const MAX_TEXTO = 2000;

// Uma avaliação: autor, notas, etiquetas, comentário, fotografia e resposta do organizador
function CartaoAvaliacao({ avaliacao, podeResponder, aoResponder }: Props) {
  const [resposta, setResposta] = useState(avaliacao.resposta);
  const [mensagem, setMensagem] = useState("");

  const responder = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    fetch("/api/comunidade/avaliacao/" + avaliacao.id + "/resposta/", {
      method: "PUT",
      headers: { "Content-Type": "application/json", "X-CSRFToken": lerCookie("csrftoken") },
      body: JSON.stringify({ resposta: resposta }),
    })
      .then((r) => {
        if (r.status === 204) {
          setMensagem("");
          aoResponder();
        } else if (r.status === 400) {
          setMensagem("A resposta não pode ficar vazia.");
        } else if (r.status === 403) {
          setMensagem("Só o organizador validado desta edição pode responder.");
        } else {
          setMensagem(PEDIDO_FALHADO);
        }
      })
      .catch(() => setMensagem(SEM_SERVIDOR));
  };

  // só se mostram os aspetos que receberam nota
  const comNota = ASPETOS.filter((aspeto) => avaliacao[aspeto.campo] !== null);

  return (
    <article className="cartao-avaliacao">
      <div className="cartao-avaliacao-topo">
        <strong>{avaliacao.autor_nome}</strong>
        <Estrelas nota={avaliacao.estrelas_globais} />
      </div>
      {comNota.length > 0 && (
        <p className="cartao-avaliacao-aspetos">
          {comNota.map((aspeto) => (
            <span key={aspeto.campo}>
              {aspeto.nome}: {avaliacao[aspeto.campo]}
            </span>
          ))}
        </p>
      )}
      {avaliacao.etiquetas.length > 0 && (
        <p className="cartao-avaliacao-etiquetas">
          {avaliacao.etiquetas.map((etiqueta) => (
            <span key={etiqueta}>{etiqueta}</span>
          ))}
        </p>
      )}
      {avaliacao.comentario && <p className="cartao-avaliacao-texto">{avaliacao.comentario}</p>}
      {avaliacao.fotografia && <img src={avaliacao.fotografia} alt={"Fotografia de " + avaliacao.autor_nome} />}
      {avaliacao.resposta && !podeResponder && (
        <p className="cartao-avaliacao-resposta cartao-avaliacao-texto">
          <strong>Resposta da organização:</strong> {avaliacao.resposta}
        </p>
      )}
      {podeResponder && (
        <form className="cartao-avaliacao-resposta" onSubmit={responder}>
          <label>
            Resposta da organização
            <textarea value={resposta} onChange={(e) => setResposta(e.target.value)} rows={2} maxLength={MAX_TEXTO} required />
          </label>
          <button type="submit">{avaliacao.resposta ? "Alterar resposta" : "Responder"}</button>
          {mensagem && <span role="alert">{mensagem}</span>}
        </form>
      )}
    </article>
  );
}

export default CartaoAvaliacao;
