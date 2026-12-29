# Integración de los módulos H5 y H6 sobre P4.5.4-C (rama `integracion-h5-h6`)

**Fecha:** 29/12/2026. **Base:** `main`, commit 7e68436 («Add files via upload»).

## Qué se añade
La integración es aditiva: no modifica ningún archivo de actividad existente.

- **H5 · Laboratorio 3D**
  - Archivos: `laboratorio-3d.html`, `.css` y `.mjs`, y `solidos-datos.mjs`.
  - Usa `geometria-cubo.mjs`, idéntico al de H5.
  - Plantilla `desarrollo-cubo-5cm.svg`.
  - three.js 0.183.2 autoalojado en `vendor/three/three.module.min.js` y `three.core.min.js`, con su licencia MIT en `LICENSE-three-0.183.2.txt`. No sustituye al three 0.180 empaquetado en `historia-threejs.js`.
- **H6 · «¿Cuánto grano cabe? El granero del escriba»** (Conocimiento del Medio, 4.º)
  - Archivos: `granero-ra.html`, `.css` y `.mjs`, y `granero-datos.mjs`.
  - Modelos: `modelos_glb_h6/` (tres GLB a escala 1:1).
  - Figura: `fuentes/kelly_2026_A26_psi_186_granero.png` (CC BY 4.0).
  - model-viewer 4.3.1 autoalojado en `vendor/model-viewer-4.3.1.min.js` (Apache-2.0). Solo lo usa la página nueva; las páginas existentes siguen cargándolo desde el CDN de Google, como en `main`.
- **Pruebas:** `tests/integracion_h5_h6/` (sólidos, granero, USDZ y navegador, en ambos módulos).

## Archivos existentes modificados
- `index.html`: dos bloques de enlace (laboratorio 3D y granero) antes de «Material para el profesorado».
- `control-publicacion/recursos_visuales.json`: registro de PVC-15 y PVC-16 como ACTIVA, pendientes de acta humana.
- `tests/test_control_publicacion.py`: recuento esperado del registro (14, 10, 4) → (16, 12, 4). En `tests/test_escalas.py`, imágenes 14 → 16.
- `control-publicacion/escalas_revision.json`: las dos imágenes nuevas se registran en el control métrico.
- `scripts/verificar_escalas.py`: se admite la clase `PLANTILLA_FISICA_5_CM` solo para `desarrollo-cubo-5cm.svg`. Sin este cambio, el control obligaría a clasificar como «sin escala métrica» una plantilla física de 5 cm.
- `MANIFIESTO_PUBLICACION.json`: se añaden los archivos nuevos y se actualiza la huella de los cinco archivos de control modificados.

## Incidencias previas de `main` (reconciliadas en un segundo commit)
El control propio `scripts/verificar_publicacion.py` ya daba `control_tecnico: FAIL` en `main` antes de esta integración:
- No están en el manifiesto ni en el inventario visual: `historia-coherencia.css`, `historia-fondo.css`, `taller-fondo.css`, `historia-fondo-panorama-r8.png` y `taller-fondo-color-r4.png`.
- La huella del manifiesto no coincide con `historia-geometria.html`, `historia-geometria.mjs`, `historia.html`, `index.html`, `piramides-historia.html`, `piramides-historia.mjs` y `portada-candidata.html`.

Para no dar por buenos cambios sin revisar, esta rama conserva las huellas antiguas de esos archivos. En consecuencia, la entrada de `index.html` sigue sin coincidir: su modificación se suma a la ya existente. **Actualización (29/12/2026):** se hizo después la reconciliación técnica, documentada en `reconciliacion_main_7e68436.json` y en `README.md`. Las huellas del manifiesto corresponden ahora a los bytes desplegados. Las ilustraciones de fondo quedan registradas como PVC-17 y PVC-18, pendientes de acta. Ahora `control_tecnico` da PASS, y el control documental sigue en NO_GO.

## Estado
- P5: NO_GO.
- RA física: pendiente.
- Pilotaje con alumnado: no autorizado.
