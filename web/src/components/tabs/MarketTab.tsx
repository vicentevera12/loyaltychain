"use client";

import { formatEther, isAddressEqual } from "viem";
import { formatAvax, formatInt } from "@/lib/format";
import { useLoyaltyData } from "../data";
import { useTx } from "../tx";
import { Button, Card, Empty } from "../ui";

export function MarketTab() {
  const data = useLoyaltyData();
  const { run, busy } = useTx();
  const active = data.listings.filter((l) => l.active).reverse();

  return (
    <Card
      title="Mercado de puntos"
      subtitle="Compra puntos a otras personas. El pago y los puntos se intercambian en la misma operación: o pasan ambos, o no pasa nada."
    >
      {active.length === 0 ? (
        <Empty>No hay ventas publicadas. Para vender, ve a “Mis puntos” → Vender.</Empty>
      ) : (
        <ul className="divide-y divide-zinc-100">
          {active.map((listing) => {
            const merchant = data.merchantById(listing.merchantId);
            const mine = !!data.address && isAddressEqual(listing.seller, data.address);
            const perPoint = Number(formatEther(listing.price)) / Number(listing.amount);
            return (
              <li key={listing.id.toString()} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">
                    {formatInt(listing.amount)} {merchant?.symbol}{" "}
                    <span className="font-normal text-zinc-500">de {merchant?.name}</span>
                  </p>
                  <p className="text-sm text-zinc-500">
                    Vende: {data.labelFor(listing.seller)} · ≈{" "}
                    {perPoint.toLocaleString("es-CL", { maximumSignificantDigits: 3 })} AVAX por punto
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-lg font-bold tabular-nums">{formatAvax(listing.price)} AVAX</p>
                  {mine ? (
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() =>
                        run(`Cancelar venta de ${formatInt(listing.amount)} ${merchant?.symbol}`, {
                          functionName: "cancelListing",
                          args: [listing.id],
                        })
                      }
                    >
                      Cancelar
                    </Button>
                  ) : (
                    <Button
                      disabled={busy}
                      onClick={() =>
                        run(`Comprar ${formatInt(listing.amount)} ${merchant?.symbol} por ${formatAvax(listing.price)} AVAX`, {
                          functionName: "buyListing",
                          args: [listing.id],
                          value: listing.price,
                        })
                      }
                    >
                      Comprar
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
