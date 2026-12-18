import { createContext, useContext, type ReactNode } from "react";
import { useSessao } from "../hooks/useSessao";

const ContaContext = createContext<ReturnType<typeof useSessao> | null>(null);

export function ContaProvider({ children }: { children: ReactNode }) {
  const conta = useSessao();
  return <ContaContext.Provider value={conta}>{children}</ContaContext.Provider>;
}

export function useConta() {
  const conta = useContext(ContaContext);
  if (!conta) throw new Error("useConta requer ContaProvider.");
  return conta;
}
