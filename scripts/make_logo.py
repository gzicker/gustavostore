"""Draws the Gustavo Store logo files in public/. Text is outlined, so no font is needed at runtime."""
from fontTools.ttLib import TTCollection
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from pathlib import Path
OUT=Path(__file__).parent.parent/"public"
font=next(f for f in TTCollection("/System/Library/Fonts/Avenir Next.ttc").fonts if f["name"].getDebugName(4)=="Avenir Next Bold")
gs,cm,upm=font.getGlyphSet(),font.getBestCmap(),font["head"].unitsPerEm
def text(s,x,y,size,track=0):
    k=size/upm; out=[]
    for ch in s:
        g=cm[ord(ch)]; p=SVGPathPen(gs,ntos=lambda v:f"{v:.2f}".rstrip("0").rstrip(".")); gs[g].draw(TransformPen(p,(k,0,0,-k,x,y))); out.append(p.getCommands()); x+=gs[g].width*k+track
    return "".join(out),x
# Mark: four blocks, one per department color (fashion, home, grocery, business).
def mark(x,y,s,c):
    h=s/2; r=s*.5; g=s*.045; a=h-g/2
    q=lambda d,f:f'<path fill="{f}" d="{d}"/>'
    X,Y=x,y
    return (q(f"M{X+a} {Y}v{a}h-{a}a{a} {a} 0 0 1 {a} -{a}z",c[0])+q(f"M{X+h+g/2} {Y}a{a} {a} 0 0 1 {a} {a}h-{a}z",c[1])
      +q(f"M{X} {Y+h+g/2}h{a}v{a}a{a} {a} 0 0 1 -{a} -{a}z",c[2])+q(f"M{X+h+g/2} {Y+h+g/2}h{a}v{a}h-{a}z",c[3]))
C=["#E4572E","#F2B134","#2E8B57","#2B59C3"]
def save(n,ink):
    t,w=text("gustavo store",48,29,27,-.5)
    (OUT/n).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w+1:.0f} 40" role="img" aria-label="Gustavo Store">{mark(0,2,36,C)}<path fill="{ink}" d="{t}"/></svg>')
save("logo.svg","#17191F"); save("logo-light.svg","#FFFFFF")
(OUT/"favicon.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">{mark(2,2,36,C)}</svg>')
