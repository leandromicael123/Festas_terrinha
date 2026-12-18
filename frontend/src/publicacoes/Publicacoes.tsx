import { useConta } from "../contexts/ContaContext";
import { useState } from "react";
import type { Ficha } from "../api";
import { Botao } from "../components/ui/Botao";
import CartaoPublicacao from "./CartaoPublicacao";
import FormPublicacao from "./FormPublicacao";
import GostosComentarios from "./GostosComentarios";
import "./publicacoes.css";

export type Acoes = {
  atualizar: () => void;
  entrar: () => void;
};

export default function Publicacoes({ edicao, ...acoes }: Acoes & { edicao: Ficha }) {
  const conta = useConta();
  const [aberto, abrir] = useState(false);
  return (
    <section className="publicacoes" aria-label="Publicações da festa">
      <div className="linha-nota">
        <h2>Publicações</h2>
        <Botao
          variante="contorno"
          onClick={() => (conta.utilizador ? abrir(!aberto) : acoes.entrar())}
        >
          {aberto ? "Cancelar" : "Partilhar experiência"}
        </Botao>
      </div>
      {aberto && (
        <FormPublicacao
          edicao={edicao}
          csrf={conta.csrf!}
          aoPublicar={() => {
            abrir(false);
            acoes.atualizar();
          }}
        />
      )}
      {!aberto && !edicao.publicacoes.length && <p>Ainda não há publicações desta edição.</p>}
      {edicao.publicacoes.map((post) => (
        <CartaoPublicacao key={post.id} publicacao={post}>
          <GostosComentarios post={post} {...acoes} />
        </CartaoPublicacao>
      ))}
    </section>
  );
}
