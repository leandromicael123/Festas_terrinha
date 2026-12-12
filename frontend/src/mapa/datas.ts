import type { EdicaoFesta } from "../api";

const formato = new Intl.DateTimeFormat("pt-PT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// as datas das edições são datas civis ("AAAA-MM-DD"), sem hora nem fuso
export function dataCivil(valor: string): string {
  return formato.format(new Date(valor + "T00:00:00Z"));
}

// "14 de junho de 2026 a 16 de junho de 2026", ou só um dia se a edição começa e acaba no mesmo
export function periodo(edicao: EdicaoFesta): string {
  if (edicao.data_inicio === edicao.data_fim) {
    return dataCivil(edicao.data_inicio);
  }
  return dataCivil(edicao.data_inicio) + " a " + dataCivil(edicao.data_fim);
}
