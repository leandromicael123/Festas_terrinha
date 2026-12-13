import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { EdicaoFesta } from "../api";
import { obterJson } from "../pedidos";
import type { Utilizador } from "../utilizador";
import CartaoPublicacao from "./CartaoPublicacao";
import FormPublicacao from "./FormPublicacao";
import type { Publicacao } from "./tipos";
import "./publicacoes.css";

interface Props {
  edicao: EdicaoFesta;
  utilizador: Utilizador | null;
  // conteúdo a mostrar no fim de cada publicação (gostos e comentários, tarefas 03 e 04)
  rodape?: (publicacao: Publicacao) => ReactNode;
}

// Publicações de uma edição (página P3): todos leem, só quem tem sessão publica
function Publicacoes({ edicao, utilizador, rodape }: Props) {
  const [lista, setLista] = useState<Publicacao[]>([]);
  // id da edição a que a lista pertence; 0 enquanto não chega a primeira resposta
  const [carregada, setCarregada] = useState(0);
  const [erro, setErro] = useState(false);
  // sobe uma unidade depois de cada publicação, para o efeito voltar a pedir a lista
  const [versao, setVersao] = useState(0);

  // pede a lista quando muda a edição e quando a versão sobe
  useEffect(() => {
    // se a edição mudar antes de a resposta chegar, essa resposta já não interessa
    let ativo = true;
    setErro(false);
    obterJson("/api/comunidade/publicacoes/" + edicao.id + "/")
      .then((dados: Publicacao[]) => {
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

  // a lista só é mostrada se for da edição que está aberta
  const pronta = carregada === edicao.id;

  return (
    <section className="publicacoes">
      <h2>Publicações</h2>
      {utilizador ? (
        // a key faz o formulário recomeçar vazio quando se abre outra edição
        <FormPublicacao key={edicao.id} edicao={edicao} aoPublicar={() => setVersao(versao + 1)} />
      ) : (
        <p className="publicacoes-aviso">Inicie sessão para publicar.</p>
      )}
      {erro && <p role="alert">Não foi possível carregar as publicações.</p>}
      {!erro && !pronta && <p role="status">A carregar publicações…</p>}
      {!erro && pronta && lista.length === 0 && <p>Ainda não há publicações nesta edição.</p>}
      {pronta &&
        lista.map((publicacao) => (
          <CartaoPublicacao key={publicacao.id} publicacao={publicacao}>
            {rodape && rodape(publicacao)}
          </CartaoPublicacao>
        ))}
    </section>
  );
}

export default Publicacoes;
