import { useState } from "react";
import type { FormEvent } from "react";
import type { EdicaoFesta } from "../api";
import { lerCookie } from "../csrf";
import { PEDIDO_FALHADO, SEM_SERVIDOR } from "../pedidos";
import { ASPETOS, type Aspeto } from "./tipos";

interface Props {
  edicao: EdicaoFesta;
  // etiquetas que o servidor aceita (vêm com as avaliações da edição)
  etiquetas: string[];
  aoAvaliar: () => void;
}

const SEM_NOTAS: Record<Aspeto, string> = { musica: "", gastronomia: "", precos: "", organizacao: "", acessos: "" };

// os mesmos limites que o servidor impõe (backend/comunidade/views.py)
const MAX_TEXTO = 2000;
const MAX_BYTES_FOTO = 5 * 1024 * 1024;

// Formulário de avaliação: nota global obrigatória; aspetos, etiquetas, comentário e fotografia opcionais
function FormAvaliacao({ edicao, etiquetas, aoAvaliar }: Props) {
  const [estrelas, setEstrelas] = useState(0);
  const [aspetos, setAspetos] = useState(SEM_NOTAS);
  // etiquetas que quem avalia assinalou
  const [escolhidas, setEscolhidas] = useState<string[]>([]);
  const [comentario, setComentario] = useState("");
  const [mensagem, setMensagem] = useState("");
  // verdadeiro enquanto o pedido segue para o servidor, para um segundo clique não o repetir
  const [aEnviar, setAEnviar] = useState(false);
  // verdadeiro depois de o servidor aceitar a avaliação
  const [guardada, setGuardada] = useState(false);

  // um só handler para os cinco aspetos
  const mudarAspeto = (campo: Aspeto, valor: string) => {
    setAspetos({ ...aspetos, [campo]: valor });
  };

  const mudarEtiqueta = (etiqueta: string) => {
    if (escolhidas.includes(etiqueta)) {
      setEscolhidas(escolhidas.filter((e) => e !== etiqueta));
    } else {
      setEscolhidas([...escolhidas, etiqueta]);
    }
  };

  const avaliar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (estrelas === 0) {
      setMensagem("Escolha a nota global, de 1 a 5 estrelas.");
      return;
    }
    const formulario = evento.currentTarget;
    const campoFoto = formulario.elements.namedItem("fotografia") as HTMLInputElement;
    const fotografia = campoFoto.files && campoFoto.files.length > 0 ? campoFoto.files[0] : null;
    // o limite é conferido aqui para dar uma mensagem clara; o servidor volta a conferi-lo
    if (fotografia !== null && fotografia.size > MAX_BYTES_FOTO) {
      setMensagem("A fotografia tem mais de 5 MB.");
      return;
    }
    const dados = new FormData();
    dados.append("estrelas_globais", String(estrelas));
    // um aspeto sem nota fica fora do pedido
    for (const aspeto of ASPETOS) {
      if (aspetos[aspeto.campo] !== "") {
        dados.append(aspeto.campo, aspetos[aspeto.campo]);
      }
    }
    dados.append("etiquetas", JSON.stringify(escolhidas));
    dados.append("comentario", comentario);
    if (fotografia !== null) {
      dados.append("fotografia", fotografia);
    }
    setAEnviar(true);
    fetch("/api/comunidade/avaliacoes/" + edicao.id + "/", {
      method: "POST",
      headers: { "X-CSRFToken": lerCookie("csrftoken") },
      body: dados,
    })
      .then((resposta) => {
        if (resposta.status === 201) {
          // o formulário dá lugar a um aviso; a página volta a pedir as avaliações e as médias
          setGuardada(true);
          aoAvaliar();
          return;
        }
        setAEnviar(false);
        if (resposta.status === 400) {
          setMensagem("Não foi possível guardar. Confirme se a fotografia é uma imagem. Cada conta avalia uma edição uma só vez.");
        } else if (resposta.status === 403) {
          setMensagem("A sessão terminou. Inicie sessão outra vez.");
        } else {
          setMensagem(PEDIDO_FALHADO);
        }
      })
      .catch(() => {
        setAEnviar(false);
        setMensagem(SEM_SERVIDOR);
      });
  };

  if (guardada) {
    return <p className="avaliacoes-aviso">Avaliação guardada.</p>;
  }

  return (
    <form className="form-avaliacao" onSubmit={avaliar}>
      <fieldset>
        <legend>Nota global</legend>
        {[1, 2, 3, 4, 5].map((nota) => (
          <label key={nota} className="form-avaliacao-nota">
            <input type="radio" name="estrelas" value={nota} checked={estrelas === nota} onChange={() => setEstrelas(nota)} />
            {nota} ★
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Notas por aspeto (opcional)</legend>
        {ASPETOS.map((aspeto) => (
          <label key={aspeto.campo}>
            {aspeto.nome}
            <select value={aspetos[aspeto.campo]} onChange={(e) => mudarAspeto(aspeto.campo, e.target.value)}>
              <option value="">sem nota</option>
              {[1, 2, 3, 4, 5].map((nota) => (
                <option key={nota} value={nota}>
                  {nota}
                </option>
              ))}
            </select>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Etiquetas (opcional)</legend>
        {etiquetas.map((etiqueta) => (
          <label key={etiqueta} className="form-avaliacao-etiqueta">
            <input type="checkbox" checked={escolhidas.includes(etiqueta)} onChange={() => mudarEtiqueta(etiqueta)} />
            {etiqueta}
          </label>
        ))}
      </fieldset>
      <label>
        Comentário (opcional)
        <textarea value={comentario} onChange={(e) => setComentario(e.target.value)} rows={3} maxLength={MAX_TEXTO} />
      </label>
      <label>
        Fotografia (opcional, com 5 MB no máximo)
        <input type="file" name="fotografia" accept="image/*" />
      </label>
      <button type="submit" disabled={aEnviar}>
        {aEnviar ? "A guardar…" : "Avaliar"}
      </button>
      {mensagem && <p role="alert">{mensagem}</p>}
    </form>
  );
}

export default FormAvaliacao;
