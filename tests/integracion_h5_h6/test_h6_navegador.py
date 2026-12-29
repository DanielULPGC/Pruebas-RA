"""P4.4-H6 · «El granero del escriba» en Chromium (WebGL por software, SwiftShader).
Comprueba interacción, accesibilidad automatizada (axe-core), ausencia de peticiones externas y de
almacenamiento, carga de los tres GLB y maquetación en escritorio y móvil.
Variables: CHROMIUM_PATH (opcional), AXE_JS (ruta a axe.min.js; sin ella, axe consta como NO EJECUTADO).
No acredita RA física, GPU real, lector de pantalla ni aprendizaje."""
from pathlib import Path
import functools, http.server, io, os, sys, threading
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat

import tempfile
R = Path(__file__).resolve().parents[2]; W = R; OUT = Path(tempfile.mkdtemp(prefix='capturas_h5_h6_'))
AXE = Path(os.environ['AXE_JS']).read_text() if os.environ.get('AXE_JS') else None
N = 0; FALLOS = []
def ok(nombre, cond):
    global N
    N += 1
    if not cond: FALLOS.append(nombre)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
H.extensions_map = {**H.extensions_map, '.mjs': 'text/javascript', '.glb': 'model/gltf-binary'}
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=str(W)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_port}/'
URL = base + 'granero-ra.html'
externas = []
def contexto(b, vp):
    ctx = b.new_context(viewport=vp, accept_downloads=True)
    def filtro(route): externas.append(route.request.url); route.abort()
    ctx.route(lambda u: not u.startswith(base) and not u.startswith(('data:', 'blob:')), filtro)
    return ctx
def variedad(png):
    return sum(ImageStat.Stat(Image.open(io.BytesIO(png)).convert('L')).stddev)
def esperar_modelo(pg):
    pg.wait_for_function("()=>{const v=document.getElementById('visor-granero');return v&&v.loaded===true}", timeout=30000)

EXE = os.environ.get('CHROMIUM_PATH') or None
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=EXE, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for vista, vp in [('escritorio', {'width': 1280, 'height': 900}), ('movil', {'width': 390, 'height': 844})]:
        ctx = contexto(b, vp); pg = ctx.new_page(); errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        pg.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
        peticiones = []
        pg.on('request', lambda r: peticiones.append(r.url))
        pg.goto(URL, wait_until='load')
        pg.wait_for_selector('#lista-tiempo .tarjeta')
        ok(f'[{vista}] cinco tarjetas en la línea del tiempo', pg.locator('#lista-tiempo .tarjeta').count() == 5)
        ok(f'[{vista}] sin desplazamiento horizontal', not pg.evaluate('()=>document.documentElement.scrollWidth>document.documentElement.clientWidth'))
        pg.locator('#visor-granero').scroll_into_view_if_needed(); esperar_modelo(pg); pg.wait_for_timeout(400)
        ok(f'[{vista}] modelo del codo cargado y dibujado', variedad(pg.locator('#visor-granero').screenshot()) > 6)
        pg.screenshot(path=str(OUT / f'captura_H6_{vista}.png'), full_page=True)
        if vista == 'escritorio':
            # Línea del tiempo: orden incorrecto → aviso; ordenar con botones → correcto
            pg.locator('#comprobar-orden').click()
            ok('orden inicial señalado como incompleto', 'en su sitio' in pg.locator('#resultado-orden').inner_text())
            objetivo = ['reisner', 'rhind', 'mper', 'psi', 'valeron']
            for destino, ident in enumerate(objetivo):
                while True:
                    ids = pg.eval_on_selector_all('#lista-tiempo .tarjeta', 'els=>els.map(e=>e.dataset.id)')
                    i = ids.index(ident)
                    if i == destino: break
                    pg.locator(f'#lista-tiempo [data-id="{ident}"] [data-paso="-1"]').click()
            ok('el foco sigue a la tarjeta movida', pg.evaluate("document.activeElement.closest('.tarjeta')?.dataset.id") in objetivo)
            pg.locator('#comprobar-orden').click()
            ok('orden correcto reconocido', '¡Correcto!' in pg.locator('#resultado-orden').inner_text())
            ok('primer botón «Subir» desactivado', pg.locator('#lista-tiempo .tarjeta').first.locator('[data-paso="-1"]').is_disabled())
            # Preguntas
            pg.locator('[data-pregunta="distancia"] button').click()
            ok('pregunta sin respuesta: aviso', 'Elige primero' in pg.locator('[data-pregunta="distancia"] .feedback').inner_text())
            pg.locator('[data-pregunta="distancia"] input[value="160"]').check(); pg.locator('[data-pregunta="distancia"] button').click()
            ok('distancia errónea: revisar', pg.locator('[data-pregunta="distancia"] .feedback').inner_text().startswith('Revísalo'))
            pg.locator('[data-pregunta="distancia"] input[value="1600"]').check(); pg.locator('[data-pregunta="distancia"] button').click()
            ok('distancia correcta', 'Unos 1600 años' in pg.locator('[data-pregunta="distancia"] .feedback').inner_text())
            for clave, valor in [('simultaneo', 'no'), ('tipoFuente', 'escrita'), ('paraQue', 'controlar')]:
                pg.locator(f'[data-pregunta="{clave}"] input[value="{valor}"]').check(); pg.locator(f'[data-pregunta="{clave}"] button').click()
                ok(f'pregunta {clave} correcta', pg.locator(f'[data-pregunta="{clave}"] .feedback').inner_text().startswith('Bien pensado'))
            ok('la inferencia se declara como tal', 'es una inferencia' in pg.locator('[data-pregunta="paraQue"] .feedback').inner_text())
            # Modelos
            for clave, glb in [('rhind', 'granero_cilindro_rhind41.glb'), ('colmena', 'granero_colmena_generico.glb'), ('codo', 'granero_codo_cubico.glb')]:
                pg.locator(f'[data-modelo="{clave}"]').click(); esperar_modelo(pg); pg.wait_for_timeout(300)
                ok(f'modelo {clave}: src correcto', pg.locator('#visor-granero').get_attribute('src').endswith(glb))
                ok(f'modelo {clave}: botón pulsado', pg.locator(f'[data-modelo="{clave}"]').get_attribute('aria-pressed') == 'true')
                ok(f'modelo {clave}: dibujado', variedad(pg.locator('#visor-granero').screenshot()) > 6)
                if clave == 'rhind':
                    pg.locator('#visor-granero').screenshot(path=str(OUT / 'captura_H6_granero_rhind41.png'))
                    ok('el granero se destina al patio', 'patio' in pg.locator('#lugar-modelo').inner_text())
                if clave == 'colmena':
                    pg.locator('#visor-granero').screenshot(path=str(OUT / 'captura_H6_colmena.png'))
                    ok('la colmena se declara genérica', 'No reconstruye' in pg.locator('#texto-modelo').inner_text())
            ok('RA a escala fija', pg.locator('#visor-granero').get_attribute('ar-scale') == 'fixed')
            ok('RA con los tres modos', pg.locator('#visor-granero').get_attribute('ar-modes') == 'webxr scene-viewer quick-look')
            # Estimación
            pg.locator('#columnas').fill('2'); pg.locator('#comprobar-columnas').click()
            ok('estimación errónea: pista', 'Casi' in pg.locator('#res-columnas').inner_text())
            pg.locator('#columnas').fill('4'); pg.locator('#comprobar-columnas').click()
            ok('estimación correcta (4)', pg.locator('#res-columnas').inner_text().startswith('Sí'))
            # Pasos del escriba
            items = pg.locator('#pasos li')
            ok('cuatro pasos', items.count() == 4)
            items.nth(0).locator('input').fill('7'); items.nth(0).locator('button').click()
            ok('paso erróneo señalado', 'Revisa' in items.nth(0).locator('.estado').inner_text())
            items.nth(0).locator('input').fill('abc'); items.nth(0).locator('button').click()
            ok('texto no numérico señalado', 'Escribe un número' in items.nth(0).locator('.estado').inner_text())
            for i, v in enumerate(['8', '64', '640', '960']):
                items.nth(i).locator('input').fill(v); items.nth(i).locator('button').click()
            ok('cálculo completo reconocido', '640 codos cúbicos' in pg.locator('#res-pasos').inner_text())
            # Cuaderno: descarga local y contenido
            pg.locator('#otra-fuente').fill('Pinturas de tumbas'); pg.locator('#aprendido').fill('Que se guardaba grano')
            with pg.expect_download() as d:
                pg.locator('#descargar').click()
            txt = Path(d.value.path()).read_text('utf8')
            ok('cuaderno descargado con respuestas', 'Pinturas de tumbas' in txt and 'Orden de las fuentes: correcto' in txt and 'Cálculo p4: correcto' in txt)
            ok('nombre del archivo', d.value.suggested_filename == 'cuaderno-granero.txt')
            pg.locator('#mostrar-texto').click()
            ok('texto para copiar visible', pg.locator('#texto-copiable').is_visible() and 'Que se guardaba grano' in pg.locator('#texto-copiable').input_value())
            pg.locator('#borrar').click()
            ok('notas borradas', pg.locator('#aprendido').input_value() == '' and not pg.locator('#copia-panel').is_visible())
            ok('sin almacenamiento local', pg.evaluate('()=>localStorage.length===0 && sessionStorage.length===0'))
            pg.screenshot(path=str(OUT / 'captura_H6_final_escritorio.png'), full_page=True)
            # Navegación por teclado: el primer Tab lleva al enlace de salto
            pg.goto(URL, wait_until='load'); pg.keyboard.press('Tab')
            ok('enlace de salto alcanzable con teclado', pg.evaluate("document.activeElement.className") == 'skip')
        if AXE:
            pg.goto(URL, wait_until='load'); pg.wait_for_selector('#lista-tiempo .tarjeta')
            pg.add_script_tag(content=AXE)
            res = pg.evaluate("async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}});return r.violations.map(v=>v.id+':'+v.nodes.length)}")
            ok(f'[{vista}] axe-core sin infracciones WCAG 2.1 AA ni de buenas prácticas ({res})', res == [])
        ok(f'[{vista}] sin errores de consola ni de página ({errores[:3]})', not errores)
        ok(f'[{vista}] todas las peticiones al propio origen', all(u.startswith(base) or u.startswith(('data:', 'blob:')) for u in peticiones))
        ctx.close()
    b.close()
ok('ninguna petición externa bloqueada', not externas)
print(f'H6_NAVEGADOR {N - len(FALLOS)} / {N}', 'PASS' if not FALLOS else 'FAIL', '· axe-core:', 'EJECUTADO' if AXE else 'NO EJECUTADO')
for x in FALLOS: print('FALLA:', x)
srv.shutdown()
sys.exit(bool(FALLOS))
