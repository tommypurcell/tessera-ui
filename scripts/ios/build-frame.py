"""Build the transparent iPhone frame used by the iOS cards.

Reads the Figma mockup layers from SwiftUI-Styles-Figma (read-only):
  under.png  1080x1920, background + bezel, screen box at 227,321 626x1360
  over.png   1080x1920, glass glare that sits on top of the screen
  mask.png   626x1360, the screen shape
and writes:
  public/ios/frame/iphone.png       bezel ring + glare, transparent screen hole
  public/ios/frame/iphone.webp      the same, what the pages load
  public/ios/frame/screen-mask.png  the screen shape as an alpha mask (for CSS mask-image)

Usage: python3 scripts/ios/build-frame.py "<path to build/figma-mockup>"
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / 'public' / 'ios' / 'frame'
out.mkdir(parents=True, exist_ok=True)

SCREEN_X, SCREEN_Y, SCREEN_W, SCREEN_H = 227, 321, 626, 1360
BEZEL = 20  # measured: outer rim at x=207 / y=301, screen at x=227 / y=321
CROP = (SCREEN_X - BEZEL, SCREEN_Y - BEZEL - 1, SCREEN_X + SCREEN_W + BEZEL + 1, SCREEN_Y + SCREEN_H + BEZEL + 1)

under = Image.open(src / 'under.png').convert('RGBA')
over = Image.open(src / 'over.png').convert('RGBA')
screen = Image.open(src / 'mask.png').convert('L')

# Screen shape placed on the full canvas.
screen_full = Image.new('L', under.size, 0)
screen_full.paste(screen, (SCREEN_X, SCREEN_Y))

# Outer phone shape = the screen shape grown by the bezel width (same corner curve).
outer = screen_full.point(lambda v: 255 if v > 127 else 0).filter(ImageFilter.MaxFilter(2 * BEZEL + 1))
outer = outer.filter(ImageFilter.GaussianBlur(0.8))

ring_alpha = ImageChops.subtract(outer, screen_full)
frame = under.copy()
frame.putalpha(ring_alpha)
frame.alpha_composite(over)  # glare is only inside the screen box

frame.crop(CROP).save(out / 'iphone.png', optimize=True)
# The pages use the WebP: a third of the PNG's size, same look (lossless alpha).
frame.crop(CROP).save(out / 'iphone.webp', quality=86, method=6, alpha_quality=100)

mask_rgba = Image.new('RGBA', screen.size, (0, 0, 0, 0))
mask_rgba.putalpha(screen)
mask_rgba.save(out / 'screen-mask.png', optimize=True)
print('frame', frame.crop(CROP).size, 'crop', CROP)
