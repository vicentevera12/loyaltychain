"use client";

import { useState } from "react";
import { avalancheFuji } from "viem/chains";
import { useConnect, useConnection, useConnectors, useDisconnect, useSwitchChain } from "wagmi";
import { addressUrl, CHAIN_ID, CONTRACT_ADDRESS, DEMO_ACCOUNTS } from "@/lib/config";
import { shortAddress } from "@/lib/format";
import { useLoyaltyData } from "./data";
import { AdminTab } from "./tabs/AdminTab";
import { HistoryTab } from "./tabs/HistoryTab";
import { MarketTab } from "./tabs/MarketTab";
import { MerchantTab } from "./tabs/MerchantTab";
import { RewardsTab } from "./tabs/RewardsTab";
import { WalletTab } from "./tabs/WalletTab";
import { TxProvider } from "./tx";
import { Badge, Button } from "./ui";

export default function App() {
  const { isConnected, chainId } = useConnection();
  const misconfigured = !CONTRACT_ADDRESS || CHAIN_ID !== avalancheFuji.id;

  return (
    <TxProvider>
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-24">
        <Header />
        {misconfigured ? (
          <Notice title="Falta configurar la web">
            Define <code>NEXT_PUBLIC_CONTRACT_ADDRESS</code> y <code>NEXT_PUBLIC_CHAIN_ID=43113</code> en{" "}
            <code>.env.local</code> o en Vercel.
          </Notice>
        ) : !isConnected ? (
          <Welcome />
        ) : chainId !== avalancheFuji.id ? (
          <WrongNetwork />
        ) : (
          <Dashboard />
        )}
        <footer className="mt-auto pt-10 text-center text-xs text-zinc-400">
          LoyaltyChain · prototipo en Avalanche Fuji (testnet, sin dinero real) · Contrato{" "}
          <a className="underline" href={addressUrl(CONTRACT_ADDRESS ?? "")} target="_blank" rel="noreferrer">
            {shortAddress(CONTRACT_ADDRESS)}
          </a>
        </footer>
      </div>
    </TxProvider>
  );
}

function Header() {
  const { address, isConnected, chainId } = useConnection();
  const { mutate: disconnect } = useDisconnect();
  const data = useLoyaltyData();
  const role = data.isOwner ? "Administrador" : data.myMerchant ? `Comercio · ${data.myMerchant.name}` : "Cliente";

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 py-5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand font-bold text-white">L</div>
        <div>
          <p className="leading-tight font-bold">LoyaltyChain</p>
          <p className="text-xs text-zinc-500">Puntos que son tuyos</p>
        </div>
      </div>
      {isConnected && address && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge tone={chainId === avalancheFuji.id ? "green" : "red"}>
            {chainId === avalancheFuji.id ? "● Avalanche Fuji" : "● Red incorrecta"}
          </Badge>
          <Badge tone="brand">{role}</Badge>
          <a
            href={addressUrl(address)}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-white px-2.5 py-1 font-mono text-xs ring-1 ring-zinc-200 hover:ring-zinc-300"
            title={address}
          >
            {DEMO_ACCOUNTS.find((a) => a.address.toLowerCase() === address.toLowerCase())?.name ?? shortAddress(address)} ·{" "}
            {shortAddress(address)}
          </a>
          <Button variant="ghost" onClick={() => disconnect()}>
            Salir
          </Button>
        </div>
      )}
    </header>
  );
}

function Welcome() {
  const connectors = useConnectors();
  const { mutate: connect, isPending, error } = useConnect();
  // Si la wallet se anuncia con su nombre (Core, MetaMask…), ocultamos el botón genérico.
  const named = connectors.filter((c) => c.id !== "injected");
  const options = named.length > 0 ? named : connectors;

  return (
    <main className="grid flex-1 items-center gap-10 py-10 md:grid-cols-2">
      <div>
        <h1 className="text-4xl leading-tight font-bold tracking-tight md:text-5xl">
          Tus puntos de fidelización, <span className="text-brand">de verdad tuyos</span>.
        </h1>
        <ul className="mt-6 space-y-3 text-zinc-700">
          <li>🏪 Cada comercio emite su propio punto y define sus misiones y premios.</li>
          <li>🔒 Una vez en tu wallet, nadie puede quitártelos ni hacerlos vencer.</li>
          <li>🤝 Puedes canjearlos, regalarlos o venderlos a otras personas.</li>
          <li>🔎 Todo queda registrado en Avalanche y cualquiera lo puede verificar.</li>
        </ul>
      </div>
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
        <h2 className="text-lg font-semibold">Conecta tu wallet</h2>
        <p className="mt-1 text-sm text-zinc-500">Usa una wallet de pruebas en la red Avalanche Fuji.</p>
        <div className="mt-5 space-y-2">
          {options.map((connector) => (
            <button
              key={connector.uid}
              disabled={isPending}
              onClick={() => connect({ connector, chainId: avalancheFuji.id })}
              className="flex w-full items-center gap-3 rounded-xl border border-zinc-200 p-3 text-left font-medium hover:border-brand disabled:opacity-50"
            >
              {connector.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={connector.icon} alt="" className="h-7 w-7 rounded-md" />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-zinc-100">👛</span>
              )}
              {connector.id === "injected" ? "Wallet del navegador" : connector.name}
            </button>
          ))}
        </div>
        {error && <p className="mt-3 text-sm text-red-600">No se pudo conectar: {error.message}</p>}
        <p className="mt-5 text-xs text-zinc-500">
          ¿No tienes wallet? Instala{" "}
          <a className="text-brand underline" href="https://core.app" target="_blank" rel="noreferrer">
            Core
          </a>{" "}
          y activa el modo Testnet.
        </p>
      </div>
    </main>
  );
}

function WrongNetwork() {
  const { mutate: switchChain, isPending, error } = useSwitchChain();
  return (
    <Notice title="Estás en otra red">
      <p>LoyaltyChain funciona en Avalanche Fuji (Chain ID 43113), la red de pruebas. Mainnet es 43114.</p>
      <Button className="mt-4" disabled={isPending} onClick={() => switchChain({ chainId: avalancheFuji.id })}>
        Cambiar a Avalanche Fuji
      </Button>
      {error && <p className="mt-2 text-sm text-red-600">{error.message}</p>}
    </Notice>
  );
}

type TabId = "wallet" | "rewards" | "market" | "history" | "merchant" | "admin";

function Dashboard() {
  const data = useLoyaltyData();
  const [choice, setChoice] = useState<{ account?: string; tab: TabId } | null>(null);

  const tabs: { id: TabId; label: string }[] = [
    ...(data.isOwner ? [{ id: "admin" as const, label: "🛡️ Admin" }] : []),
    ...(data.myMerchant ? [{ id: "merchant" as const, label: "🏪 Mi comercio" }] : []),
    { id: "wallet", label: "💳 Mis puntos" },
    { id: "rewards", label: "🎁 Premios" },
    { id: "market", label: "🤝 Mercado" },
    { id: "history", label: "📜 Historial" },
  ];
  // Al cambiar de cuenta, se abre la pestaña principal de su rol.
  const active =
    choice && choice.account === data.address && tabs.some((t) => t.id === choice.tab) ? choice.tab : tabs[0].id;

  if (data.error) {
    return <Notice title="No se pudo leer el contrato">{data.error.message}</Notice>;
  }

  return (
    <main className="flex-1">
      <datalist id="known-addresses">
        {DEMO_ACCOUNTS.map((a) => (
          <option key={a.address} value={a.address}>
            {a.name}
          </option>
        ))}
      </datalist>
      <nav className="mb-5 flex gap-1 overflow-x-auto rounded-xl bg-white p-1 shadow-sm ring-1 ring-zinc-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setChoice({ account: data.address, tab: t.id })}
            className={`rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition ${
              active === t.id ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      {data.isLoading ? (
        <p className="text-sm text-zinc-500">Leyendo el contrato…</p>
      ) : (
        <>
          {active === "admin" && <AdminTab />}
          {active === "merchant" && data.myMerchant && <MerchantTab merchant={data.myMerchant} />}
          {active === "wallet" && <WalletTab />}
          {active === "rewards" && <RewardsTab />}
          {active === "market" && <MarketTab />}
          {active === "history" && <HistoryTab />}
        </>
      )}
    </main>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto mt-16 max-w-lg rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-zinc-200">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 text-sm text-zinc-600">{children}</div>
    </main>
  );
}
