import { useEffect, useState } from "react";
import type { EdicaoFesta } from "../api";
import { obterJson } from "../pedidos";
import type { Utilizador } from "../utilizador";
import CartaoAvaliacao from "./CartaoAvaliacao";
import FormAvaliacao from "./FormAvaliacao";
import ResumoAvaliacoes from "./ResumoAvaliacoes";
import type { DadosAvaliacoes } from "./tipos";
import "./avaliacoes.css";

interface Props {
  edicao: EdicaoFesta;
  utilizador: Utilizador | null;
}

// Avaliações de uma edição (página P3): médias, lista, formulário e resposta do organizador
function Avaliacoes({ edicao, utilizador }: Props) {
  const [dados, setDados] = useState<DadosAvaliacoes | null>(null);
  // id da edição a que os dados pertencem; 0 enquanto não chega a primeira resposta
  const [carregada, setCarregada] = useState(0);
  const [erro, setErro] = useState(false);
  // sobe uma unidade depois de cada avaliação ou resposta, para o efeito voltar a pedir os dados
  const [versao, setVersao] = useState(0);

  // pede os dados quando muda a edição e quando a versão sobe
  useEffect(() => {
    // se a edição mudar antes de a resposta chegar, essa resposta já não interessa
    let ativo = true;
    setErro(false);
    obterJson("/api/comunidade/avaliacoes/" + edicao.id + "/")
      .then((recebidos: DadosAvaliacoes) => {
        if (ativo) {
          setDados(recebidos);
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

  const recarregar = () => setVersao(versao + 1);

  // os dados só são mostrados se forem da edição que está aberta
  const atuais = carregada === edicao.id ? dados : null;
  // a organização responde às avaliações da sua edição, mas não a avalia
  const eOrganizador = utilizador !== null && utilizador.id === edicao.organizador;
  const jaAvaliou =
    utilizador !== null && atuais !== null && atuais.avaliacoes.some((avaliacao) => avaliacao.user === utilizador.id);

  return (
    <section className="avaliacoes">
      <h2>Avaliações</h2>
      {erro && <p role="alert">Não foi possível carregar as avaliações.</p>}
      {!erro && atuais === null && <p role="status">A carregar avaliações…</p>}
      {atuais !== null && (
        <>
          <ResumoAvaliacoes dados={atuais} />
          {utilizador === null && <p className="avaliacoes-aviso">Inicie sessão para avaliar.</p>}
          {eOrganizador && (
            <p className="avaliacoes-aviso">A organização não avalia a própria edição; pode responder a cada avaliação.</p>
          )}
          {utilizador !== null && !eOrganizador && jaAvaliou && <p className="avaliacoes-aviso">Já avaliou esta edição.</p>}
          {utilizador !== null && !eOrganizador && !jaAvaliou && (
            // a key faz o formulário recomeçar vazio quando se abre outra edição
            <FormAvaliacao key={edicao.id} edicao={edicao} etiquetas={atuais.etiquetas_possiveis} aoAvaliar={recarregar} />
          )}
          {atuais.avaliacoes.map((avaliacao) => (
            <CartaoAvaliacao key={avaliacao.id} avaliacao={avaliacao} podeResponder={eOrganizador} aoResponder={recarregar} />
          ))}
        </>
      )}
    </section>
  );
}

export default Avaliacoes;
