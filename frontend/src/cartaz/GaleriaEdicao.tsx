import { useEffect, useState } from "react";
import type { EdicaoFesta } from "../api";
import { obterJson } from "../pedidos";
import type { MediaEdicao } from "./tipos";
import "./cartaz.css";

interface Props {
  edicao: EdicaoFesta;
  // muda sempre que a multimédia é alterada noutro componente, para voltar a pedir a lista
  versao?: number;
}

// Fotografias e vídeos de uma edição (página P3)
function GaleriaEdicao({ edicao, versao }: Props) {
  const [lista, setLista] = useState<MediaEdicao[]>([]);
  // id da edição a que a lista pertence; 0 enquanto não chega a primeira resposta
  const [carregada, setCarregada] = useState(0);
  const [erro, setErro] = useState(false);

  // pede a lista quando muda a edição e quando a versão sobe
  useEffect(() => {
    // se a edição mudar antes de a resposta chegar, essa resposta já não interessa
    let ativo = true;
    setErro(false);
    obterJson("/api/catalogo/multimedia/" + edicao.id + "/")
      .then((dados: MediaEdicao[]) => {
        if (ativo) {
          setLista(dados);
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

  if (erro) {
    return (
      <section className="galeria-edicao">
        <h2>Fotografias e vídeos</h2>
        <p role="alert">Não foi possível carregar as fotografias e os vídeos.</p>
      </section>
    );
  }
  // enquanto a lista não chega, ou se a edição não tiver fotografias nem vídeos, a secção não aparece
  if (carregada !== edicao.id || lista.length === 0) {
    return null;
  }

  // cada registo é uma fotografia ou um vídeo
  const fotografias = lista.filter((media) => media.fotografia !== null);
  const videos = lista.filter((media) => media.video_url !== "");

  return (
    <section className="galeria-edicao">
      <h2>Fotografias e vídeos</h2>
      {fotografias.length > 0 && (
        <div className="galeria-fotos">
          {fotografias.map((media) => (
            <a key={media.id} href={media.fotografia ?? ""} target="_blank" rel="noreferrer">
              <img src={media.fotografia ?? ""} alt={"Fotografia de " + edicao.nome_festa} />
            </a>
          ))}
        </div>
      )}
      {videos.map((media, indice) => (
        <p key={media.id}>
          <a href={media.video_url} target="_blank" rel="noreferrer">
            Ver vídeo {indice + 1}
          </a>
        </p>
      ))}
    </section>
  );
}

export default GaleriaEdicao;
