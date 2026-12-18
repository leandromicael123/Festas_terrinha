import { MapPin, Star } from "lucide-react";
import type { Festa } from "../api";
import { datas, preco } from "../pesquisa";
import { Foto, Guardar, Pontuacao } from "./Festa";
import { Botao } from "./ui/Botao";

type Props = {
  festa: Festa;
  abrir: (item: Festa, opinioes?: boolean) => void;
  destaque?: boolean;
  amostra?: boolean;
  mostrarAno?: boolean;
  motivo?: string;
};

export function textoCartao(festa: Pick<Festa, "nome_festa" | "concelho" | "localidade">) {
  const { nome_festa, localidade, concelho } = festa;
  const sufixo = " (" + concelho + ")";
  const curto = nome_festa.endsWith(sufixo) ? nome_festa.slice(0, -sufixo.length) : nome_festa;
  const zona =
    localidade === concelho || curto === nome_festa ? localidade : localidade + ", " + concelho;
  const local = " em " + localidade;
  const titulo = curto.endsWith(local) ? curto.slice(0, -local.length) : curto;
  return { titulo, zona };
}

export function CartaoFesta({
  festa,
  abrir,
  destaque = false,
  amostra = false,
  mostrarAno,
  motivo,
}: Props) {
  const nome = festa.nome_festa;
  const { titulo, zona } = textoCartao(festa);
  const data = datas(festa.data_inicio, festa.data_fim) + (mostrarAno ? " " + festa.ano : "");
  return (
    <li className="cartao-festa">
      <Botao
        className={amostra ? "amostra" : destaque ? "chamada" : "resultado"}
        onClick={() => abrir(festa)}
      >
        <Foto festa={festa} uso={destaque || amostra ? "destaque" : "lista"} />
        {destaque || amostra ? (
          <>
            <b>{titulo}</b>
            <span className="terra">{zona}</span>
            {motivo && <span className="motivo">{motivo}</span>}
            <time dateTime={festa.data_inicio}>{data}</time>
            {festa.preco !== null && <span className="preco-mobile">{preco(festa.preco)}</span>}
          </>
        ) : (
          <>
            <strong>{data}</strong>
            <span className="nome">{titulo}</span>
            <span className="local">
              <MapPin />
              {zona}
            </span>
          </>
        )}
      </Botao>
      {((!destaque && !amostra) || festa.notas.total > 0) && (
        <Botao
          className="ver-opinioes"
          onClick={() => abrir(festa, true)}
          aria-label={
            (amostra
              ? "Opiniões sobre "
              : destaque
                ? "Avaliações em destaque de "
                : "Avaliações de ") + nome
          }
        >
          {festa.notas.total ? (
            <Pontuacao notas={festa.notas} />
          ) : (
            <span className="avaliar">
              <Star size={15} />
              Avaliar
            </span>
          )}
        </Botao>
      )}
      <Guardar festa={festa} />
    </li>
  );
}
