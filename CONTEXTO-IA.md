# Contexto para asistentes de IA: LoyaltyChain

> **Para el integrante del equipo:** entrégale este archivo a tu asistente de IA (Claude Code, Codex, Gemini CLI, Cursor, o adjúntalo en ChatGPT, Claude.ai o Gemini en el navegador) y pega el prompt de la sección "Prompt de inicio". Si abres el asistente dentro de la carpeta del repositorio, lo lee solo.

**Para la IA:** este archivo resume todo lo que el equipo ya construyó y decidió hasta el 28 de noviembre de 2026. Léelo completo antes de responder. Lo que dice aquí es el estado real del proyecto: no vuelvas a hacer lo que ya está hecho ni cambies decisiones tomadas sin preguntar.

---

## 1. Cómo debes ayudar

- Actúa como tutor: explica con lenguaje simple y analogías de negocio. Los integrantes estudian Ingeniería Industrial y no son programadores.
- Ve un paso a la vez y espera la confirmación antes de seguir.
- Si algo falla, pide el mensaje de error completo o una captura.
- Responde en español.
- **Nunca pidas ni aceptes una frase de recuperación (semilla) ni una clave privada.** Si alguien las pega en el chat, dile que esa wallet quedó comprometida y que cree otra. Las direcciones `0x…` sí son públicas y se pueden compartir.

## 2. El proyecto en una frase

**LoyaltyChain:** cada comercio emite su propio punto de fidelización en Avalanche. Una vez entregados, los puntos son del cliente: no vencen y nadie (ni el comercio ni la plataforma) se los puede quitar. El cliente puede canjearlos por premios en el comercio que los emitió, regalarlos o venderlos a otras personas cobrando en AVAX.

| Dato | Detalle |
| --- | --- |
| Curso | IN3863 Aplicaciones de Blockchain y Criptomonedas (U. de Chile) |
| Evento | Chile Team1 Avalanche Hackathon (Luma), red obligatoria Avalanche Fuji |
| **Entrega** | **Domingo 29 de noviembre de 2026** (confirmar la hora límite en el WhatsApp del evento) |
| Equipo | Vicente Vera (dueño del repo y de la wallet de la demo), Emilia, Tomás y Sofía. Que sean 4 está confirmado con los organizadores |
| Guía del curso | [`GUIA.md`](GUIA.md) en este repositorio |

## 3. Estado de los entregables

| Entregable | Estado | Enlace |
| --- | --- | --- |
| Smart contract en Fuji C-Chain | ✅ Listo, con el código verificado | [Snowtrace](https://testnet.snowtrace.io/address/0x852e0C188B725ecb57CdFB8405F06A4C4F079Fc4) |
| Transacción verificable en Snowtrace | ✅ Listo, más de 14 eventos | [Despliegue](https://testnet.snowtrace.io/tx/0x6266e214b7014e55abbf443e608e6b92d8623a7ddd3498ea166ae3c7e9bafa6d) |
| Demo publicada en una URL | ✅ Listo | [loyaltychain-five.vercel.app](https://loyaltychain-five.vercel.app) (ojo: `loyaltychain.vercel.app`, sin "-five", es de otra persona) |
| Repositorio público en GitHub | ✅ Listo | [github.com/vicentevera12/loyaltychain](https://github.com/vicentevera12/loyaltychain) |
| Video de pitch | ⏳ **Pendiente** | — |

### Lo que falta

1. Que cada integrante pruebe la demo desde su propio dispositivo (Paso 11 de la guía).
2. Preguntar en el WhatsApp del evento el formato del video (duración y cómo se envía) y la hora límite.
3. Grabar, revisar y subir el video (guion en la sección 9).
4. Agregar el enlace del video al README, en la fila "Video".
5. Entregar.

## 4. Decisiones de diseño (ya tomadas: no cambiarlas sin preguntar)

Detalle completo en [`docs/diseno.md`](docs/diseno.md).

- **Un punto por comercio, no un punto compartido.** Un punto es una deuda (pasivo) del comercio que lo emite. Si se canjeara en otro comercio, ese comercio pagaría una deuda ajena y ambos tendrían que compensarse cuentas. Por eso cada comercio tiene su propio token, que solo se canjea donde se emitió.
- **Estándar ERC-1155 de OpenZeppelin:** cada comercio es un `id` de token distinto (Café Beauchef = id 1).
- **El comercio decide:** su regla por compras, sus misiones y sus premios.
- **El cliente decide:** qué hacer con sus puntos (canjear, transferir, vender). No vencen.
- **La plataforma (Admin) solo decide qué comercios entran a la red.** Puede suspender la emisión de puntos nuevos de un comercio, pero nunca tocar los puntos de un cliente.
- **Mercado con custodia:** quien vende deja sus puntos en custodia del contrato. Quien compra paga en AVAX y, en la misma operación, recibe los puntos mientras el vendedor recibe el pago.
- **Garantías (no existen funciones para esto, a propósito):** hacer vencer puntos, quitarle puntos a un cliente o cambiar el nombre de un punto.

## 5. Datos de la blockchain

| Dato | Valor |
| --- | --- |
| Red | Avalanche Fuji C-Chain, **Chain ID 43113** (mainnet es 43114: no usar) |
| RPC | `https://api.avax-test.network/ext/bc/C/rpc` |
| Contrato `LoyaltyChain` | `0x852e0C188B725ecb57CdFB8405F06A4C4F079Fc4` |
| Bloque del despliegue | `61778824` |
| Explorador | `https://testnet.snowtrace.io` |

### Cuentas de la demo

Las 4 cuentas son de la wallet "Wallet Hackathon", en **Core**, en el computador de Vicente. Nadie más tiene sus claves y así debe seguir.

| Nombre | Dirección | Rol |
| --- | --- | --- |
| Admin | `0x83fD4094f7B0705e0920685cdEC6Cd9eA334BFe3` | Dueño del contrato (plataforma) |
| Cafetería | `0x4be394E4E28403060D0cFa291c09A39516287dC5` | Comercio "Café Beauchef" |
| Cliente A | `0xCbD7B684B39CccB82e5129E1AF10B51dF49C1CC3` | Cliente |
| Cliente B | `0xe32b62a333ea6e3f6fC248C384033bb23880C1B9` | Cliente |

### Datos cargados en el contrato (al 28 de noviembre)

- **Comercio 1:** Café Beauchef, punto **CAFFE** (con doble F, elegido así a propósito), regla de 10 CAFFE por cada $1.000 CLP, activo.
- **Misión 0:** "Compra 5 cafés" = 50 CAFFE.
- **Premio 0:** "Café" = 100 CAFFE.
- **Ya ocurrió:** Cliente B ganó 100 CAFFE por una compra de $10.000. Vendió 60 a Cliente A por 0,01 AVAX (venta 0). Cliente A cumplió la misión (+50) y canjeó un café (**comprobante #1**).
- **Saldos aproximados:** Cliente A 10 CAFFE y ~0,04 AVAX · Cliente B 40 CAFFE y ~0,06 AVAX · Cafetería ~0,05 AVAX · Admin ~0,35 AVAX.

Los saldos en vivo se ven en la demo o en Snowtrace. Si una cuenta se queda sin AVAX, se pide más en el [faucet oficial](https://build.avax.network/console/primary-network/faucet), en el cuadro C-Chain (0,5 AVAX por solicitud).

## 6. Estructura del repositorio

```text
README.md                         Lo que lee el jurado (enlaces, problema, solución, cómo correrlo)
GUIA.md                           Guía oficial del curso para el hackathon
CONTEXTO-IA.md                    Este archivo
docs/diseno.md                    Decisiones de diseño
contracts/                        Hardhat 3 + viem + Solidity 0.8.39 + OpenZeppelin 5.6
  contracts/LoyaltyChain.sol      El contrato
  contracts/LoyaltyChain.t.sol    30 pruebas en Solidity (una por regla de negocio)
  test/LoyaltyChain.ts            Prueba de la demo completa (TypeScript + viem)
  ignition/modules/LoyaltyChain.ts  Módulo de despliegue
  ignition/deployments/chain-43113/ Registro del despliegue en Fuji
  scripts/export-abi.mjs          Copia el ABI del contrato a la web
  hardhat.config.ts               Red "fuji" + verificación en Snowtrace (API de Routescan)
web/                              Next.js 16 + wagmi 3 + viem 2 + Tailwind 4
  src/app/page.tsx                Carga la app solo en el navegador
  src/components/App.tsx          Encabezado, conexión de la wallet, red y pestañas
  src/components/data.ts          Lecturas del contrato (comercios, misiones, premios, ventas, saldos)
  src/components/tx.tsx           Envío de transacciones: simular → firmar → confirmar, con avisos
  src/components/tabs/*.tsx       Admin, Mi comercio, Mis puntos, Premios, Mercado, Historial
  src/lib/config.ts               Dirección del contrato (variables de entorno) y nombres de la demo
  src/lib/history.ts              Historial leído desde la API de Snowtrace
  src/lib/errors.ts               Traduce los errores del contrato al español
  src/lib/abi.ts                  ABI generado (no editar a mano)
```

## 7. El contrato

Quien despliega queda como `owner` (Admin). Los ids de comercio parten en 1; los de misiones, premios y ventas parten en 0.

| Quién | Función | Qué hace |
| --- | --- | --- |
| Admin | `registerMerchant(wallet, nombre, símbolo)` | Suma un comercio y crea su punto |
| Admin | `setMerchantActive(id, bool)` | Suspende o reactiva la emisión de puntos nuevos |
| Comercio | `setPurchaseRate(puntosPor1000Clp)` | Cambia su regla (solo afecta compras futuras) |
| Comercio | `rewardPurchase(cliente, montoClp)` | Registra una compra y entrega puntos |
| Comercio | `createMission(nombre, puntos)` / `setMissionActive` / `completeMission(id, cliente)` | Misiones |
| Comercio | `createReward(nombre, costo)` / `setRewardActive` | Premios |
| Cliente | `redeemReward(id)` | Canjea un premio y quema los puntos; emite el número de comprobante |
| Cliente | `transferPoints(destino, idComercio, cantidad)` | Transfiere puntos |
| Cliente | `listForSale(idComercio, cantidad, precioWei)` / `cancelListing(id)` / `buyListing(id)` (payable) | Mercado |
| Cualquiera | `balanceOf`, `getMerchants`, `getMissions`, `getRewards`, `getListings`, `merchantIdOf` | Consultas |

Además, un comercio no puede darse puntos a sí mismo, ni emitir los puntos de otro comercio, ni usar misiones o premios ajenos. Los errores tienen nombres claros (`NotAMerchant`, `ERC1155InsufficientBalance`, etc.) y la web los traduce en `web/src/lib/errors.ts`.

## 8. Comandos

Requisito: Node.js 22 o superior.

```bash
# Contrato
cd contracts
npm install
npx hardhat test            # 31 pruebas: deben pasar todas
npm run export-abi          # si cambia el contrato: compila y copia el ABI a la web

# Web local
cd web
npm install
cp .env.example .env.local  # ya trae la dirección del contrato desplegado
npm run dev                 # http://localhost:3000
npm run build && npm run lint
```

- **Publicar la web:** Vercel (proyecto "loyaltychain", cuenta de Vicente) publica solo cada `git push` a `main`. La carpeta raíz es `web` y las variables son `NEXT_PUBLIC_CONTRACT_ADDRESS`, `NEXT_PUBLIC_CHAIN_ID=43113` y `NEXT_PUBLIC_DEPLOY_BLOCK=61778824`. Nunca va una clave privada en Vercel.
- **Desplegar o verificar el contrato** (`npm run deploy:fuji`, `npx hardhat verify etherscan --network fuji --build-profile production <dirección>`) solo funciona en el computador de Vicente: la clave de Admin está en el keystore cifrado de Hardhat. **No hay que volver a desplegar:** cambiaría la dirección del contrato y habría que actualizar Vercel, el README, `.env.example` y este archivo, y además se perdería el historial de la demo.

## 9. Guion del video (90 segundos)

Se graba en el computador de Vicente, que tiene las 4 cuentas. Antes de cada parte se cambia de cuenta en Core y se recarga la página.

| Tiempo | Se dice | Se muestra |
| --- | --- | --- |
| 0:00–0:10 | **Problema:** los puntos son de la empresa; los regala, los hace vencer y puede cambiar las reglas | Portada de la demo |
| 0:10–0:25 | **Solución:** cada comercio emite su punto en Avalanche; una vez entregados son del cliente, no vencen, nadie los quita, y se canjean, regalan o venden | Portada → conectar Core |
| 0:25–0:40 | **Ganar puntos:** Café Beauchef registra una compra de $10.000 → 100 CAFFE | Cafetería → Mi comercio → Registrar compra para Cliente A |
| 0:40–0:55 | **Son tuyos:** el cliente vende 60 puntos por 0,01 AVAX; el pago y los puntos se cruzan en una sola operación | Cliente A → Mis puntos → Vender · Cliente B → Mercado → Comprar |
| 0:55–1:05 | **Canjear:** Cliente B canjea un café y recibe su comprobante | Cliente B → Premios → Canjear → "Comprobante #2" |
| 1:05–1:15 | **Por qué blockchain:** todo está en Snowtrace y el código no tiene ninguna función para quitar o hacer vencer puntos | Ver en Snowtrace (Success) → pestaña Contract → Historial, Toda la red |
| 1:15–1:30 | **Siguientes pasos:** más comercios, comisión por venta en el mercado, app móvil, revisión regulatoria (CMF, Ley Fintec) | Equipo o README |

Con los saldos actuales, el guion cuadra: Cliente A pasa de 10 a 110 CAFFE, vende 60, y Cliente B llega a 100 justo antes de canjear.

## 10. Cosas que aprendimos (para no repetir errores)

- **La red Avalanche tiene varias direcciones por cuenta.** La que sirve para el contrato es la de **C-Chain**, que empieza con `0x`. Las que empiezan con `fuji1…` (X-Chain o P-Chain) no sirven.
- **En Core, crea la wallet con frase de recuperación**, no con Google, Apple ni passkey: esas wallets ("seedless") no dejan exportar la clave fácilmente.
- **El faucet oficial** pide iniciar sesión en Builder Hub (con GitHub es lo más rápido) y conectar Core. Los AVAX se piden en el cuadro **C-Chain**.
- **El RPC público de Fuji solo entrega eventos de 100 bloques por consulta.** Por eso el historial de la web se lee desde la API de Snowtrace (Routescan), con un parámetro anti-caché.
- **La API de Snowtrace guarda respuestas en caché.** Sin el parámetro `&t=<timestamp>`, el historial muestra datos viejos.
- **Hardhat 3 pide la contraseña del keystore de forma interactiva:** hay que correrlo en una terminal real, no en segundo plano.
- **Next.js 16 y wagmi 3 cambiaron varias APIs** respecto de versiones anteriores. Por ejemplo, wagmi usa `useConnection` y `mutate`/`mutateAsync`. Revisa la documentación instalada en `web/node_modules/next/dist/docs/` antes de escribir código.
- **El nombre de un punto no se puede editar** después de registrar el comercio (es una garantía del diseño).

## 11. Reglas para hacer cambios

- Antes de cambiar código, explica qué vas a cambiar y por qué, y espera el visto bueno.
- Después de cambiar el contrato: `npx hardhat test`. Después de cambiar la web: `npm run build && npm run lint` dentro de `web/`.
- Nunca subas `.env`, `.env.local`, claves ni frases semilla. `.gitignore` ya los cubre: no lo debilites.
- Todo lo que empieza con `NEXT_PUBLIC_` queda visible para cualquiera: solo direcciones y números de red.
- Cada `git push` a `main` vuelve a publicar la demo en Vercel. Si algo se rompe, avisa al grupo antes de seguir subiendo cambios.
- No cambies las decisiones de la sección 4 sin preguntarle al equipo.

## Prompt de inicio

Pega esto en tu asistente junto con este archivo:

```text
Lee completo el archivo CONTEXTO-IA.md: es el contexto de mi proyecto LoyaltyChain para el hackathon
de Avalanche del curso de blockchain. Todo lo técnico ya está hecho y funcionando.
Actúa como mi tutor: explícame con lenguaje simple y analogías de negocio, un paso a la vez,
y espera mi confirmación antes de seguir. Nunca me pidas mi frase de recuperación ni mi clave privada.
Quiero ayuda con: [probar la demo desde mi computador / preparar el video / ensayar el pitch /
entender cómo funciona el contrato / otra cosa].
```
