import { organizacao } from "../services/organizacao";
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import type { EdicaoFesta } from "../api";
import { DataCivil } from "../components/ui/DataCivil";
import { Botao } from "../components/ui/Botao";
import { pedido, enviar as enviarPedido, PEDIDO_FALHADO, SEM_SERVIDOR } from "../api";
import type { ItemCartaz } from "./tipos";
import "./cartaz.css";

interface Props {
  edicao: EdicaoFesta;
  csrf: string;
  // avisa a página de que o cartaz mudou
  aoAlterar?: () => void;
}

const VAZIO = { artista: "", atividade: "", inicio: "T" };

// A API devolve a hora civil do recinto com o respetivo desvio UTC.
function horario(item: ItemCartaz) {
  const dia = item.inicio?.slice(0, 10) ?? item.dia;
  const hora = item.inicio?.slice(11, 16) ?? "Hora por anunciar";
  return [dia?.split("-").reverse().join("/"), hora].filter(Boolean).join(", ");
}

// Editor do cartaz (página P7): acrescentar, alterar e apagar atuações
function EditorCartaz({ edicao, aoAlterar, csrf }: Props) {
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
    pedido<ItemCartaz[]>(organizacao.cartaz(edicao.id))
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

  const depoisDeGravar = (resposta: { status: number }) => {
    setAEnviar(false);
    if (resposta.status === 201 || resposta.status === 204) {
      setCampos(VAZIO);
      setEmAlteracao(null);
      setMensagem("");
      setVersao((anterior) => anterior + 1);
      if (aoAlterar) aoAlterar();
    } else if (resposta.status === 400) {
      setMensagem(
        "Não foi possível guardar. A atuação precisa de atividade e de uma data e hora dentro dos dias da edição.",
      );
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
    let endereco = organizacao.cartaz(edicao.id);
    let metodo = "POST";
    if (emAlteracao !== null) {
      endereco = organizacao.atuacao(emAlteracao);
      metodo = "PUT";
    }
    setAEnviar(true);
    enviarPedido(endereco, {
      method: metodo,
      headers: { "Content-Type": "application/json", "X-CSRFToken": csrf },
      body: JSON.stringify(campos),
    })
      .then(depoisDeGravar)
      .catch(semResposta);
  };

  const alterar = (item: ItemCartaz) => {
    setEmAlteracao(item.id);
    setMensagem("");
    const inicio = item.inicio?.slice(0, 16) ?? (item.dia ?? "") + "T";
    setCampos({ artista: item.artista, atividade: item.atividade, inicio });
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
    enviarPedido(organizacao.atuacao(item.id), {
      method: "DELETE",
      headers: { "X-CSRFToken": csrf },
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
        <ul className="atuacoes">
          {itens.map((item) => (
            <li key={item.id}>
              <div>
                <time>{horario(item)}</time>
                <strong>{item.atividade}</strong> {item.artista}
              </div>
              <Botao variante="texto" onClick={() => alterar(item)} disabled={aEnviar}>
                Alterar
              </Botao>
              <Botao variante="texto" onClick={() => apagar(item)} disabled={aEnviar}>
                Apagar
              </Botao>
            </li>
          ))}
        </ul>
      )}
      <form className="opcoes" onSubmit={guardar}>
        <label>
          Atividade
          <input
            name="atividade"
            value={campos.atividade}
            onChange={mudarCampo}
            maxLength={180}
            required
          />
        </label>
        <label>
          Artista (opcional)
          <input name="artista" value={campos.artista} onChange={mudarCampo} maxLength={160} />
        </label>
        <div className="hora-lisboa">
          <DataCivil
            nome="Data da atuação"
            valor={campos.inicio.split("T")[0]}
            ano={String(edicao.ano)}
            min={edicao.data_inicio}
            max={edicao.data_fim}
            required
            mudar={(data) =>
              setCampos({ ...campos, inicio: data + "T" + campos.inicio.split("T")[1] })
            }
          />
          <label>
            Hora de início
            <input
              type="time"
              required
              value={campos.inicio.split("T")[1]}
              onChange={(e) =>
                setCampos({ ...campos, inicio: campos.inicio.split("T")[0] + "T" + e.target.value })
              }
            />
          </label>
        </div>
        <Botao variante="principal" type="submit" disabled={aEnviar}>
          {emAlteracao === null ? "Acrescentar atuação" : "Guardar alterações"}
        </Botao>
        {emAlteracao !== null && (
          <Botao variante="texto" onClick={cancelar}>
            Cancelar
          </Botao>
        )}
        {mensagem && <p role="alert">{mensagem}</p>}
      </form>
    </section>
  );
}

export default EditorCartaz;
