"use client";

import dynamic from "next/dynamic";

// La app depende de la wallet del navegador, así que se dibuja solo en el cliente.
const App = dynamic(() => import("@/components/App"), {
  ssr: false,
  loading: () => <p className="p-10 text-center text-sm text-zinc-500">Cargando LoyaltyChain…</p>,
});

export default function Page() {
  return <App />;
}
