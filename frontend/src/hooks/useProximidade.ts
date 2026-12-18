import { useCallback, useEffect, useRef, useState } from "react";
import type { Area } from "../api";

export const raioKm = 50;

function distancia(area: Area, origem: GeolocationCoordinates) {
  const rad = Math.PI / 180;
  const lat = (area.latitude - origem.latitude) * rad;
  const lon = (area.longitude - origem.longitude) * rad;
  const a =
    Math.sin(lat / 2) ** 2 +
    Math.cos(origem.latitude * rad) * Math.cos(area.latitude * rad) * Math.sin(lon / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}

// A posição fica no navegador. A API recebe só IDs de edições públicas.
export function useProximidade(areas: Area[] | undefined, permitir: boolean, inicio: boolean) {
  const [ids, selecionar] = useState("");
  const [aviso, informar] = useState("");
  const pedido = useRef(0);
  const automatico = useRef(true);

  const limpar = useCallback(() => {
    pedido.current++;
    automatico.current = false;
    selecionar("");
    informar("");
  }, []);

  const localizar = useCallback(() => {
    limpar();
    if (ids || !areas) return;
    const atual = pedido.current;
    const falha = () => {
      if (pedido.current === atual)
        informar("Não foi possível obter a localização. Escolhe uma zona.");
    };
    if (!navigator.geolocation) return falha();
    informar("A localizar…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (pedido.current !== atual) return;
        if (!Number.isFinite(coords.latitude) || !Number.isFinite(coords.longitude)) return falha();
        const perto = areas.filter((a) => distancia(a, coords) <= raioKm);
        selecionar(perto.map((a) => a.pk).join(",") || "0");
        informar("");
      },
      falha,
      { maximumAge: 300000, timeout: 8000 },
    );
  }, [ids, areas, limpar]);

  useEffect(() => {
    if (!permitir) limpar();
    if (!inicio || !permitir || !areas || !automatico.current || !navigator.permissions) return;
    const atual = pedido.current;
    const invalidar = () => {
      pedido.current++;
    };
    navigator.permissions
      .query({ name: "geolocation" })
      .then((p) => {
        if (p.state === "granted" && pedido.current === atual) localizar();
      })
      .catch(() => {
        /* O botão continua disponível sem a API de permissões. */
      });
    return () => {
      // Ignorar respostas tardias depois de uma escolha manual ou mudança de página.
      invalidar();
    };
  }, [inicio, permitir, areas, localizar, limpar]);

  return { ids: permitir ? ids : "", aviso, localizar, limpar };
}
