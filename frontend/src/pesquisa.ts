export const categorias = ["Romarias", "Festas populares", "Feiras", "Gastronomia", "Festivais"];
export const ordens = {
  destaques: "Destaques",
  data: "Por data",
  nome: "Nome de A a Z",
  preco: "Menor preço",
};
export const inicial = {
  q: "",
  ano: "",
  nota: "",
  concelho: "",
  categoria: "",
  inicio: "",
  fim: "",
  distrito: "",
  entrada: "",
  ordem: "data",
  favoritos: "",
  pagina: "1",
};
export type Filtros = typeof inicial;
export const favoritosIniciais: Filtros = { ...inicial, favoritos: "1", ano: "" };

export function lerFiltros(query: string) {
  const p = new URLSearchParams(query);
  const filtros = { ...inicial };
  for (const chave of Object.keys(inicial) as (keyof Filtros)[]) {
    filtros[chave] = p.get(chave) || inicial[chave];
  }
  if (!/^\d{4}$/.test(filtros.ano)) filtros.ano = (filtros.inicio || filtros.fim).slice(0, 4);
  if (!Object.hasOwn(ordens, filtros.ordem)) filtros.ordem = "destaques";
  if (!categorias.includes(filtros.categoria)) filtros.categoria = "";
  if (filtros.favoritos !== "1") filtros.favoritos = "";
  if (filtros.favoritos && !p.has("ano") && !filtros.inicio && !filtros.fim) filtros.ano = "";
  if (!/^[1-9]\d{0,3}$/.test(filtros.pagina)) filtros.pagina = "1";
  return filtros;
}

export function parametros(f: Filtros, guardados?: number[]) {
  const p = new URLSearchParams();
  for (const k of Object.keys(f) as (keyof Filtros)[]) {
    if (f[k] && f[k] !== inicial[k]) p.set(k, f[k]);
  }
  if (f.favoritos && f.ano) p.set("ano", f.ano);
  if (guardados && f.favoritos) {
    p.delete("favoritos");
    p.set("ids", guardados.join(",") || "0");
  }
  return p.toString();
}

const meses = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function datas(inicio: string, fim: string) {
  if (!inicio && !fim) return "Quando?";
  const [, m, d] = inicio.split("-").map(Number);
  const [, mes, dia] = fim.split("-").map(Number);
  const primeira = d + " " + meses[m - 1];
  const ultima = dia + " " + meses[mes - 1];
  if (!inicio) return "Até " + ultima;
  if (!fim) return "Desde " + primeira;
  if (inicio === fim) return primeira;
  if (m !== mes) return primeira + " a " + ultima;
  return d + (dia === d + 1 ? " e " : " a ") + ultima;
}

export function preco(valor: string | null) {
  if (valor === null) return "Consultar preços no programa";
  return Number(valor) === 0
    ? "Entrada livre"
    : "A partir de " + Number(valor).toLocaleString("pt-PT") + " €";
}
