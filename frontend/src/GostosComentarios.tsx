import { useEffect, useState, type FormEvent } from "react";
import { alterarGosto, apagarComentario, comentar, obterComentarios, obterGostos, type Comentario, type Gostos } from "./api";
import type { Utilizador } from "./utilizador";

interface Props {
  post: number;
  utilizador: Utilizador | null;
}

function GostosComentarios({ post, utilizador }: Props) {
  const [gostos, setGostos] = useState<Gostos>({ total: 0, gostei: false });
  const [comentarios, setComentarios] = useState<Comentario[]>([]);
  const [texto, setTexto] = useState("");

  function carregarComentarios() {
    obterComentarios(post).then(setComentarios).catch(() => setComentarios([]));
  }

  useEffect(() => {
    obterGostos(post).then(setGostos).catch(() => setGostos({ total: 0, gostei: false }));
    carregarComentarios();
  }, [post, utilizador]);

  function carregarGosto() {
    alterarGosto(post, !gostos.gostei).then(setGostos).catch(() => alert("Não foi possível alterar o gosto."));
  }

  function enviarComentario(e: FormEvent) {
    e.preventDefault();
    if (texto.trim() === "") {
      alert("Escreve um comentário.");
      return;
    }
    comentar(post, texto)
      .then(() => {
        setTexto("");
        carregarComentarios();
      })
      .catch(() => alert("Não foi possível enviar o comentário."));
  }

  function removerComentario(id: number) {
    apagarComentario(id).then(carregarComentarios).catch(() => alert("Não foi possível apagar o comentário."));
  }

  return (
    <div>
      <p>
        {utilizador ? (
          <button onClick={carregarGosto}>{gostos.gostei ? "Já não gosto" : "Gosto"}</button>
        ) : null}{" "}
        {gostos.total} {gostos.total === 1 ? "gosto" : "gostos"}
      </p>
      <h4>Comentários</h4>
      {comentarios.length === 0 ? (
        <p>Ainda não há comentários.</p>
      ) : (
        comentarios.map(c => (
          <p key={c.id}>
            <strong>{c.autor}:</strong> {c.texto}{" "}
            {utilizador && utilizador.username === c.autor && (
              <button onClick={() => removerComentario(c.id)}>Apagar</button>
            )}
          </p>
        ))
      )}
      {utilizador && (
        <form onSubmit={enviarComentario}>
          <input type="text" value={texto} onChange={e => setTexto(e.target.value)} placeholder="Escreve um comentário" />{" "}
          <button type="submit">Comentar</button>
        </form>
      )}
    </div>
  );
}

export default GostosComentarios;