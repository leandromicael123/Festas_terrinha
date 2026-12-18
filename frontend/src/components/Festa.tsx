import { useConta } from "../contexts/ContaContext";
import { Botao } from "./ui/Botao";
import miniaturas from "../miniaturas.json";
import { useState } from "react";
import { Heart, Star } from "lucide-react";
import type { Festa, Notas } from "../api";

export function AvisoConta() {
  const conta = useConta();
  if (!conta.erro) return null;
  return (
    <div role="alert">
      {conta.erro}{" "}
      {conta.falhaFavoritos && (
        <Botao variante="texto" disabled={conta.ocupado} onClick={conta.recarregarConta}>
          Voltar a carregar a conta
        </Botao>
      )}
    </div>
  );
}

export const media = new Intl.NumberFormat("pt-PT", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function Pontuacao({ notas }: { notas: Notas }) {
  return (
    <span
      className="pontuacao"
      title={notas.demonstracao ? "Inclui avaliações de exemplo" : undefined}
    >
      <Star size={16} aria-hidden="true" fill={notas.total ? "currentColor" : "none"} />
      {notas.media === null ? (
        "Sem avaliações"
      ) : (
        <>
          <b>{media.format(notas.media)}</b> ({notas.total})
        </>
      )}
    </span>
  );
}

export function Guardar({ festa, texto = false }: { festa: Festa; texto?: boolean }) {
  const conta = useConta();
  const ativo = conta.ids.includes(festa.id);
  const nome = ativo ? "Retirar dos favoritos" : "Guardar nos favoritos";
  return (
    <Botao
      aria-label={nome + " — " + festa.nome_festa}
      aria-pressed={ativo}
      variante={texto ? "principal" : "icone"}
      className={texto ? undefined : "coracao"}
      disabled={conta.ocupado || conta.falhaFavoritos}
      onClick={() => conta.alternar(festa.id)}
    >
      <Heart fill={ativo ? "currentColor" : "none"} />
      {texto && nome}
    </Botao>
  );
}

const tamanhos = {
  lista:
    "(max-width:620px) 140px, (max-width:800px) 46vw, (max-width:1060px) 31vw, min(23vw, 390px)",
  destaque: "(max-width:620px) calc(100vw - 32px), (max-width:1060px) 30vw, min(23vw, 390px)",
  calendario: "136px",
};

export function Foto({
  festa,
  uso = "lista",
}: {
  festa: Pick<Festa, "capa" | "foto_organizacao">;
  uso?: keyof typeof tamanhos;
}) {
  const [falhou, erro] = useState<string>();
  const foto = festa.capa ? "/festas/" + festa.capa + ".webp" : festa.foto_organizacao;
  const variantes = Object.hasOwn(miniaturas, festa.capa)
    ? miniaturas[festa.capa as keyof typeof miniaturas]
    : undefined;
  const [semMini, original] = useState<string>();
  const srcSet = semMini !== foto && falhou !== foto ? variantes : undefined;
  return (
    <img
      className={"foto " + festa.capa}
      alt=""
      loading="lazy"
      srcSet={srcSet}
      sizes={srcSet ? tamanhos[uso] : undefined}
      decoding="async"
      src={foto && foto !== falhou ? foto : "/manjerico.svg"}
      onError={() => (srcSet ? original(foto ?? undefined) : erro(foto ?? undefined))}
    />
  );
}
