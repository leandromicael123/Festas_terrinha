export const comunidade = {
  publicacoes: (edicao: number) => "/api/comunidade/publicacoes/" + edicao + "/",
  gostos: (post: number) => "/api/comunidade/publicacoes/" + post + "/gostos/",
  comentarios: (post: number) => "/api/comunidade/publicacoes/" + post + "/comentarios/",
  comentario: (id: number) => "/api/comunidade/comentarios/" + id + "/",
  avaliacoes: (edicao: number) => "/api/catalogo/edicoes/" + edicao + "/avaliacoes/",
  denuncia: (tipo: string, id: number) => "/api/denuncias/" + tipo + "/" + id + "/",
  resposta: (id: number) => "/api/avaliacoes/" + id + "/resposta/",
};
