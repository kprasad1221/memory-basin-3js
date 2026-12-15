"""Render the exact geometry and material programs exported by frame.mjs on EGL.
Requires Python with moderngl, numpy, Pillow. Run at the root of this checkout.
"""
import json,sys,os,re,math
from pathlib import Path
import numpy as np
import moderngl as m
from PIL import Image
directory=Path(sys.argv[1])
ctx=m.create_standalone_context(backend='egl') if sys.platform.startswith('linux') else m.create_standalone_context()
ctx.enable(m.DEPTH_TEST|m.PROGRAM_POINT_SIZE)
ctx.depth_func='<='
data=open(directory/'data','rb')
def read(b):
    data.seek(b[0]);return data.read(b[1])
progs={};buffers={};images={}
def buffer(b):
    key=b[0]
    if key not in buffers: buffers[key]=ctx.buffer(read(b))
    return buffers[key]
def program(d):
    key=d['vert'],d['frag']
    if key not in progs:
        head='#version 330\nuniform mat4 modelViewMatrix,projectionMatrix;uniform vec3 cameraPosition;\n#define texture2D texture\n'
        v=head+'in vec3 position,normal;in vec2 uv;\n'+key[0].replace('attribute ','in ').replace('varying ','out ')
        f=head+'out vec4 frag;\n'+key[1].replace('varying ','in ').replace('gl_FragColor','frag').replace('gl_PointCoord','vec2(gl_PointCoord.x,1.-gl_PointCoord.y)')
        progs[key]=ctx.program(vertex_shader=v,fragment_shader=f)
    return progs[key]
def texture(x,mirror):
    if x=='M': return mirror
    if type(x)==str:
        if x not in images:
            img=Image.open('dist/assets/'+x+'.webp').convert('RGBA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            tex=ctx.texture(img.size,4,img.tobytes());tex.repeat_x=tex.repeat_y=False
            images[x]=tex
        return images[x]
    info=x['data'];key=info[0]
    if key not in images:
        tex=ctx.texture((x['width'],x['height']),4,read(info),dtype='f'+str(info[2]));tex.repeat_x=tex.repeat_y=False
        images[key]=tex
    return images[key]
def draw(d,mirror):
    p=program(d);args=[]
    for k,(n,b) in d['attrs'].items():
        if k in p:args.append((buffer(b),str(n)+'f',k))
    ix=d['ix'];v=ctx.vertex_array(p,args,buffer(ix) if ix else None,index_element_size=ix[2] if ix else 4)
    for k,x in d['values'].items():
        if k in p:p[k].write(np.array(x,dtype='f4').tobytes())
    unit=0
    for k,x in d['tex'].items():
        if k in p:
            p[k].value=unit;texture(x,mirror).use(location=unit);unit+=1
    ctx.fbo.depth_mask=d['write']
    if d['blend']:
        ctx.enable(m.BLEND)
        ctx.blend_func={'add':(m.ONE,m.ONE),'alpha':(m.SRC_ALPHA,m.ONE_MINUS_SRC_ALPHA),'screen':(m.ONE_MINUS_DST_COLOR,m.ONE)}[d['blend']]
    else: ctx.disable(m.BLEND)
    v.render(mode=m.POINTS if d['points'] else m.TRIANGLES,vertices=d['count']);v.release()
    ctx.fbo.depth_mask=True
for index,frame in enumerate(json.load(open(directory/'scene.json'))):
    w,h=frame['width'],frame['height'];ratio=frame['ratio']
    if index==0:
        mr=(round(w*ratio),round(h*ratio))
        mirror=ctx.texture(mr,4);mirror.repeat_x=mirror.repeat_y=False
        fbs=[ctx.framebuffer([mirror],ctx.depth_renderbuffer(mr)),ctx.simple_framebuffer((w,h),components=4,samples=4)]
        flat=ctx.simple_framebuffer((w,h),components=4)
    for fb,objects in zip(fbs,frame['passes']):
        fb.use();fb.clear()
        for d in objects:draw(d,mirror)
    ctx.copy_framebuffer(flat,fb)
    img=Image.frombytes('RGB',(w,h),flat.read()).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    img.save(directory/f'{index:04}.png')
    # Reuse the opaque geometry as a stencil for the software windows.
    # Projected jellyfish pass behind each column, string and moulding.
    if '--windows' in sys.argv:
        fb.use();fb.clear(1,1,1,1)
        for d in objects:
            if d['blend'] or d['name']=='Beyond the arcade':continue
            frag='void main(){gl_FragColor=vec4(0.);}'
            if d['name']=='Sun vault and playable glass':
                frag='varying vec3 vP;void main(){if(length(vP.xz)>11.22)discard;gl_FragColor=vec4(0.);}'
            draw(dict(d,frag=frag),mirror)
        ctx.copy_framebuffer(flat,fb)
        stencil=Image.frombytes('RGB',(w,h),flat.read()).getchannel('R').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        mask=Image.new('LA',(w,h),0)
        mask.putalpha(stencil);mask.save(directory/'windows.png')
    if index and index%7==0:
        for k,b in buffers.items():b.release()
        for k,b in images.items():b.release()
        images.clear();buffers.clear()
