// How water looks on every planet: flat facets that tilt with the waves, the sky in them, sparks of sun or moon, and a soft web of light.
import ERIS from './eris.js';
import { mirror } from './daylight.js';
import { WEB } from './dive.js';

// Goes into a fragment shader that has uTime. web(position, time) is the web of light, 0 to 1. shine(colour, place, distance, calm) lays the sky and the sun
// over the water's own colour, which should already be tinted by the time of day. calm: 0 for open sea, 1 for a sheltered pool.
export const WATER = `${WEB}uniform vec3 uTop,uLow,uLit,uSunAt;
  vec2 swell(vec2 p){vec2 s=cos(dot(p,vec2(.9,.42))*1.3+uTime*1.05)*vec2(.9,.42);s+=cos(dot(p,vec2(-.5,.9))*2.3-uTime*1.4+s.x)*vec2(-.5,.9)*.7;s+=cos(dot(p,vec2(.72,-.7))*4.1+uTime*1.9+s.y*1.5)*vec2(.72,-.7)*.5;return s;}
  vec3 shine(vec3 c,vec3 w,float fd,float calm){
    vec2 p=w.xz*mix(.8,1.25,calm)+vec2(uTime*.12,uTime*.07),q=floor(p),f=fract(p);vec2 mid=q+(f.x>f.y?vec2(.667,.333):vec2(.333,.667));       // one tilt for each triangle
    float near=smoothstep(55.,8.,fd);vec2 s=mix(swell(w.xz*.45)*.6,swell(mid),near*.75)*mix(.085,.05,calm);
    vec3 v=normalize(cameraPosition-w),n=normalize(vec3(-s.x,1.,-s.y)),r=reflect(-v,n);r.y=abs(r.y);
    float face=1.-max(dot(n,v),0.);face*=face;float k=.04+.4*face*face;                                     // seen flat on it is clear, along the surface it is a mirror
    c*=1.+(s.x+s.y)*1.5*near;c=mix(c,mix(uLow,uTop,smoothstep(-.12,.4,r.y)),k);
    vec3 fine=normalize(vec3(-s.x*1.4+cos(w.x*7.+uTime*2.3+w.z*3.)*.1,1.,-s.y*1.4+cos(w.z*8.-uTime*2.7+w.x*2.)*.1));float sun=max(dot(reflect(-v,fine),uSunAt),0.);sun*=sun;sun*=sun;sun*=sun;
    return c+uLit*(sun*sun*sun*.1+smoothstep(.72,.93,sun*sun)*.9);
  }`;
export const waterUniforms = { ...mirror, uSunAt: ERIS.uniforms.uSunAt };
