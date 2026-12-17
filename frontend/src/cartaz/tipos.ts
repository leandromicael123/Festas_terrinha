// Atuação do cartaz, tal como a API a devolve em /api/catalogo/cartaz/<id da edição>/
export interface ItemCartaz {
  id: number;
  edicao: number;
  artista: string;
  atividade: string;
  inicio: string | null;
  dia: string | null;
}

// Fotografia ou vídeo de uma edição: só um dos dois campos vem preenchido
export interface MediaEdicao {
  id: number;
  edicao: number;
  fotografia: string | null;
  video_url: string;
}
