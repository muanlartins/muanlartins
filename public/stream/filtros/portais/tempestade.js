// Same coordinates as the portal gesture, in picture heights, y down.
import { poderes } from "./poderes.js"
import { universo } from "./universo.js"

export const tempestade = /* glsl */ `
vec3 cena(vec2 uv);
` + universo + /* glsl */ `
uniform sampler2D reino, uPlate, quadroAsgard;
uniform vec3 uPlateFix;
uniform float idade, descarga, uPlateOk;
uniform bool mascara, vestir, cobrir;
uniform sampler2D armadura, uKeep;
uniform vec4 uFace;
uniform vec2 uFaceUp;
uniform float giroCorpo;
uniform vec4 olhoE, olhoD;
uniform vec2 alvo, ombroE, ombroD;
const vec3 gelo = vec3(.22,.64,1.);
` + poderes + /* glsl */ `
vec2 videoUV(vec2 p) { return vec2(p.x/tamanho.x,1.-p.y); }

// Multiscale displacement along a discharge. Pinned at both electrodes.
// Distance is measured to each short piece, including nearly horizontal ones.
float desvio(float h, float seed) {
  return (poeira(vec2(h*5.,seed))-.5)*.31 +
         (poeira(vec2(h*17.,seed+9.))-.5)*.13 +
         (poeira(vec2(h*47.,seed+6.))-.5)*.061 +
         (poeira(vec2(h*117.,seed-3.))-.5)*.024;
}
vec2 percurso(vec2 de, vec2 ate, float h, float seed) {
  vec2 eixo = ate-de;
  return de+eixo*h+vec2(-eixo.y,eixo.x)*desvio(h,seed)*min(1.,min(h,1.-h)*10.);
}
vec3 arco(vec2 p, vec2 de, vec2 ate, float seed, float esp) {
  vec2 v = ate-de;
  float t = dot(p-de,v)/max(.00001,dot(v,v));
  if (t<-.025 || t>1.025 || segmento(p,de,ate)>.29*length(v)+.036) return vec3(0.);
  float x = clamp(floor(t*92.),0.,91.)/92.;
  vec2 l = percurso(de,ate,x,seed), r = percurso(de,ate,x+1./92.,seed);
  float d = segmento(p,l,r);
  // Neighbouring segments share a tip. Use the closer one around a kink.
  if (d<.022 && x>0.) d=min(d,segmento(p,percurso(de,ate,x-1./92.,seed),l));
  if (d<.022 && x<.989) d=min(d,segmento(p,r,percurso(de,ate,x+2./92.,seed)));
  d /= esp;
  return vec3(.76,.93,1.)*exp(-d*710.)*1.85 + gelo*exp(-d*169.) + vec3(.07,.28,1.)*exp(-d*46.)*.42;
}
vec3 raio(vec2 p, vec2 de, vec2 ate, float seed, float esp) {
  vec3 rgb = arco(p,de,ate,seed,esp);
  for(int i=0;i<5;i++) {
    float n = float(i);
    float t = (12.+n*14.)/92.;
    vec2 origem = percurso(de,ate,t,seed);
    float lado = mod(n,2.)*2.-1.;
    vec2 destino = origem + vec2(lado*(.068+.16*alea(vec2(n,seed))),.05+.15*alea(vec2(seed,n)));
    rgb += arco(p,origem,destino,seed+n+3.,esp*.38)*.78;
  }
  return rgb;
}
vec3 olhar(vec2 p, vec4 olho, vec2 eixo) {
  if (olho.z<.001 || olho.w<.001) return vec3(0.);
  vec2 q = p-olho.xy;
  vec2 d = abs(vec2(dot(q,eixo),dot(q,vec2(-eixo.y,eixo.x))))/olho.z;
  float luz = clamp(olho.w/olho.z*3.5,0.,1.);
  float lente = length(vec2(d.x,d.y*olho.z/olho.w));
  float nucleo = 1.-smoothstep(.56,1.12,lente);
  float r = length(d);
  return luz*(nucleo*vec3(.95,1.,1.) + gelo*(1.22*exp(-r*.87)+.72*exp(-d.y*22.-d.x*.39))
              + vec3(.05,.25,1.)*.55*exp(-r*.48));
}
// NVIDIA Broadcast replaces the room with the blue plate. Its current edge
// follows hair and moving fingers more closely than the slower body mask.
float recorte(vec2 uv, vec3 cor) {
  float chave = 1.-smoothstep(.045,.20,cor.b-max(cor.r,cor.g));
  float fundo = smoothstep(.072,.19,distance(cor,texture2D(uPlate,camUv(uv)).rgb+uPlateFix));
  if (!mascara) return chave*mix(1.,fundo,uPlateOk);
  float m = smoothstep(.13,.85,maskAt(uv,1.));
  if (uPlateOk<.5) return m;
  float perto = smoothstep(.012,.16,maskAt(uv,4.));
  return max(chave*perto,m)*fundo;
}
float chuva(vec2 p, float z) {
  // Lines projected from successive planes. The nearer drops fall faster.
  vec2 grid = vec2((p.x+p.y*.24)*78.,p.y*9.5-tempo*11.)/z;
  vec2 cel = floor(grid);
  float n = alea(cel+z*5.);
  vec2 d = fract(grid)-vec2(.16+.68*alea(cel),.5);
  return step(.78,n)*exp(-abs(d.x)*33.-abs(d.y)*8.)*n;
}
float forca() {
  if (descarga<0.) return 0.;
  if (estilo!=TROVAO) return faseP(descarga);
  return smoothstep(0.,.07,descarga)*(1.-smoothstep(.42,1.26,descarga));
}
// The lens and each flying fragment sample one pre-rendered frame.
vec3 cena(vec2 uv) {
  vec2 v = vec2(uv.x,1.-uv.y);
  if (idade>=0. && volta<0.) return texture2D(quadroAsgard,v).rgb;
  return texture2D(uCam,camUv(v)).rgb;
}
// Shoulder frame, with the chest and each pauldron lit as separate curved
// surfaces. The chest projects ahead of the shoulders as he turns.
vec3 couraca(vec3 cor, vec2 p, float pessoa, float poder, float carga, float seed) {
  vec2 dx = ombroD-ombroE;
  float w = length(dx);
  if (dx.x<.08 || w<.12) return cor;
  mat2 base = mat2(dx,vec2(-dx.y,dx.x));
  vec2 meio = (ombroD+ombroE)*.5;
  vec2 q = (p-meio)*base/(w*w);
  if (q.y<-.39 || abs(q.x)>.92) return cor;
  float curva = max(0.,1.-q.x*q.x*2.);
  q.x -= giroCorpo*.19*curva;
  // Calibrated centre of each brooch in shoulder widths.
  float y = estilo==ESCUDO ? .142 : estilo==REATOR ? .15 : estilo==FURIA ? .218 : estilo==ARCANO ? .126 : .053;
  vec2 cristal = vec2(0.,y);
  vec2 joia = meio+base*(cristal+vec2(giroCorpo*.19,0.));
  vec2 d = q-cristal;
  float pulso = .5+.5*sin(tempo*4.6);
  float impacto = carga+.72*exp(-abs(idade-2.23)*5.);
  float energia = .63+.24*pulso+impacto*.69;
  vec2 v = videoUV(p);
  vec2 f = (v-uFace.xy)*tamanho;
  vec2 rosto = vec2(dot(f,vec2(uFaceUp.y,-uFaceUp.x)),dot(f,uFaceUp));
  float livre = olhoE.z<.001 ? 1. : smoothstep(.98,1.045,length(rosto/max(uFace.zw,vec2(.001))));
  float mao = cobrir ? smoothstep(.15,.75,texture2D(uKeep,v).b) : 0.;
  float visivel = livre*(1.-mao);
  if (vestir) {
    float altura = estilo==REATOR || estilo==ESCUDO || estilo==FURIA ? .70 : .77;
    vec2 uv = vec2(.5,.0)+(q+vec2(0.,.255))/vec2(1.54,altura);
    vec4 placa = texture2D(armadura,vec2(uv.x,1.-uv.y));
    float dentro = step(max(abs(uv.x-.5),abs(uv.y-.5)),.5);
    float frente = length(d*vec2(.94,1.25))+.05*poeira(q*28.)-poder*1.14;
    float pronto = visivel*(1.-smoothstep(-.09,.0,frente));
    // Keep the folds of his shirt below and between the plates as a lining.
    float forro = smoothstep(-.08,.08,q.y+.31*abs(q.x))*(1.-smoothstep(.73,.91,abs(q.x)));
    cor = mix(cor,vec3(.14,.19,.32)*length(cor),forro*pessoa*pronto*.93);
    float m = placa.a*dentro*pronto*(1.-smoothstep(.79,1.,uv.y));
    float lateral = smoothstep(.31,.42,abs(q.x));
    vec2 n = mix(vec2(q.x*1.9,d.y*1.9),vec2((abs(q.x)-.54)*sign(q.x)*4.,q.y*3.),lateral);
    vec3 normal = normalize(vec3(n.x+giroCorpo,n.y,sqrt(max(.04,1.-dot(n,n)))));
    vec3 luz = normalize(vec3(.65*sin(tempo*1.9),-.56,1.));
    float reflexo = pow(max(0.,dot(normal,luz)),22.);
    float metal = smoothstep(.08,.72,placa.b);
    vec3 aco = placa.rgb*mix(vec3(.9),vec3(.85,.93,1.07),float(estilo==TROVAO))+matiz()*metal*(reflexo*.71+impacto*.57);
    cor = mix(cor,aco,m);
    cor += matiz()*exp(-abs(frente+.05)*72.)*placa.a*dentro*visivel*poder;
    if (estilo==TROVAO || estilo==ARCANO || estilo==REATOR)
      cor += visivel*energia*poder*(mix(vec3(1.),matiz(),.27)*exp(-length(d)*68.)*2.
           + matiz()*(exp(-length(d)*13.)+.76*exp(-abs(d.y)*228.-abs(d.x)*8.)));
  }
  if (estilo==TEIA || estilo==ESCUDO) return cor;
  if (estilo!=TROVAO) {
    float reflexo = brilho(length(d)-.86*fract(tempo*.44),21.);
    return cor + matiz()*poder*visivel*pessoa*.18*reflexo*smoothstep(-.21,.05,q.y);
  }
  vec3 arcos = vec3(0.);
  for(int i=0;i<2;i++) {
    float s = i==0 ? -1. : 1.;
    vec2 ombro = meio+base*vec2(s*.53,-.113);
    vec2 ponta = meio+base*vec2(s*.695,.40);
    float faisca = seed+13.*s;
    float estalo = smoothstep(.0,.17,fract(tempo*2.2+s*.22))*(1.-smoothstep(.23,.89,fract(tempo*2.2+s*.22)));
    float intensidade = energia*(.55+.65*estalo);
    vec2 inicio = vestir ? joia : meio+base*vec2(s*.25,-.12);
    vec2 ramo = percurso(inicio,ombro,52./92.,faisca);
    arcos += intensidade*(arco(p,inicio,ombro,faisca,.95)
      + arco(p,ramo,meio+base*vec2(s*.32,.27),faisca+4.,.56)*.77
      + arco(p,ombro,ponta,faisca+1.,1.09)
      + arco(p,ombro,meio+base*vec2(s*.74,.07),faisca+7.,.53)*.82);
    arcos += gelo*exp(-length(p-ombro)/w*8.)*(.13+.22*intensidade);
    if(carga>.001 && (alvo.x-meio.x)*s>=0.)
      arcos += carga*arco(p,ombro,alvo,faisca+9.,1.16);
  }
  return cor+arcos*poder*livre*(1.-.8*mao);
}
vec3 viagem(vec2 uv) {
  vec2 p = uv*tamanho;
  vec2 v = videoUV(p);
  vec3 cam = texture2D(uCam,camUv(v)).rgb;
  if (idade<0.) return cam;
  float abrir = smoothstep(.0,.38,idade);
  float expandir = smoothstep(.82,2.64,idade);
  float poder = smoothstep(1.38,2.45,idade);
  float carga = forca();
  vec2 foco = mix(a.xy,tamanho*.5,expandir);
  vec2 q = p-foco;
  float r = a.z*abrir + 1.27*expandir;
  float borda = abs(length(q)-r);
  float janelaAberta = 1.-smoothstep(r-.008,r+.008,length(q));
  // The palace is visible through the small aperture before the whole
  // panorama opens. Keep the building's proportions as the field widens.
  vec2 enquadrado = vec2(.232,.35)+q/tamanho*.77;
  vec2 mundo = mix(enquadrado,uv,expandir);
  if (estilo==FURIA && carga>.0) mundo += .009*carga*vec2(sin(tempo*57.),cos(tempo*74.));
  if (estilo==ARCANO && carga>.0) {
    vec2 dd = p-alvo;
    mundo += dd*.019*sin(length(dd)*37.-descarga*11.)*carga*(1.-smoothstep(.5,1.35,length(dd)));
  }
  vec3 fundo = texture2D(reino,clamp(vec2(mundo.x,1.-mundo.y),.001,.999)).rgb;
  if (estilo==TROVAO) {
    float luzCeu = .16*pow(max(0.,sin(tempo*1.28)),9.) + carga*.45;
    float nevoa = poeira(p*4.2+vec2(tempo*.16,0.)) * poeira(p*10.+vec2(tempo*.09,0.));
    fundo += gelo*(luzCeu*(1.-uv.y)*(.25+nevoa) + nevoa*.31*smoothstep(.63,1.,uv.y));
    fundo += vec3(.57,.8,1.)*(chuva(p,.54)+chuva(p,.92))*.48;
    float eco = .64*pow(max(0.,cos(tempo*1.62-.04)),48.);
    if (eco>.01) fundo += eco*raio(p,vec2(1.38,-.04),vec2(1.49,.40),floor(tempo*.258+.5)+11.,.53);
  } else {
    vec2 vento = vec2(.07,-.075)*tempo;
    if (estilo==TEIA) fundo += vec3(.66,.52,1.)*(chuva(p,.62)+chuva(p,1.14))*.66;
    else if (estilo==ARCANO) fundo += estrelas(giro(.04*tempo)*(p-vec2(.23,.37))*32.,.17,.044)*1.4;
    else if (estilo==ESCUDO) fundo += estrelas((p+vento*.22)*37.,.105,.048)*vec3(1.,.85,.47)*1.25;
    else fundo += matiz()*(estrelas((p-vento)*29.,.16,.058)+estrelas((p-vento*.49)*56.,.09,.045));
    fundo += matiz()*carga*.28*brilho(length(p-alvo),2.);
  }
  float pessoa = recorte(v,cam);
  vec3 cor = mix(cam,fundo,janelaAberta);
  float halo = exp(-borda*14.)*abrir;
  if (abrir>.01 && r<1.23) cor += aro(q,r,1.)*abrir;
  float energia = poder*(.36+.16*sin(tempo*3.)+carga*.47);
  float bordaCorpo = mascara ? 1.-smoothstep(.17,.93,maskAt(v,4.)) : 0.;
  vec3 pele = cam;
  pele.b -= janelaAberta*max(0.,pele.b-max(pele.r,pele.g)-.055);
  vec3 tom = estilo==TROVAO ? vec3(.77,.89,1.11) : vec3(.81)+matiz()*.19;
  pele *= mix(vec3(1.),tom,poder);
  pele += ouro*halo*.41 + matiz()*(estilo==TROVAO ? 1. : .61)*(.21*energia + .54*poder*bordaCorpo + carga*.24*exp(-length(p-alvo)*2.));
  cor = mix(cor,pele,pessoa);
  if (poder>.01) {
    vec2 eixo = olhoD.xy-olhoE.xy;
    if(length(eixo)>.025) {
      eixo = normalize(eixo);
      vec3 olhos = olhar(p,olhoE,eixo)+olhar(p,olhoD,eixo);
      if (estilo==TROVAO) cor += olhos*poder*(.80+.1*sin(tempo*4.)+carga*.33);
      else if (estilo==TEIA) {
        // A burst of short comic ink strokes around the temples.
        vec2 centroOlhos = .5*(olhoE.xy+olhoD.xy);
        vec2 v = (p-centroOlhos)/max(.08,length(olhoD.xy-olhoE.xy));
        v = vec2(dot(v,eixo),dot(v,vec2(-eixo.y,eixo.x)));
        float r = length(v);
        float aviso = carga+exp(-abs(idade-2.44)*4.);
        if (aviso>.005 && r>1.67 && r<2.64 && v.y<.1) {
          float a = atan(v.y,v.x);
          float dist = abs(setor(a+.022*sin(r*25.-tempo*13.),22.))*r;
          float risca = smoothstep(1.68,1.86,r)*(1.-smoothstep(2.06+.31*abs(sin(a*5.)),2.6,r));
          cor = mix(cor,vec3(.06,.04,.11),aviso*risca*brilho(dist,17.));
          cor += vec3(1.,.94,.84)*aviso*risca*brilho(dist,42.)*2.;
        }
      } else if (estilo!=ESCUDO) {
        float luz = estilo==FURIA ? .82 : .19;
        cor += matiz()*olhos.g*poder*(luz+carga*.56);
        if (estilo==REATOR) {
          vec2 d = p-olhoD.xy;
          float anel = brilho(length(d)-olhoD.z*1.91,720.);
          vec2 lateral = abs(d)/max(.001,olhoD.z);
          float linha = step(2.2,lateral.x)*step(lateral.x,3.8)*step(lateral.y,1.1);
          cor += matiz()*poder*linha*brilho(fract(lateral.y*3.)-.5,12.)*.7;
          cor += matiz()*poder*anel*step(.0,cos(atan(d.y,d.x+.00001)*8.+tempo*4.));
        }
      }
    }
    float seed = floor(tempo*7.);
    cor = couraca(cor,p,pessoa,poder,carga,seed);
    float lado = alvo.x<tamanho.x*.5 ? -1. : 1.;
    if (carga>.001 && estilo==TEIA) cor += tecer(p,lado);
    if (carga>.001 && estilo==ESCUDO) cor = lancar(cor,p,lado);
    if (carga>.001 && estilo==REATOR) cor += plasma(p,lado);
    if (carga>.001 && estilo==FURIA) {
      float proteger = olhoE.z>.001 ? smoothstep(3.,6.,length(p-.5*(olhoD.xy+olhoE.xy))/olhoE.z) : 1.;
      cor = mix(cor,abalo(cor,p),.08+.92*proteger);
    }
    if (carga>.001 && estilo==ARCANO) cor += selo(p-alvo);
    if (carga>.001 && estilo==TROVAO) {
      vec2 origem = vec2(alvo.x+.14*lado,-.09);
      cor += raio(p,origem,alvo,seed+2.,1.45)*carga;
      vec2 d = p-alvo;
      cor += (vec3(.75,.94,1.)*exp(-length(d)*54.)*3. + gelo*exp(-length(d)*11.)
              + gelo*exp(-abs(d.y)*290.-abs(d.x)*8.))*carga;
      for (int i=0;i<6;i++) {
        vec2 ponta = alvo+giro(float(i)*1.047+tempo*2.2)*vec2(.09+.03*sin(seed),0.);
        cor += arco(p,alvo,ponta,seed+float(i),.62)*carga;
      }
    }
    if (estilo==TROVAO || estilo==TEIA) cor += matiz()*chuva(p,1.54)*.21*poder;
  }
  return cor;
}
void main() {
  vec2 uv = vec2(vUv.x,1.-vUv.y);
  if (queda>=0.) {
    vec4 c = colapso(uv*tamanho);
    gl_FragColor = vec4(mix(cena(uv),c.rgb,c.a),1.);
  } else {
    vec3 cor = viagem(uv);
    // A dark outer edge keeps the line readable across the bright sky.
    vec3 traco = riscar(uv*tamanho);
    float forcaTraco = smoothstep(.02,.35,traco.r);
    gl_FragColor = vec4(cor*(1.-.54*forcaTraco)+traco,1.);
  }
}
`
