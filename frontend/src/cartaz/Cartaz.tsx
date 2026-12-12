import { useEffect, useState } from "react";
import type { EdicaoFesta } from "../api";
import { obterJson } from "../pedidos";
import type { ItemCartaz } from "./tipos";
import "./cartaz.css";

interface Props {
  edicao: EdicaoFesta;
  // muda sempre que o cartaz é alterado noutro componente, para voltar a pedir a lista
  versao?: number;
}

// as horas vêm da API com fuso; mostram-se sempre na hora de Lisboa
const formatoDia = new Intl.DateTimeFormat("pt-PT", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Lisbon" });
const formatoHora = new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Lisbon" });

// Cartaz de uma edição (página P3): atuações agrupadas por dia, pela ordem das horas
function Cartaz({ edicao, versao }: Props) {
  const [itens, setItens] = useState<ItemCartaz[]>([]);
  // id da edição a que a lista pertence; 0 enquanto não chega a primeira resposta
  const [carregada, setCarregada] = useState(0);
  const [erro, setErro] = useState(false);

  // pede a lista quando muda a edição e quando a versão sobe
  useEffect(() => {
    // se a edição mudar antes de a resposta chegar, essa resposta já não interessa
    let ativo = true;
    setErro(false);
    obterJson("/api/catalogo/cartaz/" + edicao.id + "/")
      .then((dados: ItemCartaz[]) => {
        if (ativo) {
          setItens(dados);
          setCarregada(edicao.id);
        }
      })
      .catch(() => {
        if (ativo) {
          setErro(true);
        }
      });
    return () => {
      ativo = false;
    };
  }, [edicao.id, versao]);

  // a lista só é mostrada se for da edição que está aberta
  const pronto = carregada === edicao.id;

  // a API já devolve as atuações por ordem; aqui só se separam por dia
  const dias: { dia: string; itens: ItemCartaz[] }[] = [];
  if (pronto) {
    for (const item of itens) {
      const dia = formatoDia.format(new Date(item.inicio));
      const ultimo = dias[dias.length - 1];
      if (ultimo && ultimo.dia === dia) {
        ultimo.itens.push(item);
      } else {
        dias.push({ dia: dia, itens: [item] });
      }
    }
  }

  return (
    <section className="cartaz">
      <h2>Cartaz</h2>
      {erro && <p role="alert">Não foi possível carregar o cartaz.</p>}
      {!erro && !pronto && <p role="status">A carregar o cartaz…</p>}
      {!erro && pronto && itens.length === 0 && <p>O cartaz desta edição ainda não foi publicado.</p>}
      {dias.map((grupo) => (
        <div key={grupo.dia} className="cartaz-dia">
          <h3>{grupo.dia}</h3>
          {grupo.itens.map((item) => (
            <p key={item.id} className="cartaz-atuacao">
              <time dateTime={item.inicio}>{formatoHora.format(new Date(item.inicio))}</time>
              <span>
                <strong>{item.atividade}</strong>
                {item.artista && " · " + item.artista}
              </span>
            </p>
          ))}
        </div>
      ))}
    </section>
  );
}

export default Cartaz;
