import { comunidade } from "../services/comunidade";
import { useConta } from "../contexts/ContaContext";
import { useState } from "react";
import { Heart, MessageCircle } from "lucide-react";
import { pedido, type Publicacao } from "../api";
import { Botao } from "../components/ui/Botao";
import { Denunciar } from "../components/Moderacao";
import type { Acoes } from "./Publicacoes";

export default function GostosComentarios({
  post,
  atualizar,
  entrar,
}: Acoes & { post: Publicacao }) {
  const conta = useConta();
  const [aberto, abrir] = useState(false);
  const [texto, escrever] = useState("");
  const [erro, avisar] = useState(false);
  const [ocupado, bloquear] = useState(false);

  async function agir(url: string, method: string, comentario?: string) {
    if (!conta.utilizador) return entrar();
    if (ocupado) return;
    bloquear(true);
    avisar(false);
    try {
      await pedido(url, {
        method,
        headers: { "X-CSRFToken": conta.csrf!, "Content-Type": "application/json" },
        body: comentario ? JSON.stringify({ texto: comentario }) : undefined,
      });
      if (comentario) {
        escrever("");
        abrir(false);
      }
      atualizar();
    } catch {
      avisar(true);
    } finally {
      bloquear(false);
    }
  }

  return (
    <>
      <div className="interacoes">
        <Botao
          aria-pressed={post.gostei}
          disabled={ocupado}
          onClick={() => agir(comunidade.gostos(post.id), post.gostei ? "DELETE" : "POST")}
        >
          <Heart size={18} fill={post.gostei ? "currentColor" : "none"} />
          {post.total} {post.total === 1 ? "gosto" : "gostos"}
        </Botao>
        <Botao
          aria-expanded={aberto}
          onClick={() => (conta.utilizador ? abrir(!aberto) : entrar())}
        >
          <MessageCircle size={18} />
          {aberto ? "Cancelar" : "Comentar"}
        </Botao>
        {!post.minha && <Denunciar tipo="post" id={post.id} entrar={entrar} />}
      </div>
      {erro && <p role="alert">Não foi possível guardar a alteração. Tenta novamente.</p>}
      {post.comentarios.map((c) => (
        <div className="resposta-post" key={c.id}>
          <strong>{c.autor}</strong>
          <p>{c.texto}</p>
          {c.minha ? (
            <Botao
              variante="texto"
              disabled={ocupado}
              onClick={() => {
                if (window.confirm("Apagar o comentário?"))
                  agir(comunidade.comentario(c.id), "DELETE");
              }}
            >
              Apagar comentário
            </Botao>
          ) : (
            <Denunciar tipo="comentario" id={c.id} entrar={entrar} />
          )}
        </div>
      ))}
      {aberto && (
        <form
          className="opcoes form-publicacao"
          onSubmit={(e) => {
            e.preventDefault();
            agir(comunidade.comentarios(post.id), "POST", texto.trim());
          }}
        >
          <label>
            O teu comentário
            <textarea
              autoFocus
              required
              rows={2}
              maxLength={1000}
              value={texto}
              onChange={(e) => escrever(e.target.value)}
            />
          </label>
          <Botao variante="principal" type="submit" disabled={ocupado || !texto.trim()}>
            Publicar comentário
          </Botao>
        </form>
      )}
    </>
  );
}
