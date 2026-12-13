import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { EdicaoFesta } from "../api";
import { lerCookie } from "../csrf";
import { obterJson, PEDIDO_FALHADO, SEM_SERVIDOR } from "../pedidos";
import type { ItemCartaz } from "./tipos";
import "./cartaz.css";

interface Props {
  edicao: EdicaoFesta;
  // avisa a página de que o cartaz mudou
  aoAlterar?: () => void;
}

const VAZIO = { artista: "", atividade: "", inicio: "" };

// data e hora de cada atuação na lista, sempre na hora de Lisboa ("12/06/2027, 21:00")
const formatoInicio = new Intl.DateTimeFormat("pt-PT", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Lisbon",
});

// Editor do cartaz (página P7): acrescentar, alterar e apagar atuações
function EditorCartaz({ edicao, aoAlterar }: Props) {
  const [itens, setItens] = useState<ItemCartaz[]>([]);
  // id da edição a que a lista pertence; 0 enquanto não chega a primeira resposta
  const [carregada, setCarregada] = useState(0);
  const [erro, setErro] = useState(false);
  // sobe uma unidade depois de cada alteração, para o efeito voltar a pedir a lista
  const [versao, setVersao] = useState(0);
  const [campos, setCampos] = useState(VAZIO);
  // id da atuação em alteração; null quando se está a acrescentar uma nova
  const [emAlteracao, setEmAlteracao] = useState<number | null>(null);
  const [mensagem, setMensagem] = useState("");
  // verdadeiro enquanto um pedido segue para o servidor, para um segundo clique não o repetir
  const [aEnviar, setAEnviar] = useState(false);

  // pede a lista quando muda a edição e quando a versão sobe
  useEffect(() => {
    // se a edição mudar antes de a resposta chegar, essa resposta já não interessa
    let ativo = true;
    setErro(false);
    obterJson("/api/catalogo/cartaz/" + edicao.id + "/")
      .then((dados: ItemCartaz[]) => {
        if (ativo) {
          setItens(dados);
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

  // ao abrir outra edição, o formulário recomeça vazio
  useEffect(() => {
    setCampos(VAZIO);
    setEmAlteracao(null);
    setMensagem("");
  }, [edicao.id]);

  // um só handler para os três campos do formulário
  const mudarCampo = (evento: ChangeEvent<HTMLInputElement>) => {
    setCampos({ ...campos, [evento.target.name]: evento.target.value });
  };

  const depoisDeGravar = (resposta: Response) => {
    setAEnviar(false);
    if (resposta.status === 201 || resposta.status === 204) {
      setCampos(VAZIO);
      setEmAlteracao(null);
      setMensagem("");
      setVersao((anterior) => anterior + 1);
      if (aoAlterar) aoAlterar();
    } else if (resposta.status === 400) {
      setMensagem("Não foi possível guardar. A atuação precisa de atividade e de uma data e hora dentro dos dias da edição.");
    } else if (resposta.status === 403) {
      setMensagem("Só o organizador validado desta edição pode alterar o cartaz.");
    } else {
      setMensagem(PEDIDO_FALHADO);
    }
  };

  const semResposta = () => {
    setAEnviar(false);
    setMensagem(SEM_SERVIDOR);
  };

  const guardar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    // nova atuação: POST na lista da edição; alteração: PUT na própria atuação
    let endereco = "/api/catalogo/cartaz/" + edicao.id + "/";
    let metodo = "POST";
    if (emAlteracao !== null) {
      endereco = "/api/catalogo/itemcartaz/" + emAlteracao + "/";
      metodo = "PUT";
    }
    setAEnviar(true);
    fetch(endereco, {
      method: metodo,
      headers: { "Content-Type": "application/json", "X-CSRFToken": lerCookie("csrftoken") },
      body: JSON.stringify(campos),
    })
      .then(depoisDeGravar)
      .catch(semResposta);
  };

  const alterar = (item: ItemCartaz) => {
    setEmAlteracao(item.id);
    setMensagem("");
    // a API devolve a hora de Lisboa com o fuso no fim; o campo datetime-local quer só "AAAA-MM-DDTHH:MM"
    setCampos({ artista: item.artista, atividade: item.atividade, inicio: item.inicio.substring(0, 16) });
  };

  const cancelar = () => {
    setEmAlteracao(null);
    setCampos(VAZIO);
    setMensagem("");
  };

  const apagar = (item: ItemCartaz) => {
    if (!window.confirm("Apagar a atuação «" + item.atividade + "»?")) {
      return;
    }
    setAEnviar(true);
    fetch("/api/catalogo/itemcartaz/" + item.id + "/", {
      method: "DELETE",
      headers: { "X-CSRFToken": lerCookie("csrftoken") },
    })
      .then(depoisDeGravar)
      .catch(semResposta);
  };

  // a lista só é mostrada se for da edição que está aberta
  const pronto = carregada === edicao.id;

  return (
    <section className="editor-cartaz">
      <h2>Editar o cartaz</h2>
      {erro && <p role="alert">Não foi possível carregar o cartaz.</p>}
      {!erro && !pronto && <p role="status">A carregar o cartaz…</p>}
      {pronto && itens.length === 0 && <p>O cartaz ainda não tem atuações.</p>}
      {pronto && itens.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Início</th>
              <th>Atividade</th>
              <th>Artista</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {itens.map((item) => (
              <tr key={item.id}>
                <td>{formatoInicio.format(new Date(item.inicio))}</td>
                <td>{item.atividade}</td>
                <td>{item.artista}</td>
                <td>
                  <button type="button" onClick={() => alterar(item)} disabled={aEnviar}>
                    Alterar
                  </button>{" "}
                  <button type="button" onClick={() => apagar(item)} disabled={aEnviar}>
                    Apagar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <form onSubmit={guardar}>
        <label>
          Atividade
          <input name="atividade" value={campos.atividade} onChange={mudarCampo} maxLength={180} required />
        </label>
        <label>
          Artista (opcional)
          <input name="artista" value={campos.artista} onChange={mudarCampo} maxLength={160} />
        </label>
        <label>
          Data e hora de início (nos dias da edição)
          <input
            type="datetime-local"
            name="inicio"
            value={campos.inicio}
            onChange={mudarCampo}
            min={edicao.data_inicio + "T00:00"}
            max={edicao.data_fim + "T23:59"}
            required
          />
        </label>
        <button type="submit" disabled={aEnviar}>
          {emAlteracao === null ? "Acrescentar atuação" : "Guardar alterações"}
        </button>
        {emAlteracao !== null && (
          <button type="button" onClick={cancelar}>
            Cancelar
          </button>
        )}
        {mensagem && <p role="alert">{mensagem}</p>}
      </form>
    </section>
  );
}

export default EditorCartaz;
