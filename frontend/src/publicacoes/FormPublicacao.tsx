import { comunidade } from "../services/comunidade";
import { Fotografias } from "../components/ui/Fotografias";
import { useState } from "react";
import type { FormEvent } from "react";
import type { EdicaoFesta } from "../api";
import { Botao } from "../components/ui/Botao";
import { enviar, PEDIDO_FALHADO, SEM_SERVIDOR } from "../api";

interface Props {
  edicao: EdicaoFesta;
  csrf: string;
  aoPublicar: () => void;
}

// os mesmos limites que o servidor impõe (backend/comunidade/views.py)
const MAX_TEXTO = 2000;
const MAX_FOTOS = 6;
const MAX_BYTES_FOTO = 5 * 1024 * 1024;

// Formulário de publicação: texto obrigatório e fotografias opcionais
function FormPublicacao({ edicao, aoPublicar, csrf }: Props) {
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
    enviar(comunidade.publicacoes(edicao.id), {
      method: "POST",
      headers: { "X-CSRFToken": csrf },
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
          setMensagem("Não foi possível publicar. Confirma o texto e se os ficheiros são imagens.");
        } else if (resposta.status === 403) {
          setMensagem("A sessão terminou. Inicia sessão outra vez.");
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
    <form className="opcoes form-publicacao" onSubmit={publicar}>
      <label>
        O que queres contar sobre a festa?
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={3}
          maxLength={MAX_TEXTO}
          required
        />
      </label>
      <Fotografias name="fotografias" multiple titulo="Até 6 fotografias de 5 MB cada (opcional)" />
      <Botao type="submit" variante="principal" disabled={aEnviar || !texto.trim()}>
        {aEnviar ? "A publicar…" : "Publicar"}
      </Botao>
      {mensagem && <p role="alert">{mensagem}</p>}
    </form>
  );
}

export default FormPublicacao;
