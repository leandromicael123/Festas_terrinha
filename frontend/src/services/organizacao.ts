const gestao = "/api/catalogo/gestao/";

export const organizacao = {
  gestao,
  pagina: gestao + "pagina/",
  publica: (chave: string) => "/api/catalogo/organizadores/" + chave + "/",
  edicao: (id: number) => gestao + id + "/",
  cartaz: (edicao: number) => "/api/catalogo/cartaz/" + edicao + "/",
  atuacao: (id: number) => "/api/catalogo/itemcartaz/" + id + "/",
  multimedia: (edicao: number) => "/api/catalogo/multimedia/" + edicao + "/",
  ficheiro: (id: number) => "/api/catalogo/mediaedicao/" + id + "/",
};
