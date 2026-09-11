from PIL import Image

img = Image.open('public/logo.png').convert('RGBA')
px = img.load()
w, h = img.size
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if r > 235 and g > 235 and b > 235:
            px[x, y] = (r, g, b, 0)
        elif r > 200 and g > 200 and b > 200:
            m = min(r, g, b)
            px[x, y] = (r, g, b, int(255 * (235 - m) / 35))
img.save('public/logo.png')
print('done', img.size)
