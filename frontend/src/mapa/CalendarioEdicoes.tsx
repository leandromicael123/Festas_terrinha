import { useState } from "react";
import type { Festa } from "../api";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Botao } from "../components/ui/Botao";
import { Foto } from "../components/Festa";
import { datas } from "../pesquisa";
import "./mapa.css";

interface Props {
  edicoes: Festa[];
  inicio: string;
  fim: string;
  aoAbrir: (edicao: Festa) => void;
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
function diaDeAbertura(edicoes: Festa[]): string {
  const agora = new Date();
  const hoje = agora.toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" });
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
function CalendarioEdicoes({ edicoes, aoAbrir, inicio, fim }: Props) {
  const primeira = edicoes.map((e) => e.data_inicio).sort()[0];
  const proposta = inicio ? (primeira > inicio ? primeira : inicio) : diaDeAbertura(edicoes);
  const abertura = fim && proposta > fim ? fim : proposta;
  const [dia, marcar] = useState<string>(() => history.state?.dia ?? abertura);
  function selecionar(valor: string) {
    history.replaceState({ ...history.state, dia: valor }, "");
    marcar(valor);
  }
  const [ano, mes] = dia.split("-").map(Number);
  const mudarMes = (passo: number) => {
    const novo = new Date(ano, mes - 1 + passo, 1);
    selecionar(textoDoDia(novo.getFullYear(), novo.getMonth(), 1));
  };
  const mesAtual = new Date(ano, mes - 1, 1);
  const vazias = (mesAtual.getDay() + 6) % 7;
  const dias = new Date(ano, mes, 0).getDate();
  const doDia = (data: string) =>
    edicoes.filter(
      (e) =>
        (!inicio || data >= inicio) &&
        (!fim || data <= fim) &&
        e.data_inicio <= data &&
        data <= e.data_fim,
    );
  const selecionadas = doDia(dia);
  return (
    <section className="agenda" aria-label="Calendário de festas">
      <div>
        <div className="mes">
          <Botao variante="icone" onClick={() => mudarMes(-1)} aria-label="Mês anterior">
            <ChevronLeft />
          </Botao>
          <h2 aria-live="polite">{formatoMes.format(mesAtual)}</h2>
          <Botao variante="icone" onClick={() => mudarMes(1)} aria-label="Mês seguinte">
            <ChevronRight />
          </Botao>
        </div>
        <div className="dias">
          {DIAS_DA_SEMANA.map((nome) => (
            <span key={nome}>{nome}</span>
          ))}
          {Array.from({ length: dias }, (_, i) => {
            const data = textoDoDia(ano, mes - 1, i + 1);
            const n = doDia(data).length;
            return (
              <Botao
                key={data}
                style={i ? undefined : { gridColumn: vazias + 1 }}
                aria-label={datas(data, data) + ", " + n + (n === 1 ? " festa" : " festas")}
                aria-pressed={dia === data}
                data-festas={n > 0}
                onClick={() => selecionar(data)}
              >
                {i + 1}
              </Botao>
            );
          })}
        </div>
      </div>
      <div className="agenda-lista" aria-live="polite">
        <h2>
          {new Date(dia + "T12:00").toLocaleDateString("pt-PT", { day: "numeric", month: "long" })}
        </h2>
        {!selecionadas.length && <p>Sem festas neste dia. Escolhe uma data assinalada.</p>}
        {selecionadas.map((e) => (
          <Botao key={e.id} onClick={() => aoAbrir(e)}>
            <Foto festa={e} uso="calendario" />
            <span>
              <time>{datas(e.data_inicio, e.data_fim)}</time>
              <strong>{e.nome_festa}</strong>
              {e.localidade}
            </span>
          </Botao>
        ))}
      </div>
    </section>
  );
}

export default CalendarioEdicoes;
