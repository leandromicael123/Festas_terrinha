import { comunidade } from "../services/comunidade";
import { useConta } from "../contexts/ContaContext";
import { Botao } from "./ui/Botao";
import { useState } from "react";
import { Flag } from "lucide-react";
import { pedido } from "../api";
import { Dialogo } from "./ui/Dialogo";

type Props = { id: number };

function Mensagem({
  id,
  tipo,
  entrar,
  atualizar,
}: Props & {
  tipo?: string;
  entrar?: () => void;
  atualizar?: () => void;
}) {
  const conta = useConta();
  const [aberta, abrir] = useState(false);
  const [enviada, confirmar] = useState(false);
  const [erro, avisar] = useState(false);
  const [ocupado, bloquear] = useState(false);
  const titulo = tipo ? "Denunciar" : "Responder";
  if (enviada) return <small role="status">Denúncia enviada para análise</small>;
  return (
    <>
      <Botao className="denunciar" onClick={() => abrir(true)}>
        {tipo && <Flag size={14} />}
        {titulo}
      </Botao>
      {aberta && (
        <Dialogo titulo={titulo} fechar={() => abrir(false)}>
          {!conta.utilizador ? (
            <Botao
              variante="principal"
              onClick={() => {
                abrir(false);
                entrar?.();
              }}
            >
              Entrar para denunciar
            </Botao>
          ) : (
            <form
              className="opiniao-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const texto = String(new FormData(e.currentTarget).get("texto")).trim();
                bloquear(true);
                try {
                  await pedido(tipo ? comunidade.denuncia(tipo, id) : comunidade.resposta(id), {
                    method: tipo ? "POST" : "PUT",
                    headers: { "Content-Type": "application/json", "X-CSRFToken": conta.csrf! },
                    body: JSON.stringify(tipo ? { motivo: texto } : { texto }),
                  });
                  abrir(false);
                  confirmar(Boolean(tipo));
                  atualizar?.();
                } catch {
                  avisar(true);
                } finally {
                  bloquear(false);
                }
              }}
            >
              <label>
                {tipo ? "Motivo da denúncia" : "Resposta da organização"}
                <textarea rows={4} name="texto" required maxLength={tipo ? 500 : 1000} />
              </label>
              {erro && <p role="alert">Verifica o texto e tenta novamente.</p>}
              <Botao type="submit" variante="principal" disabled={ocupado}>
                {tipo ? "Enviar denúncia" : "Publicar resposta"}
              </Botao>
            </form>
          )}
        </Dialogo>
      )}
    </>
  );
}

export function Denunciar(props: Props & { tipo: string; entrar: () => void }) {
  return <Mensagem {...props} />;
}

export function Responder(props: Props & { atualizar: () => void }) {
  return <Mensagem {...props} />;
}
