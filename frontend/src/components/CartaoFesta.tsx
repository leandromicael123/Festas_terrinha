import { MapPin } from "lucide-react";
import type { Festa } from "../api";
import { datas, preco } from "../pesquisa";
import type { useConta } from "../useConta";
import { Foto, Guardar, Pontuacao } from "./Festa";
import { Botao } from "./ui/Botao";

type Props = {
  festa: Festa;
  conta: ReturnType<typeof useConta>;
  abrir: (item: Festa, opinioes?: boolean) => void;
  destaque?: boolean;
  mostrarAno?: boolean;
};

export function CartaoFesta({ festa, conta, abrir, destaque = false, mostrarAno }: Props) {
  const nome = festa.nome_festa;
  const data = datas(festa.data_inicio, festa.data_fim) + (mostrarAno ? " " + festa.ano : "");
  return <li className="cartao-festa">
    <Botao className={destaque ? "chamada" : "resultado"} onClick={() => abrir(festa)}>
      <Foto festa={festa} />
      {destaque ? <>
        <b>{nome}</b>
        <span className="terra">{festa.localidade}</span>
        <time dateTime={festa.data_inicio}>{data}</time>
        {festa.preco !== null && <span className="preco-mobile">{preco(festa.preco)}</span>}
      </> : <>
        <strong>{data}</strong>
        <span className="nome">{nome}</span>
        <span className="local"><MapPin />{festa.localidade}</span>
      </>}
    </Botao>
    <Botao className="ver-opinioes" onClick={() => abrir(festa, true)}
      aria-label={(destaque ? "Avaliações em destaque de " : "Avaliações de ") + nome}>
      <Pontuacao notas={festa.notas} />
    </Botao>
    <Guardar festa={festa} conta={conta} />
  </li>;
}
