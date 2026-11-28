"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { isAddressEqual, zeroAddress, type Address } from "viem";
import { addressUrl, CONTRACT_ADDRESS, txUrl } from "@/lib/config";
import { formatAvax, formatDate, formatInt } from "@/lib/format";
import { fetchHistory, type HistoryEntry } from "@/lib/history";
import { useLoyaltyData } from "../data";
import { Button, Card, Empty } from "../ui";

type Data = ReturnType<typeof useLoyaltyData>;
type Described = { icon: string; text: string; who: Address[] };

/** Convierte un evento del contrato en una frase en español. */
function describe({ event }: HistoryEntry, d: Data): Described | null {
  const sym = (id: bigint) => d.merchantById(id)?.symbol ?? "puntos";
  const shop = (id: bigint) => d.merchantById(id)?.name ?? `Comercio #${id}`;
  const wallet = (id: bigint) => d.merchantById(id)?.wallet ?? zeroAddress;
  const n = formatInt;

  switch (event.eventName) {
    case "OwnershipTransferred":
      return { icon: "📜", text: `Contrato creado. Administrador: ${d.labelFor(event.args.newOwner)}`, who: [event.args.newOwner] };
    case "MerchantRegistered":
      return { icon: "🏪", text: `Se sumó a la red: ${event.args.name} (punto ${event.args.symbol})`, who: [event.args.wallet] };
    case "MerchantStatusChanged":
      return {
        icon: event.args.active ? "▶️" : "⏸️",
        text: `${shop(event.args.merchantId)} fue ${event.args.active ? "reactivado" : "suspendido"}`,
        who: [wallet(event.args.merchantId)],
      };
    case "PurchaseRateChanged":
      return {
        icon: "⚙️",
        text: `${shop(event.args.merchantId)} ahora da ${n(event.args.pointsPer1000Clp)} ${sym(event.args.merchantId)} por cada $1.000`,
        who: [wallet(event.args.merchantId)],
      };
    case "PurchaseRewarded":
      return {
        icon: "🛒",
        text: `${d.labelFor(event.args.customer)} ganó ${n(event.args.points)} ${sym(event.args.merchantId)} por una compra de $${n(event.args.amountClp)} en ${shop(event.args.merchantId)}`,
        who: [event.args.customer, wallet(event.args.merchantId)],
      };
    case "MissionCreated":
      return {
        icon: "🎯",
        text: `${shop(event.args.merchantId)} creó la misión “${event.args.name}” (${n(event.args.points)} ${sym(event.args.merchantId)})`,
        who: [wallet(event.args.merchantId)],
      };
    case "MissionCompleted": {
      const mission = d.missions.find((m) => m.id === event.args.missionId);
      return {
        icon: "🏅",
        text: `${d.labelFor(event.args.customer)} cumplió “${mission?.name ?? "una misión"}” y ganó ${n(event.args.points)} ${sym(event.args.merchantId)}`,
        who: [event.args.customer, wallet(event.args.merchantId)],
      };
    }
    case "RewardCreated":
      return {
        icon: "🎁",
        text: `${shop(event.args.merchantId)} publicó el premio “${event.args.name}” = ${n(event.args.cost)} ${sym(event.args.merchantId)}`,
        who: [wallet(event.args.merchantId)],
      };
    case "RewardRedeemed": {
      const reward = d.rewards.find((r) => r.id === event.args.rewardId);
      return {
        icon: "☕",
        text: `${d.labelFor(event.args.customer)} canjeó “${reward?.name ?? "un premio"}” por ${n(event.args.cost)} ${sym(event.args.merchantId)} (comprobante #${event.args.redemptionId})`,
        who: [event.args.customer, wallet(event.args.merchantId)],
      };
    }
    case "Listed":
      return {
        icon: "🏷️",
        text: `${d.labelFor(event.args.seller)} puso a la venta ${n(event.args.amount)} ${sym(event.args.merchantId)} por ${formatAvax(event.args.price)} AVAX`,
        who: [event.args.seller],
      };
    case "ListingCancelled": {
      const listing = d.listings.find((l) => l.id === event.args.listingId);
      return { icon: "↩️", text: `Se canceló una venta de ${listing ? d.labelFor(listing.seller) : "un usuario"}`, who: listing ? [listing.seller] : [] };
    }
    case "ListingSold": {
      const listing = d.listings.find((l) => l.id === event.args.listingId);
      const what = listing ? `${n(listing.amount)} ${sym(listing.merchantId)}` : "puntos";
      return {
        icon: "🤝",
        text: `${d.labelFor(event.args.buyer)} compró ${what} a ${d.labelFor(event.args.seller)} por ${formatAvax(event.args.price)} AVAX`,
        who: [event.args.buyer, event.args.seller],
      };
    }
    case "TransferSingle": {
      const { from, to, id, value } = event.args;
      // Emisiones, canjes y movimientos del mercado ya se describen con sus propios eventos.
      const internal = [zeroAddress, CONTRACT_ADDRESS ?? zeroAddress];
      if (internal.some((a) => isAddressEqual(a, from) || isAddressEqual(a, to))) return null;
      return { icon: "➡️", text: `${d.labelFor(from)} transfirió ${n(value)} ${sym(id)} a ${d.labelFor(to)}`, who: [from, to] };
    }
    default:
      return null;
  }
}

export function HistoryTab() {
  const data = useLoyaltyData();
  const [onlyMine, setOnlyMine] = useState(true);
  const history = useQuery({ queryKey: ["history"], queryFn: fetchHistory, refetchInterval: 10_000 });

  const rows = (history.data ?? [])
    .map((entry) => ({ entry, d: describe(entry, data) }))
    .filter((r): r is { entry: HistoryEntry; d: Described } => r.d !== null)
    .filter(({ d }) => !onlyMine || (!!data.address && d.who.some((a) => isAddressEqual(a, data.address!))));

  return (
    <Card
      title="Historial público"
      subtitle="Todo lo que pasa en LoyaltyChain queda registrado en la blockchain y cualquiera lo puede verificar."
      action={
        <div className="flex rounded-lg bg-zinc-100 p-1 text-sm">
          <Button variant={onlyMine ? "primary" : "ghost"} onClick={() => setOnlyMine(true)}>
            Mis movimientos
          </Button>
          <Button variant={!onlyMine ? "primary" : "ghost"} onClick={() => setOnlyMine(false)}>
            Toda la red
          </Button>
        </div>
      }
    >
      {history.isLoading ? (
        <p className="text-sm text-zinc-500">Cargando historial…</p>
      ) : history.error ? (
        <Empty>
          No se pudo cargar el historial. Puedes verlo directo en{" "}
          <a className="text-brand underline" href={addressUrl(CONTRACT_ADDRESS ?? "")} target="_blank" rel="noreferrer">
            Snowtrace ↗
          </a>
        </Empty>
      ) : rows.length === 0 ? (
        <Empty>Aún no hay movimientos{onlyMine ? " de tu cuenta" : ""}.</Empty>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {rows.map(({ entry, d }) => (
            <li key={entry.key} className="flex items-start gap-3 py-3 text-sm">
              <span className="text-lg leading-none">{d.icon}</span>
              <div className="flex-1">
                <p>{d.text}</p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {formatDate(entry.timestamp)} ·{" "}
                  <a className="text-brand underline" href={txUrl(entry.txHash)} target="_blank" rel="noreferrer">
                    Ver en Snowtrace ↗
                  </a>
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-zinc-400">
        Las transacciones nuevas pueden tardar unos segundos en aparecer aquí.
      </p>
    </Card>
  );
}
