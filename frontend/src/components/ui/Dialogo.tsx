import { Botao } from "./Botao";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Dialogo({
  titulo,
  fechar,
  children,
  classe = "",
}: {
  titulo: string;
  fechar: () => void;
  children: ReactNode;
  classe?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const janela = ref.current!;
    const origem = document.activeElement;
    janela.showModal();
    return () => {
      janela.close();
      if (origem instanceof HTMLElement && origem.isConnected) {
        origem.focus({ preventScroll: true });
      }
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      className={classe}
      onCancel={fechar}
      onClick={(e) => {
        if (e.target === e.currentTarget) fechar();
      }}
    >
      <div className="painel">
        <div className="topo">
          <h2>{titulo}</h2>
          <Botao variante="icone" aria-label="Fechar" onClick={fechar}>
            <X />
          </Botao>
        </div>
        {children}
      </div>
    </dialog>
  );
}
