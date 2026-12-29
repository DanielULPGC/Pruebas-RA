"""P4.4-H5 · Laboratorio 3D en Chromium: con WebGL (SwiftShader) y sin WebGL (alternativa textual).
Variables: CHROMIUM_PATH (opcional), AXE_JS (ruta a axe.min.js; sin ella, axe consta como NO EJECUTADO).
No acredita GPU real, tabletas del centro, lector de pantalla ni aprendizaje."""
from pathlib import Path
import functools, http.server, io, os, sys, threading
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat, ImageChops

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
URL = base + 'laboratorio-3d.html'
externas = []
def contexto(b, vp):
    ctx = b.new_context(viewport=vp)
    def filtro(route): externas.append(route.request.url); route.abort()
    ctx.route(lambda u: not u.startswith(base) and not u.startswith(('data:', 'blob:')), filtro)
    return ctx
def variedad(png):  # un lienzo vacío tiene desviación casi nula
    return sum(ImageStat.Stat(Image.open(io.BytesIO(png)).convert('L')).stddev)

EXE = os.environ.get('CHROMIUM_PATH') or None
with sync_playwright() as pw:
    # 1 · con WebGL
    b = pw.chromium.launch(executable_path=EXE, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for vista, vp in [('escritorio', {'width': 1280, 'height': 900}), ('movil', {'width': 390, 'height': 844})]:
        ctx = contexto(b, vp); pg = ctx.new_page(); errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        pg.on('console', lambda m: errores.append(m.text) if m.type == 'error' else None)
        pg.goto(URL, wait_until='load'); pg.wait_for_function("()=>document.documentElement.dataset.listo==='si'", timeout=30000)
        ok(f'[{vista}] WebGL activo', pg.evaluate("document.documentElement.dataset.webgl") == 'si')
        ok(f'[{vista}] aviso sin WebGL oculto', not pg.locator('#aviso-webgl').is_visible())
        for c in ['elementos', 'plegado', 'alturas']:
            lz = pg.locator(f'#lienzo-{c}'); lz.scroll_into_view_if_needed(); pg.wait_for_timeout(250)
            ok(f'[{vista}] lienzo {c} dibujado (no vacío)', variedad(lz.screenshot()) > 8)
        ok(f'[{vista}] sin desplazamiento horizontal', not pg.evaluate('()=>document.documentElement.scrollWidth>document.documentElement.clientWidth'))
        if vista == 'escritorio':
            # aviso de elemento oculto: la cara 1 del cubo es la base, invisible desde arriba con caras opacas
            ok('aviso de elemento oculto', 'parte de atrás' in pg.locator('#aviso-oculto').inner_text())
            pg.locator('#transparente').check(); pg.wait_for_timeout(100)
            ok('aviso desaparece con transparencia', pg.locator('#aviso-oculto').inner_text() == '')
            pg.locator('#transparente').uncheck()
            # predicción y recorrido
            pg.locator('[data-modo=arista]').click()
            ok('total oculto antes de comprobar', ' de 12' not in pg.locator('#descripcion-elemento').inner_text())
            pg.locator('#prediccion').fill('8'); pg.locator('#comprobar-prediccion').click()
            ok('predicción errónea: retroalimentación', 'Tiene 12 aristas' in pg.locator('#feedback-prediccion').inner_text())
            ok('total visible tras comprobar', 'Arista 1 de 12' in pg.locator('#descripcion-elemento').inner_text())
            antes = pg.locator('#lienzo-elementos').screenshot()
            for _ in range(11): pg.locator('#siguiente').click()
            ok('recorrido completo de aristas', 'Has recorrido las 12 aristas' in pg.locator('#progreso').inner_text())
            ok('resaltado cambia el dibujo', ImageChops.difference(Image.open(io.BytesIO(antes)), Image.open(io.BytesIO(pg.locator('#lienzo-elementos').screenshot()))).getbbox() is not None)
            pg.locator('#lienzo-elementos').focus(); a = pg.locator('#lienzo-elementos').screenshot(); pg.keyboard.press('ArrowLeft'); pg.wait_for_timeout(100)
            ok('teclado gira la vista', ImageChops.difference(Image.open(io.BytesIO(a)), Image.open(io.BytesIO(pg.locator('#lienzo-elementos').screenshot()))).getbbox() is not None)
            pg.locator('[data-solido=piramide_triangular]').click()
            ok('pirámide triangular: Euler 4 − 6 + 4 = 2', '4 − 6 + 4 = 2' in pg.locator('#euler').text_content())
            ok('aria-pressed del sólido', pg.locator('[data-solido=piramide_triangular]').get_attribute('aria-pressed') == 'true')
            pg.locator('[data-modo=vertice]').click(); pg.locator('#prediccion').fill('4'); pg.locator('#comprobar-prediccion').click()
            ok('predicción correcta', 'Correcto' in pg.locator('#feedback-prediccion').inner_text())
            pg.locator('#transparente').check(); pg.locator('[data-solido=cubo]').click(); pg.wait_for_timeout(150)
            pg.locator('#lienzo-elementos').screenshot(path=str(OUT / 'h5_elementos.png'))
            # plegado
            pg.locator('[data-plegar="100"]').click(); pg.wait_for_function("()=>document.querySelector('#control-plegado').value==='100'", timeout=5000)
            ok('plegado completo', 'Cubo cerrado' in pg.locator('#descripcion-plegado').inner_text() and 'Cubo cerrado' in pg.locator('#lienzo-plegado').get_attribute('aria-label'))
            pg.locator('#lienzo-plegado').screenshot(path=str(OUT / 'h5_plegado_100.png'))
            pg.locator('#control-plegado').fill('50'); pg.wait_for_timeout(100)
            ok('deslizador de plegado', '50 %' in pg.locator('#valor-plegado').inner_text())
            # alturas
            ok('longitudes mostradas', pg.locator('#long-arista').inner_text() == '≈ 10,9 cm' and pg.locator('#long-cara').inner_text() == '≈ 10,4 cm')
            pg.locator('input[name=orden][value=b]').check(); pg.locator('#comprobar-orden').click()
            ok('reto: respuesta errónea', 'Activa los tres segmentos' in pg.locator('#feedback-orden').inner_text())
            pg.locator('input[name=orden][value=a]').check(); pg.locator('#comprobar-orden').click()
            ok('reto: respuesta correcta', 'Correcto: 10 cm < 10,4 cm < 10,9 cm' in pg.locator('#feedback-orden').inner_text())
            pg.locator('#ver-arista').check(); pg.locator('#ver-cara').check()
            ok('descripción accesible de segmentos', 'altura perpendicular, arista lateral, altura de una cara' in pg.locator('#lienzo-alturas').get_attribute('aria-label'))
            pg.locator('#lienzo-alturas').screenshot(path=str(OUT / 'h5_alturas.png'))
            if AXE:
                pg.add_script_tag(content=AXE)
                v = pg.evaluate("""async()=>(await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice']}})).violations.map(x=>x.id+'('+x.nodes.length+')')""")
                ok(f'axe-core sin infracciones ({", ".join(v)})', not v)
        pg.screenshot(path=str(OUT / f'h5_laboratorio_{vista}.png'), full_page=True)
        ok(f'[{vista}] sin errores en consola', not errores)
        ctx.close()
    b.close()
    # 2 · sin WebGL: la actividad debe seguir siendo utilizable
    b = pw.chromium.launch(executable_path=EXE, args=['--no-sandbox', '--disable-webgl', '--disable-3d-apis', '--disable-gpu'])
    ctx = contexto(b, {'width': 1280, 'height': 900}); pg = ctx.new_page(); errores = []
    pg.on('pageerror', lambda e: errores.append(str(e)))
    pg.goto(URL, wait_until='load'); pg.wait_for_function("()=>document.documentElement.dataset.listo==='si'", timeout=30000)
    ok('sin WebGL: detectado', pg.evaluate("document.documentElement.dataset.webgl") == 'no')
    ok('sin WebGL: aviso visible', pg.locator('#aviso-webgl').is_visible())
    ok('sin WebGL: lienzos ocultos', not pg.locator('#lienzo-elementos').is_visible())
    ok('sin WebGL: sin ayudas de giro ni opciones de dibujo', not pg.locator('#ayuda-giro').is_visible() and not pg.locator('#transparente').is_visible())
    pg.locator('[data-modo=cara]').click(); pg.locator('#siguiente').click()
    ok('sin WebGL: descripciones operativas', pg.locator('#descripcion-elemento').inner_text().startswith('Cara 2'))
    pg.locator('[data-plegar="100"]').click()
    ok('sin WebGL: plegado descrito', 'Cubo cerrado' in pg.locator('#descripcion-plegado').inner_text())
    pg.locator('input[name=orden][value=a]').check(); pg.locator('#comprobar-orden').click()
    ok('sin WebGL: reto operativo', 'Correcto' in pg.locator('#feedback-orden').inner_text())
    ok('sin WebGL: sin errores JS', not errores)
    pg.screenshot(path=str(OUT / 'h5_laboratorio_sin_webgl.png'), full_page=True)
    b.close()
srv.shutdown()
ok('ninguna petición a servidores de terceros', not externas)
print(f'H5_NAVEGADOR {N - len(FALLOS)} / {N}', 'PASS' if not FALLOS else 'FAIL', '· axe-core:', 'EJECUTADO' if AXE else 'NO EJECUTADO')
for x in FALLOS: print('FALLA:', x)
sys.exit(bool(FALLOS))
