import { Botao } from "./ui/Botao";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import { useEffect, useRef, useState } from "react";
import type { Festa } from "../api";
import { datas } from "../pesquisa";

export default function Mapa({ festas, abrir }: { festas: Festa[]; abrir: (f: Festa) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [erro, falhou] = useState(false);
  const [carregar, aguardando] = useState(true);
  useEffect(() => {
    falhou(false);
    aguardando(true);
    const mapa = L.map(ref.current!, { scrollWheelZoom: false, maxZoom: 19 });
    const grupo = L.markerClusterGroup({
      maxClusterRadius: 44,
      showCoverageOnHover: false,
      animate: false,
      iconCreateFunction: (conjunto) =>
        L.divIcon({
          className: "grupo",
          html: conjunto.getChildCount() + " festas",
          iconSize: [66, 34],
        }),
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    })
      .on("tileerror", () => falhou(true))
      .on("load", () => aguardando(false))
      .addTo(mapa);
    const limites = L.latLngBounds([]);
    const marcadores = festas.map((f, i) => {
      const ponto = L.latLng(f.latitude, f.longitude);
      limites.extend(ponto);
      const icone = L.divIcon({ className: "marcador", html: String(i + 1), iconSize: [30, 30] });
      return L.marker(ponto, { title: `${f.nome_festa} ${f.ano}`, icon: icone }).on("click", () =>
        abrir(f),
      );
    });
    grupo.addLayers(marcadores);
    let largura = 0,
      altura = 0;
    function ajustar() {
      const el = ref.current;
      if (!el || (el.clientWidth === largura && el.clientHeight === altura)) return;
      largura = el.clientWidth;
      altura = el.clientHeight;
      mapa.invalidateSize();
      mapa.fitBounds(limites, { padding: [28, 28], maxZoom: 13, animate: false });
    }
    const observer = new ResizeObserver(ajustar);
    observer.observe(ref.current!);
    ajustar();
    mapa.addLayer(grupo);
    return () => {
      observer.disconnect();
      mapa.remove();
    };
  }, [festas, abrir]);

  return (
    <section className="mapa">
      <div className="cartografia">
        <div ref={ref} aria-label="Mapa das festas" />
        {carregar && !erro && <p role="status">A carregar mapa…</p>}
      </div>
      <div className="locais">
        {erro && (
          <p role="alert">
            Não foi possível carregar parte do mapa. Consulta a lista de localidades.
          </p>
        )}
        {festas.map((f, i) => (
          <Botao key={f.id} onClick={() => abrir(f)}>
            <span>{i + 1}</span>
            <div>
              <b>{f.nome_festa}</b>
              <br />
              {f.localidade}, {datas(f.data_inicio, f.data_fim)} {f.ano}
            </div>
          </Botao>
        ))}
      </div>
    </section>
  );
}
