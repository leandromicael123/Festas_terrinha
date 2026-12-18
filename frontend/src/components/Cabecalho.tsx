import {
  Calendar,
  ChevronDown,
  Compass,
  Heart,
  Map,
  MapPin,
  Search,
  UserRound,
} from "lucide-react";
import { Botao } from "./ui/Botao";

export type Janela = "datas" | "filtros" | "conta" | "local" | null;
export type Destino = "explorar" | "mapa" | "favoritos";
type Props = {
  nome: string;
  destino: Destino | null;
  local: string;
  data: string;
  comData: boolean;
  texto: string;
  escrever: (valor: string) => void;
  pesquisar: () => void;
  mostrar: (janela: Janela) => void;
  ir: (destino: Destino) => void;
};

export function Cabecalho({
  nome,
  destino,
  local,
  data,
  comData,
  texto,
  escrever,
  pesquisar,
  mostrar,
  ir,
}: Props) {
  const favoritas = destino === "favoritos";
  return (
    <header className={destino ? "explorar" : "interior"}>
      <div className="barra largura">
        <a className="marca" href="/" aria-label="Festas da Terrinha">
          <img src="/manjerico.svg" alt="" />
          <span>
            Festas da
            <br />
            Terrinha
          </span>
        </a>
        {destino && (
          <Botao
            className="escolher-local"
            onClick={() => mostrar("local")}
            aria-label={"Escolher zona, " + local}
          >
            <MapPin size={19} />
            <span>{local}</span>
            <ChevronDown size={16} />
          </Botao>
        )}
        <form
          className="pesquisa"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            pesquisar();
          }}
        >
          <label>
            <MapPin />
            <input
              type="search"
              aria-label="Festa ou localidade"
              maxLength={100}
              placeholder="Festa, lugar ou artista"
              value={texto}
              onChange={(e) => escrever(e.target.value)}
            />
          </label>
          <Botao
            className="quando"
            data-ativo={comData}
            aria-label={"Escolher datas, " + data}
            onClick={() => mostrar("datas")}
          >
            <Calendar />
            <span>{data}</span>
          </Botao>
          <Botao type="submit" aria-label="Pesquisar" className="lupa">
            <Search />
          </Botao>
        </form>
        <nav className="navegacao" aria-label="Navegação principal">
          <Botao
            className="so-mobile"
            aria-current={destino === "explorar" ? "page" : undefined}
            onClick={() => ir("explorar")}
          >
            <Compass />
            <span>Explorar</span>
          </Botao>
          <Botao
            className="so-mobile"
            aria-current={destino === "mapa" ? "page" : undefined}
            onClick={() => ir("mapa")}
          >
            <Map />
            <span>Mapa</span>
          </Botao>
          <Botao aria-pressed={favoritas} aria-label="Favoritos" onClick={() => ir("favoritos")}>
            <Heart fill={favoritas ? "currentColor" : "none"} />
            <span>Favoritos</span>
          </Botao>
          <Botao className="conta" onClick={() => mostrar("conta")} aria-label={nome}>
            <UserRound />
            <span>{nome}</span>
          </Botao>
        </nav>
      </div>
    </header>
  );
}
