# 📊 Panel de ventas

Demo de un **cuadro de mando de ventas** con filtros, indicadores clave y gráficos, hecho a medida y sin librerías de gráficos.

**👉 Demo en directo:** https://ernestobalmaseda95-star.github.io/panel-ventas/

## Qué hace

- **KPIs:** facturación, unidades, ticket medio y variación del último mes.
- **Gráficos:** evolución mensual (barras), reparto por canal (donut) y ranking por producto y región.
- **Filtros** por región, canal y rango de meses; todo se recalcula al momento.
- **Carga de un CSV propio** (columnas `fecha;region;producto;canal;unidades;importe`) para ver tus datos sin instalar nada.

## Tecnología

- React 19 + Vite
- Gráficos en SVG dibujados a mano (ligeros y adaptables a móvil y modo oscuro)
- Datos de ejemplo generados con semilla fija. En un proyecto real se conecta a la base de datos (PostgreSQL, MySQL) o a Excel / Google Sheets.

## Probarlo en local

```bash
npm install
npm run dev
```
