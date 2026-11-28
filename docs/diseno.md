# LoyaltyChain: decisiones de diseño

## La idea en una frase

Cada comercio emite sus propios puntos y los define él. Una vez entregados, los puntos son del cliente: no vencen, nadie se los puede quitar y puede transferirlos o venderlos a otras personas. Se canjean en el comercio que los emitió.

## Por qué no un punto compartido entre comercios

Un punto es una deuda (pasivo) del comercio que lo entrega. Si la cafetería entrega puntos y la tienda de ropa los canjea, la tienda paga una deuda que contrajo la cafetería, y eso obliga a que ambas se afilien y compensen cuentas entre ellas. Por eso cada comercio tiene su propio token.

## Reparto del poder

| Decide el comercio | Decide el cliente |
| --- | --- |
| Sus misiones y cuántos puntos da por cada una | Qué hace con sus puntos |
| Cuántos puntos da por una compra | Cuándo los usa (no vencen) |
| Sus premios y cuántos puntos cuesta cada uno (ej.: Café = 100 CAFE) | A quién se los transfiere o vende |

El administrador de la plataforma solo decide qué comercios entran a la red. No puede tocar los puntos de nadie.

## Decisiones

1. **Estándar ERC-1155** (OpenZeppelin): cada comercio es un "tipo de punto" con su propio símbolo.
2. **Catálogo de premios** en el contrato: el comercio publica "Café = 100 puntos de X" y el cliente canjea un premio.
3. **Mercado entre usuarios** en el contrato: el vendedor publica sus puntos con un precio en AVAX, el contrato los guarda en custodia y el pago y los puntos se intercambian al mismo tiempo.
4. **Solo el administrador** registra comercios.
5. **Misiones y premios los define cada comercio.**

## Garantías (lo que el contrato NO permite)

- Hacer vencer los puntos.
- Quitarle puntos a un cliente (ni el comercio ni el administrador pueden).
- Que un comercio emita puntos de otro comercio.
- Canjear más puntos de los que uno tiene.

## Riesgos conocidos

- Un comercio podría registrar compras falsas. En la vida real eso se resuelve con auditoría.
- Puntos que se pueden vender podrían ser considerados un instrumento financiero (CMF, Ley Fintec en Chile).
- El comercio deja de ganar con los puntos que vencen sin usarse, porque ya no vencen.
