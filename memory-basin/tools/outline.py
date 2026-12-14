"""Compare one held camera with hand-placed outer-rim landmarks.
Run from the root of the fork. This only tests the projected silhouette.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'skills/image-to-sculpt/scripts'))
from i2s.geom import iou
# Clockwise at 0 s, Memory Basin 1, 578 x 330 review scale.
marks=[(72,140),(78,114),(99,89),(124,69),(155,51),(194,37),
       (236,29),(287,25),(344,29),(379,35),(412,46),(448,64),(475,85),
       (493,106),(502,134),(497,170),(479,214),(458,239),(425,261),
       (389,280),(343,295),(288,301),(233,295),(183,283),(140,258),
       (105,226),(86,196),(74,164)]
for f in sys.argv[1:]:
    actual=np.array(Image.open(f).convert('L'))>2
    h,w=actual.shape
    target=Image.new('L',(w,h))
    ImageDraw.Draw(target).polygon([(round(x*w/578),round(y*h/330)) for x,y in marks],fill=1)
    ts=np.asarray(target,dtype=bool)
    print(Path(f).parent.name,'bounds',Image.fromarray(actual).getbbox(),'vs',target.getbbox(),
          'silhouette IoU',round(iou(ts,actual),3))
