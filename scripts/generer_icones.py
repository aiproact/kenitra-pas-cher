#!/usr/bin/env python3
"""Génère les icônes de l'application (192, 512, maskable, apple-touch, logo-nav) à partir du logo du client.
Usage : python scripts/generer_icones.py logo.png [--bg "#fbf6ea"] [--nav x,y,largeur,hauteur] [--placeholder]
 --bg   couleur de fond (par défaut : couleur du coin du logo)
 --nav  zone carrée du logo à utiliser pour le petit logo de la barre de menu
Prérequis : pip install pillow
"""
import sys, argparse, pathlib
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument("logo", nargs="?"); ap.add_argument("--bg"); ap.add_argument("--nav"); ap.add_argument("--placeholder", action="store_true")
a = ap.parse_args()
out = pathlib.Path(__file__).resolve().parent.parent / "assets" / "icons"; out.mkdir(parents=True, exist_ok=True)

if a.placeholder or not a.logo:
    logo = Image.new("RGB", (512, 512), "#ff6a3d"); d = ImageDraw.Draw(logo)
    d.rounded_rectangle((150, 190, 362, 400), 28, fill="white"); d.arc((190, 110, 322, 260), 180, 360, fill="white", width=22)
else:
    logo = Image.open(a.logo).convert("RGBA")
bg = a.bg or "#%02x%02x%02x" % logo.convert("RGB").getpixel((4, 4))

def on_bg(size, scale):
    im = Image.new("RGB", (size, size), bg); l = logo.copy(); l.thumbnail((int(size * scale),) * 2, Image.LANCZOS)
    im.paste(l, ((size - l.width) // 2, (size - l.height) // 2), l if l.mode == "RGBA" else None); return im

on_bg(192, .92).save(out / "icon-192.png"); on_bg(512, .92).save(out / "icon-512.png")
on_bg(512, .66).save(out / "icon-maskable-512.png"); on_bg(180, .92).save(out / "apple-touch-icon.png")
if a.nav:
    x, y, w, h = map(int, a.nav.split(",")); logo.crop((x, y, x + w, y + h)).convert("RGB").resize((96, 96), Image.LANCZOS).save(out / "logo-nav.png")
else:
    on_bg(96, .92).save(out / "logo-nav.png")
print("Icônes créées dans", out, "| fond", bg)
