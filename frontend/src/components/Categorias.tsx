import type { Festa } from "../api";
import { categorias } from "../pesquisa";
import { CartaoFesta } from "./CartaoFesta";
import { Botao } from "./ui/Botao";
import { ArrowRight } from "lucide-react";

type Props = {
  festas: Festa[];
  abrir: (item: Festa, opinioes?: boolean) => void;
  escolher: (nome: string) => void;
};

export function Categorias({ festas, abrir, escolher }: Props) {
  return (
    <div className="colecoes">
      {categorias.map((nome, i) => {
        const grupo = festas.filter((f) => f.categoria === nome);
        if (!grupo.length) return null;
        const titulo = "categoria-" + i;
        return (
          <section key={nome} aria-labelledby={titulo}>
            <div className="titulo-colecao">
              <h2 id={titulo}>{nome}</h2>
              <Botao
                variante="texto"
                aria-label={"Ver mais em " + nome}
                onClick={() => escolher(nome)}
              >
                Ver mais <ArrowRight size={17} aria-hidden="true" />
              </Botao>
            </div>
            <ul className="amostras">
              {grupo.map((festa) => (
                <CartaoFesta key={festa.id} festa={festa} amostra mostrarAno abrir={abrir} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
