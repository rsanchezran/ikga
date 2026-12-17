import os
import shutil
import re
import sys

sys.path.insert(0, '.venv/lib/python3.14/site-packages')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings.local')
import django
django.setup()
from django.template.loader import render_to_string

dest_dir = '/Users/rsanchez/Developer/ikgahtml'
os.makedirs(dest_dir, exist_ok=True)
os.makedirs(os.path.join(dest_dir, 'css'), exist_ok=True)
os.makedirs(os.path.join(dest_dir, 'js'), exist_ok=True)
os.makedirs(os.path.join(dest_dir, 'images'), exist_ok=True)

# 1. Copy images
src_images = 'ikga/static/images'
dest_images = os.path.join(dest_dir, 'images')
for f in os.listdir(src_images):
    src_f = os.path.join(src_images, f)
    if os.path.isfile(src_f):
        shutil.copy2(src_f, os.path.join(dest_images, f))
    elif os.path.isdir(src_f):
        shutil.copytree(src_f, os.path.join(dest_images, f), dirs_exist_ok=True)
print('Images copied.')

# 2. Copy css & js
shutil.copy2('ikga/static/css/project.css', os.path.join(dest_dir, 'css', 'project.css'))
shutil.copy2('ikga/static/js/project.js', os.path.join(dest_dir, 'js', 'project.js'))
print('CSS and JS copied.')

# 3. Export HTML pages
pages = [
    ('pages/home.html', 'index.html', ''),
    ('pages/historia.html', 'historia.html', 'historia/'),
    ('pages/direccion_internacional.html', 'direccion-internacional.html', 'direccion-internacional/'),
    ('pages/integrantes.html', 'integrantes.html', 'integrantes/'),
    ('pages/didactico.html', 'didactico.html', 'didactico/'),
    ('pages/resultados.html', 'resultados.html', 'resultados/'),
    ('pages/contacto.html', 'contacto.html', 'contacto/'),
]

for tmpl, out_name, _ in pages:
    html = render_to_string(tmpl, {})
    
    # Adjust static paths
    html = html.replace('/static/images/', 'images/')
    html = html.replace('/static/css/', 'css/')
    html = html.replace('/static/js/', 'js/')

    # Adjust navigation links to relative .html files
    html = html.replace('href="/"', 'href="index.html"')
    html = html.replace('href="/historia/"', 'href="historia.html"')
    html = html.replace('href="/direccion-internacional/"', 'href="direccion-internacional.html"')
    html = html.replace('href="/integrantes/"', 'href="integrantes.html"')
    html = html.replace('href="/didactico/"', 'href="didactico.html"')
    html = html.replace('href="/resultados-interamericano-2026/"', 'href="resultados.html"')
    html = html.replace('href="/resultados/"', 'href="resultados.html"')
    html = html.replace('href="/contacto/"', 'href="contacto.html"')

    # Save to root as filename.html
    out_path = os.path.join(dest_dir, out_name)
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'Wrote {out_path} ({len(html)} chars)')

print('Static export completed successfully!')
