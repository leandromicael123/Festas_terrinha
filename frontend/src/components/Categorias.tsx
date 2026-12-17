import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { categorias } from "../pesquisa";
import { Botao } from "./ui/Botao";

export function Categorias({ valor, escolher }: { valor: string; escolher: (nome: string) => void }) {
  const lista = useRef<HTMLDivElement>(null);
  const [antes, anterior] = useState(false);
  const [depois, seguinte] = useState(false);

  function limites() {
    const el = lista.current!;
    const esquerda = el.scrollLeft > 1;
    const direita = el.scrollWidth - el.clientWidth - el.scrollLeft > 1;
    anterior(esquerda);
    seguinte(direita);
    const margem = parseFloat(getComputedStyle(el).scrollPaddingLeft);
    const inicio = el.scrollLeft + (esquerda ? margem : 0);
    const fim = el.scrollLeft + el.clientWidth - (direita ? margem : 0);
    for (const botao of el.querySelectorAll("button")) {
      const x = botao.offsetLeft;
      botao.toggleAttribute("data-parcial", x < inicio - 1 || x + botao.offsetWidth > fim + 1);
    }
  }

  useLayoutEffect(() => {
    const el = lista.current!;
    const atual = el.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (atual) {
      const margem = (el.clientWidth - atual.offsetWidth) / 2;
      el.scrollLeft = atual.offsetLeft - margem;
    }
    const observer = new ResizeObserver(limites);
    observer.observe(el);
    for (const filho of el.children) observer.observe(filho);
    limites();
    return () => observer.disconnect();
  }, [valor]);

  function revelar(botao: HTMLButtonElement, recuar = false) {
    const el = lista.current!;
    const margem = parseFloat(getComputedStyle(el).scrollPaddingLeft);
    let primeiro = botao;
    if (recuar) {
      const fim = botao.offsetLeft + botao.offsetWidth;
      while (primeiro.previousElementSibling instanceof HTMLButtonElement &&
        fim - primeiro.previousElementSibling.offsetLeft <= el.clientWidth - margem * 2) {
        primeiro = primeiro.previousElementSibling;
      }
    }
    el.scrollLeft = primeiro.offsetLeft - margem;
    limites();
  }

  function percorrer(recuar: boolean, teclado: boolean) {
    const botoes = Array.from(lista.current!.querySelectorAll("button"));
    if (recuar) botoes.reverse();
    const visivel = botoes.findIndex(b => !b.hasAttribute("data-parcial"));
    const alvo = botoes.slice(visivel + 1).find(b => b.hasAttribute("data-parcial"));
    if (!alvo) return;
    revelar(alvo, recuar);
    if (teclado) alvo.focus({ preventScroll: true });
  }

  return <div className="seletor-categorias">
    {antes && <Botao aria-label="Categorias anteriores" className="recuar" onClick={e => percorrer(true, !e.detail)}><ChevronLeft /></Botao>}
    <div className="categorias" ref={lista} onScroll={limites} role="group" aria-label="Categorias">
      {["", ...categorias].map(c => <Botao key={c} aria-pressed={valor === c}
        onFocus={e => { if (e.currentTarget.hasAttribute("data-parcial")) revelar(e.currentTarget); }}
        onClick={() => escolher(c)}>{c || "Todas"}</Botao>)}
    </div>
    {depois && <Botao aria-label="Mais categorias" className="avancar" onClick={e => percorrer(false, !e.detail)}><ChevronRight /></Botao>}
  </div>;
}
