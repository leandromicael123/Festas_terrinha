import { Botao } from "./ui/Botao";
import { useRef, useState } from "react";
import { categorias, type Filtros } from "../pesquisa";
import type { Area } from "../api";

import { DataCivil } from "./ui/DataCivil";

const mesesDoAno = (ano: string) =>
  Array.from({ length: 12 }, (_, i) => {
    const valor = String(i + 1).padStart(2, "0");
    const ultimoDia = new Date(Number(ano), i + 1, 0);
    return {
      valor,
      nome: ultimoDia.toLocaleString("pt-PT", { month: "long" }),
      inicio: ano + "-" + valor + "-01",
      fim: ano + "-" + valor + "-" + ultimoDia.getDate(),
    };
  });

export function EscolherFiltros({
  atuais,
  modo,
  aplicar,
  areas: todas,
  anos,
  localidade,
}: {
  areas: Area[];
  anos: number[];
  localidade?: string;
  atuais: Filtros;
  modo: "datas" | "filtros" | "local";
  aplicar: (v: Partial<Filtros>) => void;
}) {
  const soData = modo === "datas";
  const soLocal = modo === "local";
  const corrente = new Date()
    .toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" })
    .slice(0, 4);
  const base = soData ? corrente : "";
  const [ano, mudarAno] = useState(atuais.ano || base);
  const [anoExplicito, marcarAno] = useState(Boolean(atuais.ano));
  const [nota, avaliar] = useState(atuais.nota);
  const [concelho, selecionar] = useState(atuais.concelho);
  const [info, aviso] = useState("");
  const pedidoLocal = useRef(0);
  const meses = ano ? mesesDoAno(ano) : [];
  const [inicio, desde] = useState(atuais.inicio);
  const [fim, ate] = useState(atuais.fim);
  const [distrito, zona] = useState(atuais.distrito);
  const [entrada, custo] = useState(atuais.entrada);
  const [categoria, escolher] = useState(atuais.categoria);
  const areas = todas.filter((a) => !ano || a.ano === Number(ano));
  const distritos = [...new Set(areas.map((a) => a.festa__distrito))].sort((a, b) =>
    a.localeCompare(b, "pt-PT"),
  );
  const municipios = [
    ...new Set(
      areas
        .filter((a) => !distrito || distrito === a.festa__distrito)
        .map((a) => a.festa__concelho),
    ),
  ].sort((a, b) => a.localeCompare(b, "pt-PT"));
  function cancelarLocalizacao() {
    pedidoLocal.current++;
    aviso("");
  }
  function naArea() {
    const pedido = ++pedidoLocal.current;
    const perfil = areas.find((a) => a.festa__concelho.toLowerCase() === localidade?.toLowerCase());
    const usar = (a: Area) => {
      selecionar(a.festa__concelho);
      zona("");
      aviso("Selecionámos " + a.festa__concelho + ". Confirma o concelho antes de aplicar.");
    };
    if (perfil) return usar(perfil);
    const falha = () => {
      if (pedido === pedidoLocal.current) aviso("Escolhe o concelho manualmente.");
    };
    if (!navigator.geolocation) return falha();
    aviso("A localizar…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (pedido !== pedidoLocal.current) return;
        const km = (a: Area) =>
          Math.hypot((a.latitude - coords.latitude) * 111, (a.longitude - coords.longitude) * 85);
        const perto = [...areas].sort((a, b) => km(a) - km(b))[0];
        if (perto && km(perto) <= 20) usar(perto);
        else falha();
      },
      falha,
      { timeout: 8000 },
    );
  }
  const invalido = Boolean(inicio && fim && fim < inicio);
  const completo = meses.find((m) => m.inicio === inicio && m.fim === fim);
  return (
    <form
      className="opcoes painel-filtros"
      data-modo={modo}
      onSubmit={(e) => {
        e.preventDefault();
        const periodo = inicio || fim || anoExplicito ? ano : "";
        if (!invalido)
          aplicar({ inicio, fim, distrito, entrada, categoria, nota, ano: periodo, concelho });
      }}
    >
      {modo === "filtros" && (
        <label>
          Categoria
          <select value={categoria} onChange={(e) => escolher(e.target.value)}>
            <option value="">Todas as categorias</option>
            {categorias.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      )}
      {modo === "filtros" && (
        <label>
          Avaliação mínima
          <select value={nota} onChange={(e) => avaliar(e.target.value)}>
            <option value="">Todas as avaliações</option>
            {[3, 4, 4.5, 5].map((n) => (
              <option key={n} value={n}>
                {n.toLocaleString("pt-PT")} ou mais
              </option>
            ))}
          </select>
        </label>
      )}
      {!soLocal && (
        <fieldset>
          <legend>
            {ano && anos.length < 2 && !atuais.favoritos ? "Datas de " + ano : "Datas"}
          </legend>
          <div className="atalhos">
            <Botao
              variante="texto"
              onClick={() => {
                const hoje = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Lisbon" });
                mudarAno(hoje.slice(0, 4));
                desde(hoje);
                ate(hoje);
              }}
            >
              Hoje
            </Botao>
            <select
              aria-label="Ano"
              value={ano}
              onChange={(e) => {
                cancelarLocalizacao();
                marcarAno(true);
                mudarAno(e.target.value);
                desde("");
                ate("");
                selecionar("");
                zona("");
              }}
            >
              <option value="">{atuais.favoritos ? "Todos os anos" : "A partir de hoje"}</option>
              {[...new Set([...anos, Number(corrente)])].sort().map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </div>
          {ano && (
            <>
              <div className="datas">
                <DataCivil ano={ano} nome="De" valor={inicio} mudar={desde} />
                <DataCivil ano={ano} nome="Até" valor={fim} mudar={ate} />
              </div>
              {invalido && (
                <p role="alert">A data final tem de ser igual ou posterior à inicial.</p>
              )}
              <label>
                Mês completo
                <select
                  value={completo?.valor ?? ""}
                  onChange={(e) => {
                    const mes = meses.find((m) => m.valor === e.target.value);
                    desde(mes?.inicio ?? "");
                    ate(mes?.fim ?? "");
                  }}
                >
                  <option value="">Escolher mês</option>
                  {meses.map((m) => (
                    <option key={m.valor} value={m.valor}>
                      {m.nome}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </fieldset>
      )}
      {!soData && (
        <div className="zona-filtros">
          <label>
            Distrito ou região autónoma
            <select
              value={distrito}
              onChange={(e) => {
                cancelarLocalizacao();
                zona(e.target.value);
                selecionar("");
              }}
            >
              <option value="">Todo o país</option>
              {distritos.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label>
            Concelho
            <select
              value={concelho}
              onChange={(e) => {
                cancelarLocalizacao();
                selecionar(e.target.value);
              }}
            >
              <option value="">Todos os concelhos</option>
              {municipios.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <Botao variante="texto" onClick={naArea}>
            Na minha área
          </Botao>
          {info && <p role="status">{info}</p>}
        </div>
      )}
      {modo === "filtros" && (
        <fieldset>
          <legend>Entrada</legend>
          {[
            ["", "Todas"],
            ["livre", "Livre"],
            ["paga", "Paga"],
          ].map(([v, texto]) => (
            <label className="radio" key={v}>
              <input
                type="radio"
                name="entrada"
                value={v}
                checked={entrada === v}
                onChange={() => custo(v)}
              />
              {texto}
            </label>
          ))}
        </fieldset>
      )}
      <div className="acoes">
        <Botao
          variante="texto"
          onClick={() => {
            cancelarLocalizacao();
            if (!soLocal) {
              desde("");
              ate("");
              marcarAno(false);
              mudarAno(base);
            }
            if (!soData) {
              selecionar("");
              zona("");
            }
            if (modo === "filtros") {
              avaliar("");
              custo("");
              escolher("");
            }
          }}
        >
          Limpar
        </Botao>
        <Botao type="submit" variante="principal" disabled={invalido}>
          {soLocal ? "Aplicar zona" : soData ? "Aplicar datas" : "Aplicar filtros"}
        </Botao>
      </div>
    </form>
  );
}
