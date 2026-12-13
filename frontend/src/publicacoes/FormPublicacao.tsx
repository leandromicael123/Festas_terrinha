import { useState } from "react";
import type { FormEvent } from "react";
import type { EdicaoFesta } from "../api";
import { lerCookie } from "../csrf";
import { PEDIDO_FALHADO, SEM_SERVIDOR } from "../pedidos";

interface Props {
  edicao: EdicaoFesta;
  aoPublicar: () => void;
}

// os mesmos limites que o servidor impõe (backend/comunidade/views.py)
const MAX_TEXTO = 2000;
const MAX_FOTOS = 6;
const MAX_BYTES_FOTO = 5 * 1024 * 1024;

// Formulário de publicação: texto obrigatório e fotografias opcionais
function FormPublicacao({ edicao, aoPublicar }: Props) {
  const [texto, setTexto] = useState("");
  const [mensagem, setMensagem] = useState("");
  // verdadeiro enquanto o pedido segue para o servidor, para um segundo clique não publicar duas vezes
  const [aEnviar, setAEnviar] = useState(false);

  const publicar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const campoFotos = formulario.elements.namedItem("fotografias") as HTMLInputElement;
    const ficheiros = Array.from(campoFotos.files ?? []);
    // os limites são conferidos aqui para dar uma mensagem clara; o servidor volta a conferi-los
    if (ficheiros.length > MAX_FOTOS) {
      setMensagem("Cada publicação leva no máximo " + MAX_FOTOS + " fotografias.");
      return;
    }
    for (const ficheiro of ficheiros) {
      if (ficheiro.size > MAX_BYTES_FOTO) {
        setMensagem("A fotografia «" + ficheiro.name + "» tem mais de 5 MB.");
        return;
      }
    }
    // o texto e os ficheiros seguem juntos num FormData
    const dados = new FormData();
    dados.append("texto", texto);
    for (const ficheiro of ficheiros) {
      dados.append("fotografias", ficheiro);
    }
    setAEnviar(true);
    fetch("/api/comunidade/publicacoes/" + edicao.id + "/", {
      method: "POST",
      headers: { "X-CSRFToken": lerCookie("csrftoken") },
      body: dados,
    })
      .then((resposta) => {
        setAEnviar(false);
        if (resposta.status === 201) {
          setTexto("");
          setMensagem("");
          // o campo de ficheiros não se limpa pelo estado, só com o reset do formulário
          formulario.reset();
          aoPublicar();
        } else if (resposta.status === 400) {
          setMensagem("Não foi possível publicar. Confirme o texto e se os ficheiros são imagens.");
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

  return (
    <form className="form-publicacao" onSubmit={publicar}>
      <label>
        O que quer partilhar desta edição?
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={MAX_TEXTO} required />
      </label>
      <label>
        Fotografias (opcional, até {MAX_FOTOS}, com 5 MB no máximo cada uma)
        <input type="file" name="fotografias" accept="image/*" multiple />
      </label>
      <button type="submit" disabled={aEnviar}>
        {aEnviar ? "A publicar…" : "Publicar"}
      </button>
      {mensagem && <p role="alert">{mensagem}</p>}
    </form>
  );
}

export default FormPublicacao;
