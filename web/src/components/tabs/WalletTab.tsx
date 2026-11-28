"use client";

import { useState } from "react";
import { useBalance } from "wagmi";
import { addressUrl, CONTRACT_ADDRESS } from "@/lib/config";
import { formatAvax, formatInt, parseAvax, parseCount } from "@/lib/format";
import { type Merchant, useLoyaltyData } from "../data";
import { useTx } from "../tx";
import { AddressInput, Button, Card, Empty, Field, inputClass, parseAddressInput } from "../ui";

export function WalletTab() {
  const data = useLoyaltyData();
  const avax = useBalance({ address: data.address, query: { refetchInterval: 15_000 } });
  const [open, setOpen] = useState<{ id: bigint; mode: "transfer" | "sell" } | null>(null);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-700 p-5 text-white">
        <p className="text-sm text-zinc-300">Tus puntos son tuyos</p>
        <p className="mt-1 max-w-2xl text-sm text-zinc-100">
          Nadie puede quitártelos ni hacerlos vencer: ni el comercio que los entregó ni la plataforma. El contrato
          simplemente no tiene una función para hacerlo, y su código es público en{" "}
          <a className="underline" href={`${addressUrl(CONTRACT_ADDRESS ?? "")}#code`} target="_blank" rel="noreferrer">
            Snowtrace ↗
          </a>
          .
        </p>
        <p className="mt-3 text-xs text-zinc-400">
          Saldo para comisiones: {avax.data ? `${formatAvax(avax.data.value)} AVAX` : "…"}
        </p>
      </div>

      {data.merchants.length === 0 ? (
        <Empty>Todavía no hay comercios en la red. El administrador debe registrar el primero.</Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.merchants.map((merchant) => {
            const balance = data.balances.get(merchant.id) ?? 0n;
            const isOpen = open?.id === merchant.id ? open.mode : null;
            return (
              <Card
                key={merchant.id.toString()}
                title={merchant.name}
                subtitle={`Puntos ${merchant.symbol}`}
                action={
                  <div className="text-right">
                    <p className="text-3xl font-bold tabular-nums">{formatInt(balance)}</p>
                    <p className="text-xs font-medium text-brand">{merchant.symbol}</p>
                  </div>
                }
              >
                <div className="flex gap-2">
                  <Button
                    variant={isOpen === "transfer" ? "primary" : "secondary"}
                    disabled={balance === 0n}
                    onClick={() => setOpen(isOpen === "transfer" ? null : { id: merchant.id, mode: "transfer" })}
                  >
                    Transferir
                  </Button>
                  <Button
                    variant={isOpen === "sell" ? "primary" : "secondary"}
                    disabled={balance === 0n}
                    onClick={() => setOpen(isOpen === "sell" ? null : { id: merchant.id, mode: "sell" })}
                  >
                    Vender
                  </Button>
                </div>
                {isOpen === "transfer" && (
                  <TransferForm merchant={merchant} balance={balance} onDone={() => setOpen(null)} />
                )}
                {isOpen === "sell" && <SellForm merchant={merchant} balance={balance} onDone={() => setOpen(null)} />}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TransferForm({ merchant, balance, onDone }: { merchant: Merchant; balance: bigint; onDone: () => void }) {
  const { labelFor } = useLoyaltyData();
  const { run, busy } = useTx();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const toAddress = parseAddressInput(to);
  const points = parseCount(amount);
  const tooMany = points !== null && points > balance;

  async function submit() {
    if (!toAddress || !points) return;
    const ok = await run(`Transferir ${formatInt(points)} ${merchant.symbol} a ${labelFor(toAddress)}`, {
      functionName: "transferPoints",
      args: [toAddress, merchant.id, points],
    });
    if (ok) onDone();
  }

  return (
    <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4">
      <AddressInput label="¿A quién?" value={to} onChange={setTo} labelFor={labelFor} />
      <Field label="¿Cuántos puntos?" error={tooMany && `Solo tienes ${formatInt(balance)}.`}>
        <input className={inputClass} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      <Button disabled={busy || !toAddress || !points || tooMany} onClick={submit}>
        Transferir {points ? `${formatInt(points)} ${merchant.symbol}` : ""}
      </Button>
    </div>
  );
}

function SellForm({ merchant, balance, onDone }: { merchant: Merchant; balance: bigint; onDone: () => void }) {
  const { run, busy } = useTx();
  const [amount, setAmount] = useState("");
  const [price, setPrice] = useState("");
  const points = parseCount(amount);
  const wei = parseAvax(price);
  const tooMany = points !== null && points > balance;

  async function submit() {
    if (!points || !wei) return;
    const ok = await run(`Vender ${formatInt(points)} ${merchant.symbol} por ${formatAvax(wei)} AVAX`, {
      functionName: "listForSale",
      args: [merchant.id, points, wei],
    });
    if (ok) onDone();
  }

  return (
    <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4">
      <p className="text-xs text-zinc-500">
        Tus puntos quedan en custodia del contrato hasta que alguien los compre. Puedes cancelar cuando quieras y
        recuperarlos.
      </p>
      <Field label="¿Cuántos puntos?" error={tooMany && `Solo tienes ${formatInt(balance)}.`}>
        <input className={inputClass} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      <Field label="Precio total (AVAX)" hint="Ejemplo: 0,01" error={price !== "" && !wei && "Escribe un número, ej. 0,01"}>
        <input className={inputClass} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
      </Field>
      <Button disabled={busy || !points || !wei || tooMany} onClick={submit}>
        Publicar venta
      </Button>
    </div>
  );
}
