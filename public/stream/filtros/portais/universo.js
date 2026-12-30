// Read textures here with textureLod: a plain read inside a loop makes Windows
// unroll and flatten all of it.
// Shared by the webcam and the 1080p layer. Coordinates use the picture height,
// y down. The two windows look into the same rotating, tilted spiral.
export const universo = /* glsl */ `
const vec2 tamanho = vec2(1.77777778, 1.);
const vec3 ouro = vec3(1., .43, .065);
const vec3 brasa = vec3(1., .145, .018);
uniform float tempo;
uniform sampler2D ruido;
uniform vec4 a, b; // centre, radius, opening progress
uniform vec2 rastro[48];
uniform vec4 limites, faixas[6];
uniform int pontos;
uniform float sentido;
uniform vec3 centro;
uniform float queda, volta;
uniform bool jogo;

float alea(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
// Smooth noise from a table (ruido.js). Computed here it was inlined
// hundreds of times, and Windows took 38 s to build the shader (2026-12-29).
float poeira(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return textureLod(ruido,(mod(i,256.)+f+.5)/256.,0.).r;
}
mat2 giro(float ang) {
  float s = sin(ang), c = cos(ang);
  return mat2(c,s,-s,c);
}
float segmento(vec2 p, vec2 v, vec2 w) {
  vec2 d = w-v;
  return length(p-v-d*clamp(dot(p-v,d)/max(.0000001,dot(d,d)),0.,1.));
}
vec3 estrelas(vec2 p, float densidade, float tamanhoPonto) {
  vec2 cel = floor(p), f = fract(p)-.5;
  float n = alea(cel);
  if (n > densidade) return vec3(0.);
  vec2 d = f - .76*(vec2(alea(cel+37.),alea(cel-24.))-.5);
  float luz = 1.-n/densidade;
  float r = length(d)/tamanhoPonto;
  float brilho = exp(-r*r) + .15*exp(-r*.48);
  if (luz > .95) brilho += .45*exp(-3.*min(abs(d.x),abs(d.y))/tamanhoPonto - r*.32);
  return mix(vec3(.46,.75,1.),vec3(1.,.84,.70),alea(cel-6.))*brilho*luz;
}
vec3 galaxia(vec2 p) {
  float t = tempo*.013;
  vec2 q = giro(.38)*p;
  q.y *= 1.94;
  float r = length(q);
  vec2 v = giro(-t-3.1*log(.18+r))*q;
  float n = poeira(v*9.)*.50 + poeira(v*23.)*.25 + poeira(v*60.)*.15 + poeira(v*170.)*.10;
  float espiral = .5+.5*cos(atan(v.y,v.x+.00001)*3.+n*6.);
  float gas = pow(max(0.,n-.22),2.)*(.4+espiral*2.2);
  float disco = exp(-r*3.55);
  vec3 cor = vec3(.008,.009,.036) + vec3(.047,.018,.097)*poeira(p*4.+t);
  cor += mix(vec3(.15,.45,1.),vec3(.87,.21,.68),poeira(q*4.))*disco*(.42+gas*8.);
  cor += vec3(.32,.53,1.)*gas*exp(-r*1.8)*pow(alea(floor(v*710.)),7.)*5.;
  cor += vec3(1.,.71,.4)*(.93*exp(-r*10.)+1.8*exp(-r*31.));
  cor *= 1.-smoothstep(.48,.72,n)*.48*espiral;
  cor += estrelas(p*107.+t,.28,.095)*.72 + estrelas(p*34.-t*1.5,.22,.034);
  cor += estrelas(p*12.+t*1.9,.19,.018)*1.6;
  return cor;
}

// Each angular cell emits one ember per cycle. Its tail curves with the whirl.
// The direction flips when the edge starts swallowing its own sparks.
float fagulhas(float ang, float r, float k, float s, float t) {
  float linha = (ang*.15915494+.5 + s*(r-1.)*.106 + t*.039)*k;
  float id = mod(floor(linha),k);
  float n = alea(vec2(id,k));
  float idade = fract(n*11.+t*(1.1+n*1.7));
  float y = r-1.-s*idade*(.14+.59*n);
  float x = (fract(linha)-.5)*6.283/k;
  vec2 d = vec2(x*115.,y*(23.+n*58.));
  return max(0.,1.-length(d))*(1.-idade)*2.8;
}
vec3 aro(vec2 p, float raio, float s) {
  float r = length(p)/max(raio,.001);
  if (r < .38 || r > 1.92) return vec3(0.);
  float ang = atan(p.y,p.x);
  float t = tempo*s;
  float onda = sin(ang*9.+t*6.)*.55+sin(ang*17.-t*3.5)*.32+sin(ang*27.+t*7.)*.13;
  float d = abs(r-1.+onda*.014);
  vec3 cor = mix(brasa,ouro,s*.5+.5);
  float lume = .65+.35*sin(ang*5.-t*4.);
  vec3 c = cor*(exp(-d*10.)*.75+exp(-d*44.)*1.3)*(.68+lume*.62);
  c += vec3(1.,.91,.57)*exp(-d*103.)*1.9;
  c += cor*exp(-abs(r-.955-.03*sin(ang*7.+t*4.))*164.)*(.5+lume);
  c += cor*exp(-abs(r-1.06+.026*onda)*140.)*(1.3-lume);
  float f = fagulhas(ang,r,74.,s,tempo)+fagulhas(ang,r,113.,s,tempo*.83)+fagulhas(ang,r,155.,s,tempo*1.22);
  return c + (cor+vec3(.3,.14,.035))*f;
}
bool foraDaFaixa(vec2 p, vec4 caixa) {
  return any(lessThan(p,caixa.xy)) || any(greaterThan(p,caixa.zw));
}
vec3 riscar(vec2 p) {
  if (pontos == 0 || foraDaFaixa(p,limites)) return vec3(0.);
  float d = 2., forca = .2;
  for (int j=0; j<6; j++) {
    int base = j*8;
    if (base+1>=pontos) break;
    if (foraDaFaixa(p,faixas[j])) continue;
    for (int k=1; k<=8; k++) {
      int i = base+k;
      if (i>=pontos) break;
      float di = segmento(p,rastro[i-1],rastro[i]);
      if (di<d) { d=di; forca=.26+.74*float(i)/float(pontos); }
    }
  }
  vec2 f = p-rastro[pontos-1];
  if (d>.07 && dot(f,f)>.14*.14) return vec3(0.);
  float luz = exp(-length(f)*56.);
  vec3 cor = sentido<0. ? brasa : ouro;
  float raios = fagulhas(atan(f.y,f.x+.00001),length(f)*13.+.66,37.,1.,tempo*1.5);
  return cor*(forca*(exp(-d*98.)+.7*exp(-d*398.))+luz*2.+raios)
    + vec3(1.,.85,.5)*(luz+forca*exp(-d*560.));
}
vec3 janela(vec3 fundo, vec2 p, vec4 portal) {
  if (portal.w <= 0.) return fundo;
  float r = portal.z*portal.w;
  vec2 q = p-portal.xy;
  float d = length(q)/r;
  if (d>2.) return fundo;
  vec3 cor = fundo;
  if (d<1.) cor = mix(galaxia(q/r*.57),fundo,smoothstep(.94,1.,d));
  return cor+aro(q,r,1.) + ouro*.12*exp(-abs(d-1.)*3.);
}

vec3 abismo(vec2 p, float raio) {
  vec2 q = giro(.24)*p/max(raio,.001);
  float d = length(q);
  float y = q.y;
  // The back of the disc bends above the shadow. The near edge cuts across it.
  float curva = .83*sqrt(max(0.,1.-q.x*q.x*.57));
  float longe = length(vec2(q.x,(y+curva)*4.5));
  float perto = length(vec2(q.x,(y-.20)*8.));
  float disco = min(longe,perto);
  float fita = (1.-smoothstep(1.4,3.55,disco))*smoothstep(.42,1.,disco);
  float riscos = poeira(vec2(disco*19.,atan(q.y,q.x)*1.8+tempo*2.));
  vec3 c = vec3(1.,.28,.045)*fita*(.45+riscos*1.56);
  c += vec3(1.,.8,.46)*pow(riscos,4.)*fita*2.;
  c *= smoothstep(.98,1.01,d) + (1.-smoothstep(.0,.17,abs(y-.20)))*1.12;
  c += vec3(1.,.55,.17)*exp(-abs(y-.2)*36.)*exp(-abs(q.x)*.55)*1.4;
  c += vec3(1.,.51,.15)*(exp(-abs(d-1.)*56.)*2.+.39*exp(-abs(d-1.)*4.));
  return c;
}

// cena(uv) returns the OBS still or the current camera. A transparent pixel
// reveals the live programme, including every frame of the returning window.
vec4 colapso(vec2 p) {
  vec2 uv = p/tamanho;
  vec3 espaco = galaxia(p-tamanho*.5);
  if (volta>=0.) {
    float raio = centro.z*smoothstep(0.,.36,volta) + 2.2*smoothstep(.45,2.15,volta);
    vec2 q = p-centro.xy;
    return vec4(espaco+aro(q,raio,1.),smoothstep(raio-.018,raio,length(q)));
  }
  if (queda>=6.4) return vec4(espaco+riscar(p),1.);
  float k = smoothstep(.55,5.05,queda);
  vec2 foco = mix(centro.xy,tamanho*.5,smoothstep(.2,2.7,queda));
  vec2 q = p-foco;
  float d = length(q);
  float fim = smoothstep(4.75,6.,queda);
  float raio = mix(centro.z*.64,.16,k)*(1.-fim);
  float v = smoothstep(.4,5.,queda);
  // In Jogo pull the band of fans and the left column first. In Conversa
  // the column on the right goes before the camera.
  float borda = jogo ? max(smoothstep(.76,.86,uv.y),1.-smoothstep(.14,.21,uv.x)) : smoothstep(.54,.64,uv.x);
  float puxar = mix(v*v,smoothstep(.45,3.9,queda),borda);
  float zoom = 1./max(.01,1.-puxar*.99);
  vec2 orig = foco + giro(-puxar*(2.4+2.5/(.32+d)))*q*zoom;
  vec2 st = orig/tamanho;
  vec2 dentro = min(st,1.-st);
  float vis = smoothstep(0.,.015,min(dentro.x,dentro.y))*(1.-smoothstep(4.3,4.94,queda));
  vec3 c = mix(espaco,cena(clamp(st,0.,1.)),vis);
  // Pieces of the stand or the talk column detach in staggered orbits.
  if (queda>.5 && queda<4.4) {
    for (int i=0;i<12;i++) {
      float fi = float(i);
      float j = alea(vec2(fi,9.));
      float x = (fi+.5)/12.;
      float f = smoothstep(.5+j*.87,3.+j*1.4,queda);
      vec2 origemPeca = jogo ? vec2(.34+x*1.43,.917) : vec2(1.45,.09+x*.8);
      vec2 caminho = mix(foco+giro(f*4.8)*(origemPeca-foco),foco,f);
      vec2 metade = jogo ? vec2(.059,.075) : vec2(.219,.031);
      vec2 local = giro((j-.5)*f*16.)*(p-caminho)/max(.02,1.-f);
      vec2 bordas = metade-abs(local);
      if (min(bordas.x,bordas.y)>0.) {
        float alpha = smoothstep(0.,.004,min(bordas.x,bordas.y))*smoothstep(0.,.12,f);
        c = mix(c,cena((origemPeca+local)/tamanho),alpha);
      }
    }
  }
  c *= smoothstep(raio*.97,raio*1.015+.0001,d);
  if (raio>.001) c += abismo(q,raio)*smoothstep(0.,.76,queda)+aro(q,raio,-1.)*(1.-k);
  c += vec3(.65,.79,1.)*exp(-d*42.)*exp(-abs(queda-6.)*7.)*2.;
  return vec4(c,smoothstep(0.,.24,queda));
}
`
