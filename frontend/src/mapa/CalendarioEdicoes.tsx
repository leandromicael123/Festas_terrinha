import { useEffect, useState } from "react";
import type { EdicaoFesta } from "../api";
import "./mapa.css";

interface Props {
  edicoes: EdicaoFesta[];
  aoAbrir: (edicao: EdicaoFesta) => void;
}

const DIAS_DA_SEMANA = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const formatoMes = new Intl.DateTimeFormat("pt-PT", { month: "long", year: "numeric" });

// "AAAA-MM-DD" de um dia, para comparar com as datas das edições
function textoDoDia(ano: number, mes: number, dia: number): string {
  return ano + "-" + String(mes + 1).padStart(2, "0") + "-" + String(dia).padStart(2, "0");
}

// Dia que decide o mês em que o calendário abre:
// - o início da edição mais próxima que ainda não terminou (ou hoje, se essa edição já começou);
// - se já terminaram todas, o início da edição mais recente;
// - sem edições, o dia de hoje.
function diaDeAbertura(edicoes: EdicaoFesta[]): string {
  const agora = new Date();
  const hoje = textoDoDia(agora.getFullYear(), agora.getMonth(), agora.getDate());
  let proxima = "";
  let ultima = "";
  for (const edicao of edicoes) {
    if (edicao.data_fim >= hoje && (proxima === "" || edicao.data_inicio < proxima)) {
      proxima = edicao.data_inicio;
    }
    if (edicao.data_inicio > ultima) {
      ultima = edicao.data_inicio;
    }
  }
  if (proxima !== "") {
    return proxima < hoje ? hoje : proxima;
  }
  if (ultima !== "") {
    return ultima;
  }
  return hoje;
}

// Calendário das edições (página P1): cada edição aparece em todos os dias entre o início e o fim
function CalendarioEdicoes({ edicoes, aoAbrir }: Props) {
  const abertura = diaDeAbertura(edicoes);
  const [ano, setAno] = useState(Number(abertura.substring(0, 4)));
  // os meses contam-se de 0 (janeiro) a 11 (dezembro), como no objeto Date
  const [mes, setMes] = useState(Number(abertura.substring(5, 7)) - 1);

  // quando as edições recebidas mudam (outra pesquisa, por exemplo), o calendário vai para o mês de abertura
  useEffect(() => {
    setAno(Number(abertura.substring(0, 4)));
    setMes(Number(abertura.substring(5, 7)) - 1);
  }, [abertura]);

  const mudarMes = (passo: number) => {
    const novo = new Date(ano, mes + passo, 1);
    setAno(novo.getFullYear());
    setMes(novo.getMonth());
  };

  // células do mês: vazias até ao primeiro dia (a semana começa à segunda-feira) e depois os dias
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const vaziasAntes = (new Date(ano, mes, 1).getDay() + 6) % 7;
  const celulas: (number | null)[] = [];
  for (let i = 0; i < vaziasAntes; i++) {
    celulas.push(null);
  }
  for (let dia = 1; dia <= diasNoMes; dia++) {
    celulas.push(dia);
  }
  while (celulas.length % 7 !== 0) {
    celulas.push(null);
  }
  const semanas: (number | null)[][] = [];
  for (let i = 0; i < celulas.length; i += 7) {
    semanas.push(celulas.slice(i, i + 7));
  }

  // edições que decorrem num dia: começam nesse dia ou antes e acabam nesse dia ou depois
  const edicoesDoDia = (dia: number) => {
    const texto = textoDoDia(ano, mes, dia);
    return edicoes.filter((edicao) => edicao.data_inicio <= texto && texto <= edicao.data_fim);
  };

  return (
    <div className="calendario-edicoes">
      <div className="calendario-topo">
        <button type="button" onClick={() => mudarMes(-1)} aria-label="Mês anterior">
          ‹
        </button>
        <strong>{formatoMes.format(new Date(ano, mes, 1))}</strong>
        <button type="button" onClick={() => mudarMes(1)} aria-label="Mês seguinte">
          ›
        </button>
      </div>
      <table>
        <thead>
          <tr>
            {DIAS_DA_SEMANA.map((nome) => (
              <th key={nome}>{nome}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanas.map((semana, indice) => (
            <tr key={indice}>
              {semana.map((dia, posicao) => (
                <td key={posicao} data-dia={dia === null ? undefined : textoDoDia(ano, mes, dia)}>
                  {dia !== null && <span className="calendario-dia">{dia}</span>}
                  {dia !== null &&
                    edicoesDoDia(dia).map((edicao) => (
                      <button type="button" key={edicao.id} className="calendario-edicao" onClick={() => aoAbrir(edicao)}>
                        {edicao.nome_festa}
                      </button>
                    ))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default CalendarioEdicoes;
