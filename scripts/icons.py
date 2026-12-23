from PIL import Image, ImageDraw
for size in (192,512):
    image=Image.new('RGB',(1000,1000),'#fafaf9')
    pen=ImageDraw.Draw(image)
    pen.ellipse((140,140,860,860),fill='#202020')
    pen.line((600,60,210,940),fill='#fafaf9',width=80)
    image.resize((size,size),Image.Resampling.LANCZOS).save(f'public/{size}.png')
