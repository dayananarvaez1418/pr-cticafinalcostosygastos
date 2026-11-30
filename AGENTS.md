# Control de gastos

## Propósito
Aplicación web para que estudiantes universitarios anoten sus gastos del mes y vean cuánto les queda del presupuesto mensual.

## Dónde está la información
- Contexto del producto: `docs/01-contexto.md`
- Qué construir, reglas de negocio y criterios de aceptación: `SPEC.md`

## Stack
- JavaScript (ES modules) con Vite; pruebas con Vitest y jsdom.
- Se pueden instalar frameworks o librerías si hacen falta; modificar `package.json` está permitido.

## Comandos
- Ejecutar: `npm run dev`
- Probar: `npm test`
- Compilar: `npm run build`

## Límites
- No modificar `SPEC.md`, `docs/`, `plantillas/`, `index.html` ni `vite.config.js`.
- No implementar login, backend, base de datos, conexión bancaria ni gráficas.
- No hacer `git commit` ni `git push` sin que se pida explícitamente.

## Reglas
- Leer `SPEC.md` y los criterios de aceptación relacionados antes de implementar.
- No inventar reglas de negocio fuera del `SPEC.md`; si algo es ambiguo, preguntar.
- Mantener los textos de la interfaz en español.
- Verificar en el navegador el criterio de aceptación afectado antes de darlo por terminado.

## Definición de terminado
- Los criterios de aceptación afectados se verifican manualmente en el navegador.
- `npm run build` termina sin errores.
