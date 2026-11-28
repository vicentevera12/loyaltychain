"use client";

import { useState } from "react";
import { formatInt, parseCount } from "@/lib/format";
import { type Merchant, useLoyaltyData } from "../data";
import { useTx } from "../tx";
import { AddressInput, Badge, Button, Card, Empty, Field, inputClass, parseAddressInput } from "../ui";

export function MerchantTab({ merchant }: { merchant: Merchant }) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-200">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-xl">🏪</div>
        <div className="flex-1">
          <p className="text-lg font-semibold">{merchant.name}</p>
          <p className="text-sm text-zinc-500">
            Tu punto se llama <b className="text-brand">{merchant.symbol}</b>. Tú decides cómo se gana y en qué se usa.
          </p>
        </div>
        {merchant.active ? <Badge tone="green">Activo</Badge> : <Badge tone="red">Suspendido por la plataforma</Badge>}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <PurchaseCard merchant={merchant} />
        <CompleteMissionCard merchant={merchant} />
        <MissionsCard merchant={merchant} />
        <RewardsCard merchant={merchant} />
        <RateCard merchant={merchant} />
      </div>
    </div>
  );
}

function PurchaseCard({ merchant }: { merchant: Merchant }) {
  const { labelFor } = useLoyaltyData();
  const { run, busy } = useTx();
  const [customer, setCustomer] = useState("");
  const [amount, setAmount] = useState("");
  const to = parseAddressInput(customer);
  const clp = parseCount(amount);
  const points = clp ? (clp * merchant.pointsPer1000Clp) / 1000n : 0n;

  return (
    <Card title="🛒 Registrar una compra" subtitle={`Regla actual: ${formatInt(merchant.pointsPer1000Clp)} ${merchant.symbol} por cada $1.000`}>
      <div className="space-y-3">
        <AddressInput label="Cliente" value={customer} onChange={setCustomer} labelFor={labelFor} />
        <Field label="Monto de la compra (CLP)" hint={clp ? `Entregará ${formatInt(points)} ${merchant.symbol}` : "Ejemplo: 10.000"}>
          <input className={inputClass} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Button
          disabled={busy || !to || !clp || points === 0n || !merchant.active}
          onClick={async () => {
            if (!to || !clp) return;
            const ok = await run(`Compra de $${formatInt(clp)}: ${formatInt(points)} ${merchant.symbol} a ${labelFor(to)}`, {
              functionName: "rewardPurchase",
              args: [to, clp],
            });
            if (ok) setAmount("");
          }}
        >
          Entregar puntos
        </Button>
      </div>
    </Card>
  );
}

function CompleteMissionCard({ merchant }: { merchant: Merchant }) {
  const { missions, labelFor } = useLoyaltyData();
  const { run, busy } = useTx();
  const mine = missions.filter((m) => m.merchantId === merchant.id && m.active);
  const [missionId, setMissionId] = useState("");
  const [customer, setCustomer] = useState("");
  const to = parseAddressInput(customer);
  const mission = mine.find((m) => m.id.toString() === missionId) ?? mine[0];

  return (
    <Card title="🏅 Marcar misión cumplida" subtitle="Entrega los puntos de una misión a un cliente">
      {mine.length === 0 ? (
        <Empty>Crea una misión primero (abajo).</Empty>
      ) : (
        <div className="space-y-3">
          <Field label="Misión">
            <select className={inputClass} value={mission?.id.toString()} onChange={(e) => setMissionId(e.target.value)}>
              {mine.map((m) => (
                <option key={m.id.toString()} value={m.id.toString()}>
                  {m.name} ({formatInt(m.points)} {merchant.symbol})
                </option>
              ))}
            </select>
          </Field>
          <AddressInput label="Cliente" value={customer} onChange={setCustomer} labelFor={labelFor} />
          <Button
            disabled={busy || !to || !mission || !merchant.active}
            onClick={() =>
              to &&
              mission &&
              run(`Misión “${mission.name}” cumplida por ${labelFor(to)}`, {
                functionName: "completeMission",
                args: [mission.id, to],
              })
            }
          >
            Entregar {mission ? `${formatInt(mission.points)} ${merchant.symbol}` : "puntos"}
          </Button>
        </div>
      )}
    </Card>
  );
}

function MissionsCard({ merchant }: { merchant: Merchant }) {
  const { missions } = useLoyaltyData();
  const { run, busy } = useTx();
  const mine = missions.filter((m) => m.merchantId === merchant.id);
  const [name, setName] = useState("");
  const [points, setPoints] = useState("");
  const value = parseCount(points);

  return (
    <Card title="🎯 Mis misiones" subtitle="Acciones que premias con puntos">
      <ItemList
        items={mine.map((m) => ({ id: m.id, name: m.name, amount: m.points, active: m.active }))}
        symbol={merchant.symbol}
        busy={busy}
        onToggle={(id, active, label) =>
          run(`${active ? "Activar" : "Desactivar"} misión “${label}”`, { functionName: "setMissionActive", args: [id, active] })
        }
      />
      <div className="mt-4 grid grid-cols-[1fr_7rem] gap-2 border-t border-zinc-100 pt-4">
        <Field label="Nueva misión">
          <input className={inputClass} placeholder="Compra 5 cafés" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={`Puntos ${merchant.symbol}`}>
          <input className={inputClass} inputMode="numeric" placeholder="50" value={points} onChange={(e) => setPoints(e.target.value)} />
        </Field>
      </div>
      <Button
        className="mt-3"
        disabled={busy || !name.trim() || !value}
        onClick={async () => {
          if (!value) return;
          const ok = await run(`Crear misión “${name.trim()}”`, { functionName: "createMission", args: [name.trim(), value] });
          if (ok) {
            setName("");
            setPoints("");
          }
        }}
      >
        Crear misión
      </Button>
    </Card>
  );
}

function RewardsCard({ merchant }: { merchant: Merchant }) {
  const { rewards } = useLoyaltyData();
  const { run, busy } = useTx();
  const mine = rewards.filter((r) => r.merchantId === merchant.id);
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const value = parseCount(cost);

  return (
    <Card title="🎁 Mis premios" subtitle="En qué pueden usar tus puntos">
      <ItemList
        items={mine.map((r) => ({ id: r.id, name: r.name, amount: r.cost, active: r.active }))}
        symbol={merchant.symbol}
        busy={busy}
        onToggle={(id, active, label) =>
          run(`${active ? "Activar" : "Desactivar"} premio “${label}”`, { functionName: "setRewardActive", args: [id, active] })
        }
      />
      <div className="mt-4 grid grid-cols-[1fr_7rem] gap-2 border-t border-zinc-100 pt-4">
        <Field label="Nuevo premio">
          <input className={inputClass} placeholder="Café" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={`Costo ${merchant.symbol}`}>
          <input className={inputClass} inputMode="numeric" placeholder="100" value={cost} onChange={(e) => setCost(e.target.value)} />
        </Field>
      </div>
      <Button
        className="mt-3"
        disabled={busy || !name.trim() || !value}
        onClick={async () => {
          if (!value) return;
          const ok = await run(`Publicar premio “${name.trim()}”`, { functionName: "createReward", args: [name.trim(), value] });
          if (ok) {
            setName("");
            setCost("");
          }
        }}
      >
        Publicar premio
      </Button>
    </Card>
  );
}

function RateCard({ merchant }: { merchant: Merchant }) {
  const { run, busy } = useTx();
  const [rate, setRate] = useState("");
  const value = parseCount(rate);
  return (
    <Card title="⚙️ Regla de compras" subtitle="Solo afecta compras futuras: los puntos ya entregados no cambian">
      <div className="flex items-end gap-2">
        <Field label={`${merchant.symbol} por cada $1.000`}>
          <input
            className={inputClass}
            inputMode="numeric"
            placeholder={merchant.pointsPer1000Clp.toString()}
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </Field>
        <Button
          disabled={busy || !value || value === merchant.pointsPer1000Clp}
          onClick={() => value && run(`Nueva regla: ${formatInt(value)} ${merchant.symbol} por $1.000`, { functionName: "setPurchaseRate", args: [value] })}
        >
          Guardar
        </Button>
      </div>
    </Card>
  );
}

function ItemList({
  items,
  symbol,
  busy,
  onToggle,
}: {
  items: { id: bigint; name: string; amount: bigint; active: boolean }[];
  symbol: string;
  busy: boolean;
  onToggle: (id: bigint, active: boolean, label: string) => void;
}) {
  if (items.length === 0) return <p className="text-sm text-zinc-500">Aún no hay ninguno.</p>;
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id.toString()} className="flex items-center justify-between gap-2 rounded-xl border border-zinc-200 p-2.5 text-sm">
          <span className={item.active ? "" : "text-zinc-400 line-through"}>
            {item.name} · <b>{formatInt(item.amount)}</b> {symbol}
          </span>
          <Button variant="ghost" disabled={busy} onClick={() => onToggle(item.id, !item.active, item.name)}>
            {item.active ? "Desactivar" : "Activar"}
          </Button>
        </li>
      ))}
    </ul>
  );
}
