# LoyaltyChain

**Puntos de fidelización que son tuyos, no de la empresa.** Prototipo en Avalanche Fuji (testnet) para el Chile Team1 Avalanche Hackathon, curso IN3863 Aplicaciones de Blockchain y Criptomonedas.

| | |
| --- | --- |
| Red | Avalanche Fuji C-Chain (Chain ID `43113`) |
| Contrato | [`0x852e0C188B725ecb57CdFB8405F06A4C4F079Fc4`](https://testnet.snowtrace.io/address/0x852e0C188B725ecb57CdFB8405F06A4C4F079Fc4) (código verificado) |
| Despliegue | [transacción en Snowtrace](https://testnet.snowtrace.io/tx/0x6266e214b7014e55abbf443e608e6b92d8623a7ddd3498ea166ae3c7e9bafa6d) |
| Demo | [loyaltychain-five.vercel.app](https://loyaltychain-five.vercel.app) |
| Video | https://drive.google.com/file/d/181xiZxGJ4QQgpg_bJ4zTey07o3Xemxb0/view?usp=sharing  |

## El problema

En los programas de puntos tradicionales, los puntos son de la empresa: los "regala", y por eso puede hacerlos vencer, cambiar las reglas o quitarlos cuando quiera. El cliente no tiene ningún control ni forma de verificar lo que pasa con ellos.

## La solución

- **Cada comercio emite su propio punto** (por ejemplo, Café Beauchef emite "CAFFE") y define sus reglas: cuántos puntos da por compra, sus misiones ("Compra 5 cafés = 50 CAFFE") y sus premios ("Café = 100 CAFFE").
- **Una vez entregados, los puntos son del cliente.** No vencen, y nadie (ni el comercio ni la plataforma) puede quitárselos.
- **El cliente decide qué hacer con ellos:** canjearlos por premios en el comercio que los emitió, regalarlos o **venderlos** a otra persona en el mercado del contrato, cobrando en AVAX.
- **Todo queda registrado** y es verificable por cualquiera en Snowtrace.

### ¿Por qué blockchain?

Las reglas viven en un contrato público que nadie puede modificar después de desplegado. La garantía de que "nadie te puede quitar tus puntos" no depende de la buena voluntad de una empresa: el contrato simplemente no tiene una función para hacerlo.

## Cómo funciona el contrato

[`contracts/contracts/LoyaltyChain.sol`](contracts/contracts/LoyaltyChain.sol), basado en el estándar ERC-1155 de OpenZeppelin: cada comercio es un tipo de punto distinto.

| Quién | Función | Qué hace |
| --- | --- | --- |
| Plataforma | `registerMerchant` | Suma un comercio a la red y crea su punto |
| Plataforma | `setMerchantActive` | Suspende la emisión de puntos nuevos de un comercio (sin tocar los puntos de los clientes) |
| Comercio | `setPurchaseRate` | Define cuántos puntos da por cada $1.000 CLP (parte en 10) |
| Comercio | `rewardPurchase` | Registra una compra y entrega puntos |
| Comercio | `createMission` / `completeMission` | Crea misiones y entrega sus puntos al cliente que las cumple |
| Comercio | `createReward` / `setRewardActive` | Publica sus premios y su costo en puntos |
| Cliente | `redeemReward` | Canjea un premio y recibe un número de comprobante |
| Cliente | `transferPoints` | Regala o transfiere puntos |
| Cliente | `listForSale` / `buyListing` / `cancelListing` | Mercado: los puntos quedan en custodia del contrato y se intercambian por AVAX en una sola operación |

Las decisiones de diseño están en [`docs/diseno.md`](docs/diseno.md).

## Estructura

```text
contracts/   Smart contract (Solidity + Hardhat 3), pruebas y despliegue
web/         Aplicación web (Next.js + wagmi + viem)
docs/        Decisiones de diseño
```

## Cómo correrlo localmente

Requisitos: Node.js 22 o superior.

### Contrato

```bash
cd contracts
npm install
npx hardhat test
```

Para desplegar en Fuji con una wallet de pruebas:

```bash
npx hardhat keystore set FUJI_PRIVATE_KEY
npm run deploy:fuji
```

### Web

```bash
cd web
npm install
cp .env.example .env.local   # completar NEXT_PUBLIC_CONTRACT_ADDRESS
npm run dev
```

## Limitaciones conocidas

- Un comercio podría registrar compras falsas. En un sistema real se resolvería con auditoría.
- Los puntos que se pueden vender podrían ser considerados un instrumento financiero y estar sujetos a regulación (en Chile, la CMF y la Ley Fintec).
- Es un prototipo en testnet: los AVAX no tienen valor real.

## Equipo

Vicente, Emilia, Tomás y Sofía.
