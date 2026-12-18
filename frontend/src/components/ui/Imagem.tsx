import { useState } from "react";
import { Botao } from "./Botao";
import { Dialogo } from "./Dialogo";

export function Imagem({ src, alt }: { src: string; alt: string }) {
  const [aberta, abrir] = useState(false);
  return (
    <>
      <Botao className="miniatura" aria-label={"Ampliar " + alt} onClick={() => abrir(true)}>
        <img src={src} alt={alt} loading="lazy" />
      </Botao>
      {aberta && (
        <Dialogo titulo={alt} fechar={() => abrir(false)} classe="ampliada">
          <img src={src} alt={alt} />
        </Dialogo>
      )}
    </>
  );
}
