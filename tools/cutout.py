"""Cut out Gemini images: remove background, trim, resize, save WebP with alpha.
Usage: .venv/Scripts/python tools/cutout.py art/raw/hero.png web/public/hero.webp 1400 [model]
"""
import sys
from PIL import Image
from rembg import new_session, remove

src, dst, max_h = sys.argv[1], sys.argv[2], int(sys.argv[3])
model = sys.argv[4] if len(sys.argv) > 4 else "isnet-general-use"  # try birefnet-general-lite for white-on-grey objects
img = remove(Image.open(src).convert("RGB"), session=new_session(model), post_process_mask=True)
img = img.crop(img.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox())
if img.height > max_h:
    img = img.resize((round(img.width * max_h / img.height), max_h), Image.LANCZOS)
img.save(dst, "WEBP", quality=88, method=6)
print(dst, img.size)
