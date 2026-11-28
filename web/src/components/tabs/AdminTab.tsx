"use client";

import { useState } from "react";
import { formatInt } from "@/lib/format";
import { useLoyaltyData } from "../data";
import { useTx } from "../tx";
import { AddressInput, Badge, Button, Card, Empty, Field, inputClass, parseAddressInput } from "../ui";

export function AdminTab() {
  const data = useLoyaltyData();
  const { run, busy } = useTx();
  const [wallet, setWallet] = useState("");
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const address = parseAddressInput(wallet);
  const cleanSymbol = symbol.trim().toUpperCase();

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card
        title="🏪 Sumar un comercio a la red"
        subtitle="Cada comercio recibe su propio punto. La plataforma no puede tocar los puntos de nadie."
      >
        <div className="space-y-3">
          <AddressInput label="Cuenta del comercio" value={wallet} onChange={setWallet} labelFor={data.labelFor} />
          <Field label="Nombre">
            <input className={inputClass} placeholder="Café Beauchef" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Nombre de su punto" hint="Corto y en mayúsculas, ej. CAFE">
            <input className={inputClass} placeholder="CAFE" value={symbol} onChange={(e) => setSymbol(e.target.value)} />
          </Field>
          <Button
            disabled={busy || !address || !name.trim() || !cleanSymbol}
            onClick={async () => {
              if (!address) return;
              const ok = await run(`Registrar ${name.trim()} (${cleanSymbol})`, {
                functionName: "registerMerchant",
                args: [address, name.trim(), cleanSymbol],
              });
              if (ok) {
                setWallet("");
                setName("");
                setSymbol("");
              }
            }}
          >
            Registrar comercio
          </Button>
        </div>
      </Card>

      <Card title="Comercios de la red" subtitle="Suspender solo detiene la emisión de puntos nuevos">
        {data.merchants.length === 0 ? (
          <Empty>Aún no hay comercios.</Empty>
        ) : (
          <ul className="space-y-2">
            {data.merchants.map((m) => (
              <li key={m.id.toString()} className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 p-3 text-sm">
                <div>
                  <p className="font-medium">
                    {m.name} <span className="text-brand">{m.symbol}</span>
                  </p>
                  <p className="text-xs text-zinc-500">
                    {data.labelFor(m.wallet)} · {formatInt(m.pointsPer1000Clp)} {m.symbol} por $1.000
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {m.active ? <Badge tone="green">Activo</Badge> : <Badge tone="red">Suspendido</Badge>}
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() =>
                      run(`${m.active ? "Suspender" : "Reactivar"} ${m.name}`, {
                        functionName: "setMerchantActive",
                        args: [m.id, !m.active],
                      })
                    }
                  >
                    {m.active ? "Suspender" : "Reactivar"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
