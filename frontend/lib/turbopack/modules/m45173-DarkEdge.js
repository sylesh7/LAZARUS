// Original Turbopack module 45173
export default e=>{"use strict";var t=e.i(43476),r=e.i(71645),n=e.i(60476),o=e.i(94709),i=e.i(29044),a=e.i(637),s=e.i(65577);let l=[{amp:.07,freq:9,drift:9,speed:.55},{amp:.035,freq:23,drift:-6,speed:-.85}],u=.06,c=.12,d=.6,f=.72,g=.24,p=.26,h=.45,m=2,b=3,v=.8,w=.55,y=.12,x=[[0,1],[.5,.24],[.75,.08],[1,0]],k={...a.I,prepareMargin:"50% 0px"},M=s.u;var $=e.i(26203);let C=l.map(e=>`${(0,$.f)(e.amp)} * sin(u * ${(0,$.f)(e.freq)} + uQ * ${(0,$.f)(e.drift)} + uTime * ${(0,$.f)(e.speed)})`).join(" + "),P=x.slice(1).map(([e,t],r)=>{let[n,o]=x[r];return`if (d < ${(0,$.f)(e)}) return mix(${(0,$.f)(o)}, ${(0,$.f)(t)}, (d - ${(0,$.f)(n)}) / ${(0,$.f)(e-n)});`}).join("\n  "),_=`#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec2 uSize;
uniform vec2 uOffset;
uniform float uScale;
uniform float uPitch;
uniform float uSide;
uniform float uFront;
uniform float uQ;
uniform float uTime;
uniform float uMotion;
uniform vec3 uDark;
uniform vec4 uGrid;
uniform vec4 uGlowDot;
uniform vec3 uAccent;
uniform vec3 uCool;
uniform vec3 uPointer;
uniform float uReach;
out vec4 outColor;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float glowMask(float d) {
  ${P}
  return 0.0;
}

float disc(float d, float r, float aa) {
  return smoothstep(r + aa, r - aa, d);
}

void main() {
  vec2 css = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uScale;
  vec2 page = css + uOffset;
  vec2 cell = floor(page / uPitch);
  float d = length(fract(page / uPitch) - 0.5) * uPitch;
  vec2 centre = (cell + 0.5) * uPitch - uOffset;
  float aa = 0.75 / uScale;

  float u = centre.x / uSize.x;
  float y = centre.y / uSize.y;
  float k = uSide > 0.0 ? y : 1.0 - y;
  float edge = uFront + ${C};
  float v = clamp((k - edge) / ${(0,$.f)(.35)} + (hash(cell) - 0.5) * ${(0,$.f)(.08)}, 0.0, 1.0);

  vec4 c = vec4(0.0);
  if (v >= ${(0,$.f)(.97)}) {
    vec3 rgb = mix(uDark, uGrid.rgb, uGrid.a * (1.0 - smoothstep(0.75, 1.0, d)));
    float g = glowMask(length(centre - uPointer.xy) / uReach) * uPointer.z;
    rgb = mix(rgb, uGlowDot.rgb, uGlowDot.a * g * (1.0 - smoothstep(0.75, 1.25, d)));
    c = vec4(rgb, 1.0);
  } else if (v > ${(0,$.f)(.03)}) {
    if (v < ${(0,$.f)(.18)} && hash(cell.yx + 3.0) > ${(0,$.f)(1-.32)}) {
      float h = hash(cell + vec2(0.0, 9.0));
      float wave = max(0.0, sin(uTime * (${(0,$.f)(m)} + h * ${(0,$.f)(b)}) + h * 40.0));
      float fl = mix(${(0,$.f)(v)}, ${(0,$.f)(h)} + ${(0,$.f)(1-h)} * wave * wave, uMotion);
      vec3 tone = hash(cell + vec2(11.0, 0.0)) > ${(0,$.f)(.85)} ? uCool : uAccent;
      float r = uPitch * (${(0,$.f)(g)} + ${(0,$.f)(p)} * sqrt(v)) * (0.8 + 0.2 * fl);
      float core = disc(d, r, aa) * (${(0,$.f)(w)} + ${(0,$.f)(1-w)} * fl);
      float halo = (1.0 - smoothstep(0.0, uPitch * ${(0,$.f)(.5)}, d)) * ${(0,$.f)(y)} * fl;
      float a = max(core, halo);
      c = vec4(tone * a, a);
    } else {
      float a = disc(d, uPitch * mix(${(0,$.f)(d)}, ${(0,$.f)(f)}, v * v) * sqrt(v), aa);
      c = vec4(uDark * a, a);
    }
  }
  outColor = c;
}`;var S=e.i(92068);let j=l.reduce((e,t)=>e+t.amp,0);e.s(["DarkEdge",0,function({side:e,className:s=""}){let l=(0,r.useRef)(null),d=(0,r.useRef)(null);return(0,r.useEffect)(()=>{let t=l.current,r=d.current,s=matchMedia(M).matches,f=getComputedStyle(document.documentElement),g=parseFloat(f.getPropertyValue("--dot-pitch")),p=parseFloat(f.getPropertyValue("--dot-glow-size"))/2,h="top"===e?t.nextElementSibling:t.previousElementSibling,m=h?.matches(".theme-dark")?h:h?.querySelector(":scope > .theme-dark"),b=m?getComputedStyle(m).backgroundColor:"",v=b&&"rgba(0, 0, 0, 0)"!==b?b:"";v&&t.style.setProperty("--edge-dark",v);let w=null,y=!1,x=!1,$=0,C=0,P=0,S={x:0,y:0},E={x:0,y:0,s:0,target:0},R=-1,N=0,A=0,O=performance.now(),T=()=>{let e=t.getBoundingClientRect();if(C=e.width,P=e.height,S.x=e.left+window.scrollX,S.y=e.top+window.scrollY,!w||!C||!P)return;let r=Math.min(window.devicePixelRatio||1,k.maxPixelRatio);w.resize(Math.round(C*r),Math.round(P*r)),w.set("uScale",r),w.set("uSize",C,P),w.set("uOffset",S.x,S.y),L(performance.now())},L=r=>{var o,i;let a;if(!w)return;let l=window.innerHeight,d=l+P,f=(0,n.O)((l-(S.y-window.scrollY))/d),p="top"===e?f:1-f;E.s+=(E.target-E.s)*.1;let h=Math.round((E.x+window.scrollX)/g)*g-S.x,m=Math.round((E.y+window.scrollY)/g)*g-S.y;w.set("uFront",s?(o=P/d,i=l/d,(a=.65-j-u)+(p-o)*(j+c-a)/(i-o)):.4),w.set("uQ",s?p:0),w.set("uTime",s?(r-O)/1e3:0),w.set("uPointer",h,m,E.s),w.draw(),"live"!==t.dataset.mode&&(t.dataset.mode="live")},I=e=>{$=requestAnimationFrame(I);let t=window.scrollY;(t!==R||Math.abs(E.target-E.s)>.01)&&(N=e),R=t,e-N>k.idleAfterMs&&A++%2||L(e)},q=()=>{s&&x&&w&&!$&&($=requestAnimationFrame(I))},z=()=>{cancelAnimationFrame($),$=0},F=async()=>{let n=await (0,o.f)(r,_);if(!n){t.dataset.mode="static";return}w=n;let a=document.createElement("div");a.className="theme-dark",t.append(a);let l=(0,i.f)(a,{dark:v||"--background-default",grid:"--background-dot",glow:"--background-dot-glow",accent:"--background-accent",cool:"--background-accent-cool"});a.remove(),w.set("uPitch",g),w.set("uReach",p),w.set("uSide","top"===e?1:-1),w.set("uMotion",+!!s),w.set("uDark",...l.dark.slice(0,3)),w.set("uGrid",...l.grid),w.set("uGlowDot",...l.glow),w.set("uAccent",...l.accent.slice(0,3)),w.set("uCool",...l.cool.slice(0,3)),T(),q()},B=()=>{},D=new IntersectionObserver(([e])=>{e.isIntersecting&&!y&&(y=!0,B=(0,a.v)(F),D.disconnect())},{rootMargin:k.prepareMargin});D.observe(t);let U=new IntersectionObserver(([e])=>{(x=e.isIntersecting)?q():z()});U.observe(t);let W=new ResizeObserver(T);W.observe(document.body);let G=e=>{E.x=e.clientX,E.y=e.clientY,E.target=1},K=()=>{E.target=0};return s&&(window.addEventListener("pointermove",G,{passive:!0}),document.documentElement.addEventListener("pointerleave",K)),()=>{z(),B(),D.disconnect(),U.disconnect(),W.disconnect(),window.removeEventListener("pointermove",G),document.documentElement.removeEventListener("pointerleave",K),w?.dispose()}},[e]),(0,t.jsx)("div",{ref:l,className:`position-relative pointer-events-none z-raised ${S.default.edge} ${s}`,"data-side":e,"aria-hidden":"true",children:(0,t.jsx)("canvas",{ref:d,className:"position-absolute width-100 display-block height-100 inset-0"})})}],45173)};
