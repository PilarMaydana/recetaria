"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

type Aviso = { texto: string; error: boolean };
const Contexto = createContext<(texto: string, error?: boolean) => void>(() => {});

/** Mensajitos flotantes ("toasts") que aparecen abajo de la pantalla */
export function ProveedorAvisos({ children }: { children: React.ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const avisar = useCallback((texto: string, error = false) => {
    setAviso({ texto, error });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAviso(null), 2800);
  }, []);

  return (
    <Contexto.Provider value={avisar}>
      {children}
      <div className={`toast ${aviso ? "on" : ""} ${aviso?.error ? "err" : ""}`} role="status">
        {aviso?.texto}
      </div>
    </Contexto.Provider>
  );
}

export const useAvisos = () => useContext(Contexto);
