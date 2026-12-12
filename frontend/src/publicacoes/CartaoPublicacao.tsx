import type { ReactNode } from "react";
import type { Publicacao } from "./tipos";

interface Props {
  publicacao: Publicacao;
  children?: ReactNode;
}

// a data vem da API com fuso; mostra-se sempre na hora de Lisboa
const formatoData = new Intl.DateTimeFormat("pt-PT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Lisbon",
});

// Uma publicação: autor, data, texto e fotografias
function CartaoPublicacao({ publicacao, children }: Props) {
  return (
    <article className="cartao-publicacao">
      <div className="cartao-publicacao-topo">
        <strong>{publicacao.autor_nome}</strong>
        <time dateTime={publicacao.data}>{formatoData.format(new Date(publicacao.data))}</time>
      </div>
      <p>{publicacao.texto}</p>
      {publicacao.fotos.length > 0 && (
        <div className="cartao-publicacao-fotos">
          {publicacao.fotos.map((foto) => (
            <img key={foto} src={foto} alt={"Fotografia publicada por " + publicacao.autor_nome} />
          ))}
        </div>
      )}
      {children}
    </article>
  );
}

export default CartaoPublicacao;
