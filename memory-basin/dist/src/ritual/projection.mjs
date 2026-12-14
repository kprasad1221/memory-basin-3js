import {seat,span} from './chamber.mjs';

// The compatibility plate is wider than most displays. Crop, without
// stretching, at the same vertical angle as the hardware camera.
export const plateAspect=2.16;
export function projectBasin(plate,frame,radius){
  const [,eye,z,,pitch,fov]=seat(0,plateAspect);
  const sy=Math.sin(pitch),cy=Math.cos(pitch);
  const cameraY=(eye-.982)/span,cameraZ=z/span;
  const top=(plate.top+.5*plate.height-frame.top-.5*frame.height)/radius;
  const left=(plate.left+.5*plate.width-frame.left-.5*frame.width)/radius;
  const f=.5/radius/Math.tan(fov*Math.PI/360);
  const ex=f*plate.width/plateAspect,ey=f*plate.height;
  // Reciprocal depth keeps occlusion monotonic across the rolled lip.
  return (x,y,z,out,i=0)=>{
    const Y=y-cameraY,Z=z-cameraZ,inv=1/(sy*Y-cy*Z);
    out[i]=left+ex*x*inv;
    out[i+1]=top-ey*(cy*Y+sy*Z)*inv;
    out[i+2]=inv;
  }
}
