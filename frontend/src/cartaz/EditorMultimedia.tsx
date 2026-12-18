import { organizacao } from "../services/organizacao";
import { Fotografias } from "../components/ui/Fotografias";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { EdicaoFesta } from "../api";
import { Botao } from "../components/ui/Botao";
import { pedido, enviar as enviarPedido, PEDIDO_FALHADO, SEM_SERVIDOR } from "../api";
import type { MediaEdicao } from "./tipos";
import "./cartaz.css";

interface Props {
  edicao: EdicaoFesta;
  csrf: string;
  // avisa a página de que a multimédia mudou
  aoAlterar?: () => void;
}

// o mesmo limite que o servidor impõe (backend/catalogo/views_cartaz.py)
const MAX_BYTES_FOTO = 5 * 1024 * 1024;

// Editor da multimédia (página P7): fotografias enviadas e vídeos por endereço
function EditorMultimedia({ edicao, aoAlterar, csrf }: Props) {
  const [lista, setLista] = useState<MediaEdicao[]>([]);
  // id da edição a que a lista pertence; 0 enquanto não chega a primeira resposta
  const [carregada, setCarregada] = useState(0);
  const [erro, setErro] = useState(false);
  // sobe uma unidade depois de cada alteração, para o efeito voltar a pedir a lista
  const [versao, setVersao] = useState(0);
  const [video, setVideo] = useState("");
  const [mensagem, setMensagem] = useState("");
  // verdadeiro enquanto um pedido segue para o servidor, para um segundo clique não o repetir
  const [aEnviar, setAEnviar] = useState(false);

  // pede a lista quando muda a edição e quando a versão sobe
  useEffect(() => {
    // se a edição mudar antes de a resposta chegar, essa resposta já não interessa
    let ativo = true;
    setErro(false);
    pedido<MediaEdicao[]>(organizacao.multimedia(edicao.id))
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

  // ao abrir outra edição, o formulário do vídeo recomeça vazio
  useEffect(() => {
    setVideo("");
    setMensagem("");
  }, [edicao.id]);

  const depoisDeAlterar = () => {
    setMensagem("");
    setVersao((anterior) => anterior + 1);
    if (aoAlterar) aoAlterar();
  };

  const semResposta = () => {
    setAEnviar(false);
    setMensagem(SEM_SERVIDOR);
  };

  const enviar = (dados: FormData, formulario: HTMLFormElement) => {
    setAEnviar(true);
    enviarPedido(organizacao.multimedia(edicao.id), {
      method: "POST",
      headers: { "X-CSRFToken": csrf },
      body: dados,
    })
      .then((resposta) => {
        setAEnviar(false);
        if (resposta.status === 201) {
          formulario.reset();
          setVideo("");
          depoisDeAlterar();
        } else if (resposta.status === 400) {
          setMensagem(
            "Não foi possível guardar. Confirma se o ficheiro é uma imagem ou se o endereço está completo.",
          );
        } else if (resposta.status === 403) {
          setMensagem("Só o organizador validado desta edição pode alterar a multimédia.");
        } else {
          setMensagem(PEDIDO_FALHADO);
        }
      })
      .catch(semResposta);
  };

  const juntarFotografia = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const campo = formulario.elements.namedItem("fotografia") as HTMLInputElement;
    if (!campo.files || campo.files.length === 0) {
      return;
    }
    // o limite é conferido aqui para dar uma mensagem clara; o servidor volta a conferi-lo
    if (campo.files[0].size > MAX_BYTES_FOTO) {
      setMensagem("A fotografia tem mais de 5 MB.");
      return;
    }
    const dados = new FormData();
    dados.append("fotografia", campo.files[0]);
    enviar(dados, formulario);
  };

  const juntarVideo = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    // o servidor só aceita endereços http e https; a comparação faz-se em minúsculas ("HTTPS://..." também serve)
    const emMinusculas = video.toLowerCase();
    if (!emMinusculas.startsWith("http://") && !emMinusculas.startsWith("https://")) {
      setMensagem("O endereço do vídeo tem de começar por http:// ou https://.");
      return;
    }
    const dados = new FormData();
    dados.append("video_url", video);
    enviar(dados, evento.currentTarget);
  };

  const apagar = (media: MediaEdicao) => {
    if (!window.confirm("Apagar este elemento?")) {
      return;
    }
    setAEnviar(true);
    enviarPedido(organizacao.ficheiro(media.id), {
      method: "DELETE",
      headers: { "X-CSRFToken": csrf },
    })
      .then((resposta) => {
        setAEnviar(false);
        if (resposta.status === 204) {
          depoisDeAlterar();
        } else if (resposta.status === 403) {
          setMensagem("Só o organizador validado desta edição pode alterar a multimédia.");
        } else {
          setMensagem(PEDIDO_FALHADO);
        }
      })
      .catch(semResposta);
  };

  // a lista só é mostrada se for da edição que está aberta
  const pronta = carregada === edicao.id;

  return (
    <section className="editor-multimedia">
      <h2>Editar fotografias e vídeos</h2>
      {erro && <p role="alert">Não foi possível carregar as fotografias e os vídeos.</p>}
      {!erro && !pronta && <p role="status">A carregar as fotografias e os vídeos…</p>}
      {pronta && lista.length === 0 && <p>Esta edição ainda não tem fotografias nem vídeos.</p>}
      {pronta && lista.length > 0 && (
        <div className="editor-multimedia-lista">
          {lista.map((media) => (
            <div key={media.id}>
              {media.fotografia !== null ? (
                <img src={media.fotografia} alt="Fotografia da edição" />
              ) : (
                <span>{media.video_url}</span>
              )}
              <Botao variante="texto" onClick={() => apagar(media)} disabled={aEnviar}>
                Apagar
              </Botao>
            </div>
          ))}
        </div>
      )}
      <form className="opcoes" onSubmit={juntarFotografia}>
        <Fotografias required titulo="Fotografia (até 5 MB)" />
        <Botao variante="principal" type="submit" disabled={aEnviar}>
          Juntar fotografia
        </Botao>
      </form>
      <form className="opcoes" onSubmit={juntarVideo}>
        <label>
          Endereço do vídeo
          <input
            type="url"
            value={video}
            onChange={(e) => setVideo(e.target.value)}
            placeholder="https://"
            maxLength={200}
            required
          />
        </label>
        <Botao variante="principal" type="submit" disabled={aEnviar}>
          Juntar vídeo
        </Botao>
      </form>
      {mensagem && <p role="alert">{mensagem}</p>}
    </section>
  );
}

export default EditorMultimedia;
