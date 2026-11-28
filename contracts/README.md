# LoyaltyChain: contrato

Smart contract de LoyaltyChain (Solidity 0.8.39, Hardhat 3 con viem, OpenZeppelin 5.6).

| Archivo | Qué es |
| --- | --- |
| `contracts/LoyaltyChain.sol` | El contrato |
| `contracts/LoyaltyChain.t.sol` | Pruebas de cada regla de negocio (Solidity) |
| `test/LoyaltyChain.ts` | Prueba de la demo completa (TypeScript + viem) |
| `ignition/modules/LoyaltyChain.ts` | Módulo de despliegue |

```bash
npm install
npx hardhat test                               # corre todas las pruebas
npx hardhat keystore set FUJI_PRIVATE_KEY      # guarda la clave cifrada (nunca en archivos)
npm run deploy:fuji                            # despliega en Avalanche Fuji (43113)
```

Ver el [README principal](../README.md) para la descripción del proyecto.
