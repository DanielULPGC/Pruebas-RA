# Correcciones del 29-12-2026 (rama `integracion-h5-h6`, PR #5)

## 1. model-viewer autoalojado en todas las páginas activas
- `index.html`, `portada-candidata.html`, `piramides-historia.html`, `historia-geometria.html` y `diagnostico.html` cargaban model-viewer 4.3.1 desde `ajax.googleapis.com`.
- Ahora usan `vendor/model-viewer-4.3.1.min.js` (Apache-2.0; SHA-256 `283b0672…f033b`, el mismo paquete que se autoalojó en P4.4-H4).
- Motivo: sin peticiones a terceros desde páginas para alumnado menor de edad (RGPD/LOPDGDD) y funcionamiento independiente de la disponibilidad del CDN.
- El pie de `index.html` y `portada-candidata.html` dice ahora: «El visor 3D usa una biblioteca alojada en el propio sitio, sin peticiones a terceros.»
- Las copias de archivo en `PATCH/` y `design/` no se modifican: son registros históricos y ninguna página activa las enlaza.

## 2. Fondo de la sección de historia: R8 → R9
- `historia-fondo-panorama-r8.png` (PVC-17) mostraba un paisaje de pirámides con palmeras y un lago. Así reforzaba la asociación «Egipto = pirámides», ajena al contenido de la sección: los papiros griegos de matemática práctica del Egipto romano (MPER N.S. 1.1; Kelly, 2026). Además, su procedencia y su licencia no constan.
- Se sustituye por `historia-fondo-papiro-r9.svg` (PVC-19). Es una ilustración vectorial propia, sin imágenes de terceros. Representa una mesa de escriba con un papiro de geometría (una pirámide rotulada con θ y ιβ, como describe Kelly el problema 18), una pluma de caña, una paleta de tinta, modelos de cubo y cilindro, y el valle del Nilo al fondo.
- Incluye `<title>` y `<desc>`, y la escena se declara imaginada, no reconstruida.
- PVC-17 pasa a `EXCLUIDA_DEL_RECURSO`. El archivo sigue en el árbol hasta que haya una decisión de custodia, como las demás imágenes superadas.
- `historia-fondo.css?v=r9` fuerza la recarga en los navegadores.
- En `index.html` y `portada-candidata.html`, el desplegable «Sobre este paisaje», que describía las pirámides de Guiza, pasa a «Sobre esta escena» y describe la ilustración nueva.

## Sin cambios
- `taller-fondo-color-r4.png` (PVC-18) no presenta el mismo problema didáctico: muestra lupa, regla y figuras geométricas, y su pie lo declara ilustración contemporánea. Sigue pendiente documentar su procedencia y su licencia.

## Estado
- Control técnico: PASS.
- Control documental: NO_GO, porque faltan las actas humanas de PVC-15 a PVC-19 y las anteriores.
- P5: NO_GO.
