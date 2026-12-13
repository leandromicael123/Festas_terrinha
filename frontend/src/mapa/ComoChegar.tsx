import type { EdicaoFesta } from "../api";
import "./mapa.css";

interface Props {
  edicao: EdicaoFesta;
}

// Ligação «Como chegar» (página P3): direções do Google Maps em transportes públicos até ao recinto
function ComoChegar({ edicao }: Props) {
  // destino = coordenadas do recinto; %2C é a vírgula entre a latitude e a longitude
  const destino = edicao.latitude + "%2C" + edicao.longitude;
  const endereco = "https://www.google.com/maps/dir/?api=1&destination=" + destino + "&travelmode=transit";
  return (
    <a className="como-chegar" href={endereco} target="_blank" rel="noreferrer">
      Como chegar a {edicao.recinto}
    </a>
  );
}

export default ComoChegar;
