import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import iconeMarcador from "leaflet/dist/images/marker-icon.png";
import iconeMarcador2x from "leaflet/dist/images/marker-icon-2x.png";
import sombraMarcador from "leaflet/dist/images/marker-shadow.png";
import type { EdicaoFesta } from "../api";
import { periodo } from "./datas";
import "./mapa.css";

interface Props {
  edicoes: EdicaoFesta[];
  // função da página que abre a edição escolhida
  aoAbrir: (edicao: EdicaoFesta) => void;
}

// edições que decorrem no mesmo sítio partilham um marcador
interface Local {
  chave: string;
  edicoes: EdicaoFesta[];
}

// o ícone é indicado à mão: sem isto, na versão compilada o marcador fica sem imagem
const icone = L.icon({
  iconUrl: iconeMarcador,
  iconRetinaUrl: iconeMarcador2x,
  shadowUrl: sombraMarcador,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// junta as edições pelas coordenadas: dois marcadores no mesmo ponto ficavam um por cima do outro
// e só o de cima se conseguia abrir (duas edições da mesma festa, em anos diferentes, por exemplo)
function agruparPorLocal(edicoes: EdicaoFesta[]): Local[] {
  const locais: Local[] = [];
  for (const edicao of edicoes) {
    const chave = edicao.latitude + "," + edicao.longitude;
    const local = locais.find((l) => l.chave === chave);
    if (local) {
      local.edicoes.push(edicao);
    } else {
      locais.push({ chave: chave, edicoes: [edicao] });
    }
  }
  return locais;
}

// Mapa das edições (página P1): um marcador por local, com um popup que abre cada edição desse local
function MapaEdicoes({ edicoes, aoAbrir }: Props) {
  const locais = agruparPorLocal(edicoes);

  return (
    <MapContainer className="mapa-edicoes" center={[39.6, -8.0]} zoom={6}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {locais.map((local) => (
        <Marker key={local.chave} position={[local.edicoes[0].latitude, local.edicoes[0].longitude]} icon={icone}>
          {/* maxHeight: com muitas edições no mesmo local, o popup ganha barra de deslocamento */}
          <Popup maxHeight={260}>
            {local.edicoes.map((edicao) => (
              <div key={edicao.id} className="mapa-edicao">
                <strong>{edicao.nome_festa}</strong>
                <br />
                {edicao.recinto}, {edicao.localidade}
                <br />
                {periodo(edicao)}
                <br />
                <button type="button" onClick={() => aoAbrir(edicao)}>
                  Ver edição
                </button>
              </div>
            ))}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

export default MapaEdicoes;
