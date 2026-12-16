import { Botao } from "./ui/Botao";
import { useState } from "react";
import { Heart, Star } from "lucide-react";
import type { Festa, Notas } from "../api";
import type { useConta } from "../useConta";

type Conta = ReturnType<typeof useConta>;

export function AvisoConta({ conta }: { conta: Conta }) {
  if (!conta.erro) return null;
  return <div role="alert">
    {conta.erro} {conta.falhaFavoritos && <Botao variante="texto"
      disabled={conta.ocupado} onClick={conta.recarregarConta}>
      Voltar a carregar a conta
    </Botao>}
  </div>;
}

export const media = new Intl.NumberFormat("pt-PT", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function Pontuacao({ notas }: { notas: Notas }) {
  return <span className="pontuacao">
    <Star size={16} aria-hidden="true" fill={notas.total ? "currentColor" : "none"} />
    {notas.media === null ? "Sem avaliações" : <>
      <b>{media.format(notas.media)}</b> ({notas.total})
      {notas.demonstracao && <small>Demonstração</small>}
    </>}
  </span>;
}

export function Guardar({ festa, conta, texto = false }: { festa: Festa; conta: Conta; texto?: boolean }) {
  const ativo = conta.ids.includes(festa.id);
  const nome = ativo ? "Retirar dos favoritos" : "Guardar nos favoritos";
  return <Botao aria-label={nome + " — " + festa.nome_festa} aria-pressed={ativo}
    variante={texto ? "principal" : "icone"} className={texto ? undefined : "coracao"}
    disabled={conta.ocupado || conta.falhaFavoritos}
    onClick={() => conta.alternar(festa.id)}>
    <Heart fill={ativo ? "currentColor" : "none"} />{texto && nome}
  </Botao>;
}

export function Foto({ festa }: { festa: Festa }) {
  const [falhou, erro] = useState<string>();
  const foto = festa.capa ? "/festas/" + festa.capa + ".webp" : festa.foto_organizacao;
  return <img className={"foto " + festa.capa} alt="" loading="lazy"
    src={foto && foto !== falhou ? foto : "/manjerico.svg"}
    onError={() => erro(foto ?? undefined)} />;
}
