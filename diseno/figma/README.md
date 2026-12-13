# Pantallas y flujos de EcoReport en Figma

| Versión | Editar | Presentar |
| --- | --- | --- |
| Celular y panel web | [EcoReport · Defensa](https://www.figma.com/design/qg2UK9hoL5fRxozU6JLpLY/EcoMapa-%E2%80%94-Segunda-entrega?node-id=83-2) | [Estudiante, perfil y administración](https://www.figma.com/proto/qg2UK9hoL5fRxozU6JLpLY/EcoMapa-%E2%80%94-Segunda-entrega?node-id=84-546&scaling=min-zoom&content-scaling=fixed&page-id=83%3A2&starting-point-node-id=84%3A546&show-proto-sidebar=1) |
| Computadora | [EcoReport · Escritorio](https://www.figma.com/design/qg2UK9hoL5fRxozU6JLpLY/EcoMapa-%E2%80%94-Segunda-entrega?node-id=91-2) | [EcoReport en computadora](https://www.figma.com/proto/qg2UK9hoL5fRxozU6JLpLY/EcoMapa-%E2%80%94-Segunda-entrega?node-id=91-553&scaling=contain&content-scaling=fixed&page-id=91%3A2&starting-point-node-id=91%3A553) |

La versión de computadora tiene nueve pantallas de 1440 × 900 px. Desde el mapa puedes abrir un punto y su trayecto, entrar a la guía o al perfil y recorrer el ingreso, el reporte y la confirmación. Para mostrar una vista completa en una ventana pequeña, usa **Ajustar al tamaño** en el menú de presentación.

## Importador para una copia

El importador crea una página **EcoReport · Defensa** con trece marcos, texto y formas editables. Incluye dos entradas de prototipo, **Flujo del estudiante** y **Administración web**, más estados de reporte, confirmación, perfil y salida. La escritura de datos se puede demostrar en la aplicación local y en Vercel.

En Figma Design de escritorio, abre el archivo de EcoMapa con permiso de edición. En el menú de plugins de desarrollo, elige **Importar plugin desde el manifiesto**, selecciona [manifest.json](manifest.json) y ejecuta **EcoReport · Pantallas para la defensa**. Luego abre **Presentar**. El importador añade su página al archivo y reconoce esa página si vuelves a ejecutarlo. [Figma, importar un plugin de desarrollo](https://help.figma.com/hc/en-us/articles/360042786733-Create-a-classic-plugin-for-development).

Para trabajar desde Figma en navegador puedes arrastrar [el SVG de referencia](EcoReport-pantallas.svg) al lienzo. La importación de un SVG transfiere la composición visual. Los vínculos entre marcos se crean con el importador de escritorio. [Figma, importar vectores](https://help.figma.com/hc/en-us/articles/360040030374-Copy-assets-between-design-tools).

El [SVG editable de escritorio](EcoReport-Escritorio.svg) se puede regenerar con `node diseno/figma/generar-escritorio.mjs` desde la raíz del repositorio. Los enlaces entre sus pantallas están guardados en la página **EcoReport · Escritorio** de Figma.
