// Project the powers in camera space. Anchor every attack at the tracked
// palm. Local time starts on the gesture, independent of camera frame rate.
export const poderes = /* glsl */ `
uniform int estilo;
const int TROVAO=0, TEIA=1, ESCUDO=2, REATOR=3, FURIA=4, ARCANO=5;
const float tauP = 6.2831853;
vec3 matiz() {
  if (estilo==TEIA) return vec3(.66,.81,1.);
  if (estilo==ESCUDO) return vec3(.32,.61,.96);
  if (estilo==REATOR) return vec3(.22,.75,1.);
  if (estilo==FURIA) return vec3(.42,1.,.04);
  if (estilo==ARCANO) return vec3(1.,.32,.035);
  return gelo;
}
float brilho(float d, float k) { return exp(-abs(d)*k); }
float faseP(float t) { return smoothstep(0.,.12,t)*(1.-smoothstep(1.02,1.46,t)); }
float setor(float a, float n) { return (fract(a*n/tauP+.5)-.5)*tauP/n; }
vec3 faiscas(vec2 p, float t, vec3 cor) {
  float ang = atan(p.y,p.x+.00001);
  float r = length(p);
  float id = floor(ang*12.);
  float k = alea(vec2(id,7.));
  float trilha = r-(.15+k*.74)*t;
  float fio = (fract(ang*12.)-.5)*r;
  return cor*brilho(fio,640.)*brilho(trilha,40.)*smoothstep(.08,.21,r);
}

// Radial strands come under tension first. Cross threads sag between
// spokes, then vibrate and catch the city lights as the silk settles.
vec3 seda(vec2 p, float t) {
  float r = length(p), ang = atan(p.y,p.x+.00001);
  float a = setor(ang+.06*sin(4.*ang)+.025*sin(7.*ang+r*7.),15.);
  float arco = r*(1.-a*a*2.6)+.006*sin(r*45.-t*18.)*exp(-t*2.);
  float espiral = abs(fract(sqrt(max(.0001,arco+.001))*9.+.016*sin(ang*5.))-.5)*.15;
  float d = min(abs(sin(a))*r,espiral);
  float gota = exp(-abs(sin(a))*r*150.-espiral*165.);
  float avanco = 1.-smoothstep(t*1.43-.06,t*1.43+.01,r);
  float limite = 1.-smoothstep(.33,.53,r+.07*sin(ang*8.));
  return avanco*limite*(vec3(.94,.97,1.)*(brilho(d,790.)*1.8+.78*gota)
    + matiz()*(brilho(d,165.)*.58+brilho(r-t,44.)+.38*brilho(r,8.)));
}
vec3 tecer(vec2 p, float lado) {
  float t = descarga;
  vec2 fim = vec2(lado>0. ? 1.48 : .30,.28);
  vec2 eixo = fim-alvo;
  float k = clamp(dot(p-alvo,eixo)/max(.001,dot(eixo,eixo)),0.,1.);
  vec2 ate = mix(alvo,fim,smoothstep(.0,.17,t));
  vec2 onda = vec2(-eixo.y,eixo.x)*sin(k*3.14159)*exp(-t*4.);
  float d = segmento(p+onda*(.12*sin(33.*k-t*41.)),alvo,ate);
  float f = segmento(p-onda*(.09*cos(38.*k-t*34.)),alvo,ate);
  vec3 sedaFina = vec3(.78,.83,.91)*(brilho(d,460.)*2.+brilho(f,590.)+brilho(d,76.)*.48);
  if (t>.15) {
    float livre = olhoE.z>.001 ? smoothstep(3.,5.,length(p-.5*(olhoD.xy+olhoE.xy))/olhoE.z) : 1.;
    sedaFina += seda(p-fim,t-.15)*(.08+.71*livre);
  }
  return faseP(t)*sedaFina;
}

// The spinning disc banks against the edge, sweeps up and returns to
// the hand. Keep the metal highlights in world space as the inlays rotate.
vec3 lancar(vec3 cor, vec2 p, float lado) {
  float t = descarga;
  vec2 parede = vec2(lado>0. ? tamanho.x-.108 : .108,.51);
  vec2 alto = vec2(lado>0. ? 1.35 : .43,.205);
  float ida = clamp((t-.08)/.29,0.,1.);
  float voltaDisco = clamp((t-.37)/.81,0.,1.);
  vec2 ponto = mix(alvo,parede,ida);
  ponto = mix(ponto,alto,smoothstep(.0,.54,voltaDisco));
  ponto = mix(ponto,alvo,smoothstep(.54,1.,voltaDisco));
  float voo = sin(3.14159*voltaDisco);
  ponto.y += .041*sin(tauP*voltaDisco);
  float raio = .131+.075*voo;
  vec2 q = (p-ponto)/raio;
  q.x /= .68+.32*abs(cos(6.2*t));
  float r = length(q);
  float op = faseP(t);
  float choque = brilho(t-.37,15.);
  cor += choque*(vec3(1.,.67,.25)*brilho(length(p-parede),12.)+faiscas(p-parede,t-.37,ouro));
  if (r>1.25) return cor;
  float a = atan(q.y,q.x+.00001)+tauP*smoothstep(.07,1.2,t)*2.;
  float z = sqrt(max(0.,1.-r*r));
  vec3 n = normalize(vec3(q,z+.01));
  float dif = dot(n,normalize(vec3(-.48,-.7,.82)));
  float espec = pow(max(0.,dot(n,normalize(vec3(-.28,-.45,1.)))),26.);
  float reflexo = pow(abs(sin(a-10.*t+.32*r)),9.);
  float luz = .68+.33*dif+.23*reflexo+.047*sin(r*310.);
  vec3 aco = vec3(.8,.86,.93);
  vec3 disco = vec3(.042,.14,.27);
  if (r>.69 && r<.95) disco = vec3(.89,.065,.11);
  if (r>.955 || abs(r-.659)<.033) disco = aco;
  // The two brushed chevrons echo the ones on the vest.
  vec2 marca = vec2(cos(a),sin(a))*r;
  float faixa = marca.y+.46*abs(marca.x);
  if (r<.565 && (abs(faixa-.043)<.103 || abs(faixa-.348)<.099)) disco = aco;
  if (r>.76 && r<.88 && abs(setor(a,3.))<.175) disco=aco;
  float sulco = min(abs(r-.93),min(abs(r-.712),abs(r-.59)));
  disco = disco*luz+aco*(.77*espec+brilho(sulco,168.)*.49+brilho(r-.986,82.));
  return mix(cor,disco,op*(1.-smoothstep(.99,1.01,r))) + op*matiz()*brilho(r-1.,25.)*.53;
}

// Focus the plasma between two moving optical rings and launch it from
// the palm. Attenuation and angular spread grow away from the emitter.
vec3 plasma(vec2 p, float lado) {
  float t = descarga;
  vec2 d = p-alvo;
  vec2 eixo = normalize(vec2(lado*.48,-1.));
  float x = dot(d,eixo), y = dot(d,vec2(-eixo.y,eixo.x));
  float r = length(d), a = atan(d.y,d.x+.00001);
  float mira = brilho(r-.122,465.)*step(.0,sin(a*6.+tempo*5.))
    + brilho(r-.099,560.)*step(.14,cos(a*32.-tempo*3.));
  float fogo = smoothstep(.14,.23,t)*(1.-smoothstep(.78,1.18,t));
  float jato = max(.0,x);
  float k = y/(.016+.066*jato);
  float coluna = smoothstep(-.03,.03,x)*(1.-smoothstep((t-.18)*5.,(t-.18)*5.+.12,x));
  vec3 feixe = (vec3(.94,.99,1.)*brilho(k,1.8)*3.5 + matiz()*brilho(k,.56)*1.28)*coluna;
  feixe += matiz()*(.5*brilho(y,8.)*coluna+brilho(d.y,250.)*brilho(d.x,3.)+brilho(r,11.)*2.4);
  return fogo*(feixe+faiscas(d,t-.16,matiz()))+faseP(t)*(matiz()*mira+vec3(1.,.83,.51)*brilho(r,34.)*3.);
}

// Cracks propagate from the strike. Pieces of basalt travel on ballistic
// paths with different speeds and angular momenta.
vec3 abalo(vec3 cor, vec2 p) {
  float t = descarga;
  vec2 d = p-alvo;
  float r = length(d), a = atan(d.y,d.x+.00001);
  float k = poeira(p*24.)+.43*poeira(p*73.);
  float frente = .08+1.45*t-.41*t*t;
  float ruptura = setor(a+.42*(k-.7),11.)*r;
  float vis = faseP(t)*(1.-smoothstep(frente-.15,frente,r))*(1.-smoothstep(.28,.86,r));
  float onda = brilho(r-frente+.037*k,68.);
  cor += matiz()*(vis*(brilho(ruptura,350.)+brilho(ruptura,62.)*.34+brilho(r,7.))
     + faseP(t)*(onda+brilho(r-frente,15.)*.42+brilho(r,27.)*2.));
  for (int i=0;i<16;i++) {
    float j = float(i);
    vec2 v = giro(j*2.4)*vec2(.38+alea(vec2(j,1.))*.93,0.);
    vec2 b = d-t*(v+vec2(0.,1.26*t-.49));
    float tam = .012+.052*alea(vec2(j,2.));
    if (length(b)>tam*1.3) continue;
    b = giro(t*(j-8.))*b/tam;
    float m = max(abs(b.x*.85+b.y*.43),max(abs(b.y-.32*b.x),abs(b.x-.26*b.y)));
    vec3 rocha = vec3(.043,.068,.064)+vec3(.16,.23,.18)*step(.15,b.x-.5*b.y)
       +matiz()*(.54*brilho(m-.93,15.)+.18*step(.22,b.y));
    cor = mix(cor,rocha,faseP(t)*(1.-smoothstep(.93,1.,m)));
  }
  return cor;
}

vec3 selo(vec2 d) {
  float t = descarga;
  float r = length(d)/(.06+.224*smoothstep(0.,.38,t));
  if (r>1.5) return vec3(0.);
  float a = atan(d.y,d.x+.00001);
  float anel = min(min(abs(r-.99),abs(r-.82)),min(abs(r-.31),abs(r-.925)));
  float estrela = min(abs(r*cos(setor(a+t,5.))-.60),abs(r*cos(setor(a-t,5.))-.60));
  float runa = length(vec2(r-.71,setor(a-1.3*t,12.)*.71));
  float marcas = abs(setor(a+t*.5,60.))*r+.75*max(0.,abs(r-.87)-.034);
  float linha = min(min(anel,estrela),min(abs(runa-.064),marcas));
  float flor = abs(r-.19-.074*cos(7.*a+6.*t));
  vec3 sigilo = vec3(1.,.69,.25)*(brilho(linha,183.)*1.9+brilho(flor,130.)*2.);
  sigilo += matiz()*(brilho(linha,34.)*.66+.73*brilho(r-.99,12.)+brilho(r,5.)*2.+brilho(runa,31.));
  return faseP(t)*(sigilo+faiscas(d,t,ouro));
}
`
