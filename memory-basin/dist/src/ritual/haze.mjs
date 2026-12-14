// Analytic heightFog from gokayfem/shader-skills 6b5b79a, glsl/volume.glsl.
// MIT, see vendor/LICENSE-gokayfem.txt. The pendant shaft is local to this room.
export const haze=`
/// Analytic height fog for density a * exp(-b * y) along the ray segment [0, t]. Thick near the ground, thin above.
/// Returns the fog amount in [0,1].
/// @use valley mist, ground fog, layered haze in landscapes
/// @see https://iquilezles.org/articles/fog/
float heightFog(vec3 ro, vec3 rd, float t, float a, float b) {
    if (a <= 0.0 || t <= 0.0) return 0.0;
    // Integrate from the denser end so the exponential in the ratio never grows.
    float rise = t * rd.y * b;
    float x = abs(rise);
    float mean = x < 0.01 ? 1.0 - x * (0.5 - x / 6.0) : (1.0 - exp(-x)) / x;
    float peak = a * exp(-ro.y * b - min(rise, 0.0));
    return 1.0 - exp(-peak * t * mean);
}
float passing(float z){
  return .88*bell(z/.105)+.46*smoothstep(-.12,0.,z)*(1.-smoothstep(0.,.41,z));
}
float lightTrail(float z,float base){
  return passing(z)+base*smoothstep(-.15,.04,z);
}
// Intersect the view segment with the area under the lantern. The falloff
// widens toward the surface and ends at the first visible solid.
vec3 air(vec3 c,vec3 p){
  vec3 ro=cameraPosition;
  vec3 diff=p-ro;
  float dist=max(.01,length(diff));
  vec3 ray=diff/dist;
  float depth=min(dist,20.);
  if(ro.y<0.)return c;
  float h=heightFog(ro,ray,depth,.055,.68);
  float k=uRise.z*.64+uCrown.y+uVoice.z*.32;
  vec3 veil=vec3(.128,.25,.354)+ice*(.076*k+.074*uRise.x);
  c=mix(c,veil,h*.84);
  float t=clamp(-dot(ro.xz,ray.xz)/max(.0001,dot(ray.xz,ray.xz)),0.,depth);
  vec3 f=ro+t*ray;
  float width=1.74-.206*clamp(f.y,0.,6.);
  float norm=length(f.xz)/width;
  float clip=smoothstep(-.16,1.54,f.y)*(1.-smoothstep(5.96,6.49,f.y))*smoothstep(0.,1.,t);
  float shafts=.5+.5*noise2(5.4*f.xz/width+vec2(.035*uTime,.1*f.y));
  float body=.46*bell(.55*norm)+.65*bell(norm*1.8);
  vec3 source=mix(vec3(.72,.81,.87),vec3(.38,.86,1.),.67*k)+honey*.29*uRise.y;
  c+=source*clip*body*(.74+.36*shafts)*(.107+.14*k+.042*uRise.x);
  return c;
}
`;
