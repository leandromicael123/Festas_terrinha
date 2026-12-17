import { MapPin, Star } from "lucide-react";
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
  amostra?: boolean;
  mostrarAno?: boolean;
  motivo?: string;
};

export function CartaoFesta({ festa, conta, abrir, destaque = false, amostra = false, mostrarAno, motivo }: Props) {
  const nome = festa.nome_festa;
  const data = datas(festa.data_inicio, festa.data_fim) + (mostrarAno ? " " + festa.ano : "");
  return <li className="cartao-festa">
    <Botao className={amostra ? "amostra" : destaque ? "chamada" : "resultado"} onClick={() => abrir(festa)}>
      <Foto festa={festa} uso={destaque || amostra ? "destaque" : "lista"} />
      {destaque || amostra ? <>
        <b>{nome}</b>
        <span className="terra">{festa.localidade}</span>
        {motivo && <span className="motivo">{motivo}</span>}
        <time dateTime={festa.data_inicio}>{data}</time>
        {festa.preco !== null && <span className="preco-mobile">{preco(festa.preco)}</span>}
      </> : <>
        <strong>{data}</strong>
        <span className="nome">{nome}</span>
        <span className="local"><MapPin />{festa.localidade}</span>
      </>}
    </Botao>
    {((!destaque && !amostra) || festa.notas.total > 0) && <Botao className="ver-opinioes" onClick={() => abrir(festa, true)}
      aria-label={(amostra ? "Opiniões sobre " : destaque ? "Avaliações em destaque de " : "Avaliações de ") + nome}>
      {festa.notas.total ? <Pontuacao notas={festa.notas} /> :
        <span className="avaliar"><Star size={15} />Avaliar</span>}
    </Botao>}
    <Guardar festa={festa} conta={conta} />
  </li>;
}
