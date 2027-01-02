#version 300 es
precision highp float; precision highp sampler3D;
uniform sampler3D uN; uniform vec2 uR; uniform float uT; uniform int uCena, uPassos;
out vec4 O;
const vec3 SOL = normalize(vec3(-.62, .62, -.48));
float H, R, rm, V, esfria;      // the cap's height, its ring's radius and thickness, how far it has rolled, how cold it is
float sat(float x) { return clamp(x, 0., 1.); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
void tempo(float t) {
  float e = 1. - exp(-t * .62);
  H = .55 + 4.3 * e; R = .35 + 1.55 * (1. - exp(-t * .8)) + .09 * t; rm = .62 + .62 * (1. - exp(-t * 1.1)) + .05 * t;
  V = 3.4 * (1. - exp(-t * .5)) + .22 * t; esfria = sat(t / 4.6);
}
// Distance to the smooth shape; `p2` where its noise is read: carried round the ring as the cap rolls, up the stem
vec3 pC, pH, pB, peso;
float forma(vec3 p) {
  float rho = length(p.xz); vec2 dir = p.xz / max(rho, 1e-3);
  vec2 k = vec2(rho - R, (p.y - H) * 1.12);
  float anel = length(k) - rm;
  float domo = (length(vec3(p.x, (p.y - H - rm * .12) * 1.35, p.z)) - (R + rm * .42));
  float topo = smin(anel, max(domo, -(p.y - H + .1)), .5);
  vec2 kr = rot(-V) * k;
  vec3 pt = vec3(dir.x * (R + kr.x), kr.y, dir.y * (R + kr.x));
  float y = p.y / max(H, .1);
  float sr = mix(.62, .66, sat(y)) + .75 * exp(-p.y * 2.1) + .55 * smoothstep(.62, 1., y);
  float tr = max(rho - sr, p.y - H);
  // the dust running out along the ground
  float B = 1.0 + 3.6 * (1. - exp(-uT * .75)), bm = .3 + .34 * (1. - exp(-uT * .8));
  float base = length(vec2((rho - B) * .62, (p.y - bm * .45) * 1.25)) - bm;
  float manto = max(p.y - .30 - .25 * exp(-rho), rho - B);
  base = smin(base, manto, .4);
  float d = smin(topo, tr, .55); float haste = smoothstep(-.15, .45, topo - tr);
  pC = pt; pH = p - vec3(0, uT * 1.25 + 1.6 * (1. - exp(-uT)), 0);
  pB = vec3(dir.x * (rho - B), p.y, dir.y * (rho - B)) + vec3(p.x, 0, p.z) * .35 + 3.;
  float b = smoothstep(.4, -.2, base - d); peso = vec3((1. - haste) * (1. - b), haste * (1. - b), b);
  return smin(d, base, .35);
}
// density and heat
vec2 mapa(vec3 p, float fino) {
  float d = forma(p);
  if (d > .75) return vec2(-d, 0.);
  vec4 n = vec4(0), m = vec4(0), f = vec4(0);
  for (int i = 0; i < 3; i++) {
    float w = i == 0 ? peso.x : i == 1 ? peso.y : peso.z; if (w < .02) continue;
    vec3 a = i == 0 ? pC : i == 1 ? pH : pB;
    vec4 k = textureLod(uN, a * .20 + .13, 0.); n += w * k;
    m += w * textureLod(uN, a * .41 + vec3(.3, .0, .7) + k.r * .05, 0.);
    if (fino > .5) f += w * textureLod(uN, a * .95 + vec3(.1, .5, 0) + k.r * .1, 0.);
  }
  float bolha = n.g * .62 + m.g * .30 + n.b * .16;
  float e = d + .74 - bolha * 1.32;
  if (fino > .5) { e -= (f.g - .45) * .2 + (f.b - .45) * .09 + (f.a - .45) * .05; bolha += (f.g - .45) * .35; }
  float dens = sat(-e * 9.);
  // the fire shows in the creases between the billows and under the cap, and dies out
  float vinco = 1. - smoothstep(.34, .86, bolha);
  float baixo = smoothstep(.5, -.9, p.y - H) * smoothstep(R + rm * .8, .2, length(p.xz));
  float calor = mix(1.05, -.55, pow(esfria, .5)) + vinco * .95 + baixo * .55 * (1. - esfria * .4) - .35 * smoothstep(.0, .5, p.y - H) * esfria - .5 * smoothstep(1.2, 2.6, length(p.xz)) * step(p.y, 1.);
  return vec2(dens, sat(calor));
}
vec3 fogo(float h) { return h <= 0. ? vec3(0) : (vec3(1.0, .10, .012) * smoothstep(.12, .5, h) * 1.5 + vec3(2.6, .95, .13) * smoothstep(.45, .85, h) + vec3(2.2, 1.8, 1.1) * smoothstep(.82, 1.05, h)); }
float ruido(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }

// The dust wall: from far (t 0) over the camera (t ~1), then thinning out from the middle
vec2 parede(vec3 p, float fino) {
  float chega = mix(30., -9., smoothstep(0., 1.0, uT)), some = smoothstep(1.0, 3.3, uT);
  float corre = uT * 5.5 * exp(-uT * .45);
  vec3 a = p + vec3(uT * .5, uT * .7, corre * 1.6);
  vec4 n = textureLod(uN, a * .030 + .2, 0.), m = textureLod(uN, a * .071 + n.r * .06, 0.);
  float bolha = n.g * .58 + m.g * .34 + m.b * .16;
  float alto = p.y - (7.5 + 3. * smoothstep(.0, .8, uT));
  float e = max(chega - p.z, alto * .7) * .5 + 2.3 - bolha * 4.4;
  // it opens in rags, first before us
  e += some * (3.2 + 1.6 * exp(-dot(p.xy * vec2(.16, .2), p.xy * vec2(.16, .2)))) - .35 * sat(uT - .3) * (1. - some);
  if (fino > .5) { vec4 f = textureLod(uN, a * .17 + n.r * .08, 0.); e -= (f.g - .45) * 1.1 + (f.b - .45) * .5 + (f.a - .45) * .25; }
  return vec2(sat(-e * 1.5) * mix(1., .35, some), 0.);
}
// A puff of smoke: uT 0 to 1 is its whole life
vec2 baforada(vec3 p, float fino) {
  vec3 a = p + vec3(1.7, -uT * .9, .4);
  a += (textureLod(uN, a * .12 + .6, 0.).r - .5) * 1.6;
  vec4 n = textureLod(uN, a * .22 + .4, 0.), m = textureLod(uN, a * .47 + n.r * .2, 0.);
  float raio = mix(.35, 1.32, 1. - exp(-uT * 2.4));
  float nuv = n.r * .55 + n.g * .30 + m.g * .22 + m.r * .3;
  if (fino > .5) { vec4 f = textureLod(uN, a * 1.05 + n.r * .2, 0.); nuv += (f.g - .45) * .22 + (f.r - .5) * .25 + (f.b - .45) * .1; }
  float e = length(p) / raio - 1. + (.72 - nuv) * (1.5 + uT);
  return vec2(sat(-e * 1.5) * mix(1., .22, uT) * (1. - smoothstep(1.15, 1.52, length(p))), 0.);
}
vec2 campo(vec3 p, float fino) { return uCena == 0 ? mapa(p, fino) : uCena == 1 ? parede(p, fino) : baforada(p, fino); }

void main() {
  vec2 uv = (gl_FragCoord.xy - .5 * uR) / uR.y;
  tempo(uT);
  vec3 ro, rd; float fim, sig;
  if (uCena == 0) { ro = vec3(0, 1.1, -13.5); vec3 al = vec3(0, 2.95, 0), f = normalize(al - ro), r = normalize(cross(vec3(0, 1, 0), f)), u = cross(f, r); rd = normalize(f * 1.3 + uv.x * r + uv.y * u); fim = 20.; sig = 7.5; }
  else if (uCena == 2) { ro = vec3(0, 0, -6.); rd = normalize(vec3(uv, 1.9)); fim = 8.; sig = 3.6; }
  else { ro = vec3(0, 1.6, 0); rd = normalize(vec3(uv, 1.1)); fim = 44.; sig = .95; }
  float t = uCena == 0 ? 6.5 : uCena == 2 ? 4. : .4; float T = 1.; vec3 L = vec3(0);
  float dt = (fim - t) / float(uPassos); t += dt * ruido(gl_FragCoord.xy);
  for (int i = 0; i < 400; i++) {
    if (i >= uPassos * 2 || t > fim || T < .012) break;
    vec3 p = ro + rd * t;
    if (p.y < 0. && uCena == 0) break;
    vec2 c = campo(p, 1.);
    if (c.x <= 0.) { t += uCena == 0 ? max(dt * .5, -c.x * .55) : dt; continue; }
    float passo = dt * (uCena == 0 ? .45 : .8);
    // the sun through the smoke, and the sky from above
    float s = 0., l = uCena == 1 ? .45 : .10;
    for (int j = 0; j < 7; j++) { vec2 k = campo(p + SOL * l, j < 3 ? 1. : 0.); s += max(k.x, 0.) * l * .55; l *= 1.55; }
    float ceu = max(campo(p + vec3(0, .35, 0), 0.).x, 0.) * .6 + max(campo(p + vec3(0, .9, -.2), 0.).x, 0.);
    float k = sig * .5;
    float luz = exp(-s * k) * .85 + .16 * exp(-s * k * .2);
    float po = 1. - exp(-c.x * 3.);
    vec3 alb = uCena == 0 ? mix(vec3(.38, .23, .16), vec3(.25, .19, .19), esfria) : vec3(.34, .235, .17);
    vec3 cor = alb * (vec3(1.75, 1.1, .62) * luz * mix(.55, 1., po) + vec3(.16, .17, .34) * exp(-ceu * 1.1) + vec3(.03, .02, .035));
    if (uCena == 0) {
      // lit from inside by its own fire
      float perto = 1.6 / (.6 + dot(p - vec3(0, H * .72, 0), p - vec3(0, H * .72, 0)));
      cor += alb * vec3(3.2, .95, .18) * perto * (1. - esfria) * 1.1;
      cor += fogo(c.y) * (1.25 - .7 * esfria);
    } else if (uCena == 2) cor = vec3(dot(cor, vec3(.4, .4, .2))) * vec3(1.02, 1., 1.03) * 1.15;
    else cor += alb * vec3(1.9, .62, .15) * exp(-uT * 2.) * .7;
    float a = 1. - exp(-c.x * sig * passo);
    L += T * a * cor; T *= 1. - a; t += passo;
  }
  float a = 1. - T; if (a < .002) { O = vec4(0); return; }
  O = vec4(pow(aces(L / a * .92), vec3(1. / 2.2)) * a, a);
}
