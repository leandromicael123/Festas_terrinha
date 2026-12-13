// Publicação tal como a API a devolve em /api/comunidade/publicacoes/<id da edição>/
export interface Publicacao {
  id: number;
  user: number;
  edicao: number;
  texto: string;
  data: string;
  autor_nome: string;
  fotos: string[];
}
