/*
 * Vozes muanlartins: the stream's voice filters, a VST 2 effect that OBS's own "VST 2.x Plug-in" filter loads on the
 * Microfone (2026-12-11, Luan: "filtros de voz que sejam engraçados", simple changes of pitch and the like, no AI).
 *
 * One chain, every stage off at its neutral value, so a voice is just a set of the 16 parameters below
 * (public/stream/vozes.js names them and holds the voices; the Filtros dock sends a voice to OBS as the filter's
 * chunk_data, which for a plug-in without chunks is the parameters as little-endian float32, base64):
 *
 *   pitch and formants (a phase vocoder, 2048-point frames every 256 samples, with the spectral envelope kept
 *   apart by cepstral smoothing, so the pitch and the formants move on their own: a squirrel moves both, a thin voice
 *   mostly the pitch), vibrato, robot (zero-phase frames: a buzz at the frame rate, 187.5 Hz at 48 kHz),
 *   ring modulation, a band (high-pass + low-pass, 24 dB/oct each), saturation, echo, room (Freeverb), and last a
 *   level match to the dry voice, so no voice is louder or quieter than his own, and the gain.
 *
 * Latency: none with pitch, formants, robot and vibrato at neutral; 2048 samples (43 ms at 48 kHz) with any of them.
 *
 * Builds (scripts/vozes/build.sh, zig cc): `vozes.dll` for Windows (exports VSTPluginMain) and `vozes-cli` for
 * Linux, which reads mono float32 on stdin and writes it on stdout, for previews: `vozes-cli tom=5 formante=2`.
 */
#include <math.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define N 2048
#define HOP 256
#define NB (N / 2 + 1)
#define LATENCY (N - HOP)
#define TWO_PI 6.283185307179586

enum {
  P_TOM, P_FORMANTE, P_ROBO, P_ANEL_HZ, P_ANEL_MIX, P_GRAVE, P_AGUDO, P_SATURACAO,
  P_ECO_MS, P_ECO_RETORNO, P_ECO_MIX, P_SALA, P_SALA_MIX, P_VIBRATO, P_VIBRATO_HZ, P_GANHO, NP
};

static const char *NOMES[NP] = {"Tom", "Formante", "Robo", "Anel Hz", "Anel mix", "Grave Hz", "Agudo Hz", "Saturacao",
                                "Eco ms", "Eco retorno", "Eco mix", "Sala", "Sala mix", "Vibrato", "Vibrato Hz", "Ganho"};
static const char *UNIDADES[NP] __attribute__((unused)) = {"st", "st", "", "Hz", "", "Hz", "Hz", "", "ms", "", "", "", "", "st", "Hz", "dB"};
/* Neutral: everything off. Tom and Formante 0 st, Grave 20 Hz, Agudo 20 kHz, Ganho 0 dB. */
static const float PADRAO[NP] = {0.5f, 0.5f, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 24.0f / 36.0f};

/* A parameter's value in its unit from the 0..1 the host keeps (vozes.js has the same mapping, `real`). */
static double real(int i, double v) {
  switch (i) {
    case P_TOM: case P_FORMANTE: return -12 + 24 * v;
    case P_ANEL_HZ: return 300 * v;
    case P_GRAVE: return 20 * pow(100, v);
    case P_AGUDO: return 500 * pow(40, v);
    case P_ECO_MS: return 1000 * v;
    case P_ECO_RETORNO: return 0.9 * v;
    case P_VIBRATO: return 3 * v;
    case P_VIBRATO_HZ: return 12 * v;
    case P_GANHO: return -24 + 36 * v;
    default: return v;
  }
}

typedef struct { double b0, b1, b2, a1, a2, z1, z2; } Biquad;

static void biquad_set(Biquad *f, int alto, double fc, double sr) {
  double w = TWO_PI * fc / sr, c = cos(w), s = sin(w), alpha = s / (2 * 0.7071), a0 = 1 + alpha;
  if (alto) { f->b0 = (1 + c) / 2; f->b1 = -(1 + c); f->b2 = (1 + c) / 2; }
  else { f->b0 = (1 - c) / 2; f->b1 = 1 - c; f->b2 = (1 - c) / 2; }
  f->b0 /= a0; f->b1 /= a0; f->b2 /= a0; f->a1 = -2 * c / a0; f->a2 = (1 - alpha) / a0;
}

static inline double biquad(Biquad *f, double x) {
  double y = f->b0 * x + f->z1;
  f->z1 = f->b1 * x - f->a1 * y + f->z2;
  f->z2 = f->b2 * x - f->a2 * y;
  return y;
}

#define NCOMB 8
#define NALL 4
static const int COMB[NCOMB] = {1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617};
static const int ALL[NALL] = {556, 441, 341, 225};

typedef struct {
  double sr;
  float p[NP];
  volatile int sujo;

  /* phase vocoder */
  float janela[N], entrada[N], saida[2 * N], acumulado[2 * N];
  float fase_antes[NB], fase_soma[NB];
  float re[N], im[N], cos_t[N / 2], sin_t[N / 2];
  int inverte[N];
  float mag[NB], freq[NB], env[NB], smag[NB], sfreq[NB];
  long pos, quadros;

  /* the rest of the chain */
  Biquad grave[2], agudo[2];
  double anel_fase;
  float *eco; int eco_tam, eco_pos;
  float *comb[NCOMB]; int comb_tam[NCOMB], comb_pos[NCOMB]; double comb_filtro[NCOMB];
  float *all[NALL]; int all_tam[NALL], all_pos[NALL];
  double nivel_seco, nivel_molhado, nivel_ganho;
  /* derived */
  double tom, formante, robo, anel_hz, anel_mix, saturacao, eco_retorno, eco_mix, sala_fb, sala_mix, vibrato,
      vibrato_hz, ganho;
  int usa_pv, usa_grave, usa_agudo, eco_atraso;
} Voz;

static void fft(Voz *v, float *re, float *im, int inversa) {
  for (int i = 0; i < N; i++) {
    int j = v->inverte[i];
    if (j > i) { float t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (int tam = 2; tam <= N; tam <<= 1) {
    int meio = tam / 2, passo = N / tam;
    for (int i = 0; i < N; i += tam)
      for (int k = 0; k < meio; k++) {
        float c = v->cos_t[k * passo], s = inversa ? v->sin_t[k * passo] : -v->sin_t[k * passo];
        int a = i + k, b = a + meio;
        float tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
  }
}

static void derivar(Voz *v) {
  v->sujo = 0;
  double r[NP];
  for (int i = 0; i < NP; i++) r[i] = real(i, v->p[i]);
  v->tom = pow(2, r[P_TOM] / 12);
  v->formante = pow(2, r[P_FORMANTE] / 12);
  v->robo = r[P_ROBO];
  v->vibrato = r[P_VIBRATO];
  v->vibrato_hz = r[P_VIBRATO_HZ];
  v->usa_pv = fabs(r[P_TOM]) > 0.01 || fabs(r[P_FORMANTE]) > 0.01 || v->robo > 0.001 || v->vibrato > 0.001;
  /* A new voice starts clean: the dock sends one each time it turns the filter on, and OBS skips a filter that's
   * off, so whatever the buffers held is from the last time (no blip of an old sentence, no old echo). */
  memset(v->entrada, 0, sizeof v->entrada); memset(v->saida, 0, sizeof v->saida);
  memset(v->acumulado, 0, sizeof v->acumulado); memset(v->fase_antes, 0, sizeof v->fase_antes);
  memset(v->fase_soma, 0, sizeof v->fase_soma); v->pos = LATENCY; v->quadros = 0;
  if (v->eco) memset(v->eco, 0, v->eco_tam * sizeof(float));
  for (int i = 0; i < NCOMB; i++) if (v->comb[i]) { memset(v->comb[i], 0, v->comb_tam[i] * sizeof(float)); v->comb_filtro[i] = 0; }
  for (int i = 0; i < NALL; i++) if (v->all[i]) memset(v->all[i], 0, v->all_tam[i] * sizeof(float));
  memset(v->grave, 0, sizeof v->grave); memset(v->agudo, 0, sizeof v->agudo);
  v->nivel_seco = v->nivel_molhado = 0; v->nivel_ganho = 1;
  v->anel_hz = r[P_ANEL_HZ];
  v->anel_mix = v->anel_hz > 0.5 ? r[P_ANEL_MIX] : 0;
  v->usa_grave = r[P_GRAVE] > 21;
  v->usa_agudo = r[P_AGUDO] < 19900 && r[P_AGUDO] < v->sr * 0.45;
  for (int k = 0; k < 2; k++) {  /* the coefficients only: derivar cleared the state above */
    if (v->usa_grave) biquad_set(&v->grave[k], 1, r[P_GRAVE], v->sr);
    if (v->usa_agudo) biquad_set(&v->agudo[k], 0, r[P_AGUDO], v->sr);
  }
  v->saturacao = r[P_SATURACAO];
  v->eco_atraso = (int)(r[P_ECO_MS] / 1000 * v->sr);
  if (v->eco_atraso >= v->eco_tam) v->eco_atraso = v->eco_tam - 1;
  v->eco_retorno = r[P_ECO_RETORNO];
  v->eco_mix = v->eco_atraso > 0 ? r[P_ECO_MIX] : 0;
  v->sala_fb = 0.7 + 0.28 * r[P_SALA];
  v->sala_mix = r[P_SALA_MIX];
  v->ganho = pow(10, r[P_GANHO] / 20);
}

static void voz_taxa(Voz *v, double sr) {
  v->sr = sr;
  free(v->eco);
  v->eco_tam = (int)(sr * 1.05) + 1;
  v->eco = calloc(v->eco_tam, sizeof(float));
  v->eco_pos = 0;
  for (int i = 0; i < NCOMB; i++) {
    free(v->comb[i]);
    v->comb_tam[i] = (int)(COMB[i] * sr / 44100);
    v->comb[i] = calloc(v->comb_tam[i], sizeof(float));
    v->comb_pos[i] = 0; v->comb_filtro[i] = 0;
  }
  for (int i = 0; i < NALL; i++) {
    free(v->all[i]);
    v->all_tam[i] = (int)(ALL[i] * sr / 44100);
    v->all[i] = calloc(v->all_tam[i], sizeof(float));
    v->all_pos[i] = 0;
  }
  derivar(v);
}

static Voz *voz_nova(double sr) {
  Voz *v = calloc(1, sizeof(Voz));
  for (int i = 0; i < NP; i++) v->p[i] = PADRAO[i];
  for (int i = 0; i < N; i++) {
    v->janela[i] = (float)(0.5 - 0.5 * cos(TWO_PI * i / N));
    int j = 0;
    for (int b = 1, k = i; b < N; b <<= 1, k >>= 1) j = (j << 1) | (k & 1);
    v->inverte[i] = j;
  }
  for (int k = 0; k < N / 2; k++) { v->cos_t[k] = (float)cos(TWO_PI * k / N); v->sin_t[k] = (float)sin(TWO_PI * k / N); }
  v->nivel_ganho = 1;
  voz_taxa(v, sr);
  return v;
}

__attribute__((unused)) static void voz_libera(Voz *v) {
  free(v->eco);
  for (int i = 0; i < NCOMB; i++) free(v->comb[i]);
  for (int i = 0; i < NALL; i++) free(v->all[i]);
  free(v);
}

/* The spectral envelope of v->mag into v->env: the log spectrum's cepstrum cut below the voice's shortest pitch
 * period (~1.2 ms), back to a spectrum. */
static void envelope(Voz *v) {
  float *re = v->re, *im = v->im;
  for (int k = 0; k < NB; k++) { re[k] = logf(v->mag[k] + 1e-6f); im[k] = 0; }
  for (int k = NB; k < N; k++) { re[k] = re[N - k]; im[k] = 0; }
  fft(v, re, im, 1);
  int corte = (int)(v->sr * 0.0012);
  if (corte > N / 2 - 1) corte = N / 2 - 1;
  for (int n = 0; n < N; n++) {
    double c = re[n] / N;
    int q = n <= N / 2 ? n : N - n;
    re[n] = q <= corte ? (float)c : 0;
    im[n] = 0;
  }
  fft(v, re, im, 0);
  for (int k = 0; k < NB; k++) v->env[k] = expf(re[k]);
}

static float env_em(Voz *v, double k) {
  if (k <= 0) return v->env[0];
  if (k >= NB - 1) return v->env[NB - 1] * 0.1f;
  int i = (int)k;
  double f = k - i;
  return (float)(v->env[i] * (1 - f) + v->env[i + 1] * f);
}

/* One frame: v->entrada (the last N samples) analysed, moved, resynthesised into v->acumulado. */
static void quadro(Voz *v) {
  const double esperado = TWO_PI * HOP / N;
  float *re = v->re, *im = v->im;
  for (int i = 0; i < N; i++) { re[i] = v->entrada[i] * v->janela[i]; im[i] = 0; }
  fft(v, re, im, 0);
  for (int k = 0; k < NB; k++) {
    double m = sqrt((double)re[k] * re[k] + (double)im[k] * im[k]), fase = atan2(im[k], re[k]);
    double d = fase - v->fase_antes[k] - k * esperado;
    v->fase_antes[k] = (float)fase;
    d -= TWO_PI * floor(d / TWO_PI + 0.5);
    v->mag[k] = (float)(2 * m);
    v->freq[k] = (float)(k + d / esperado);
  }
  double tom = v->tom;
  if (v->vibrato > 0)
    tom *= pow(2, v->vibrato * sin(TWO_PI * v->vibrato_hz * v->quadros * HOP / v->sr) / 12);
  double formante = v->formante;  /* vibrato moves the voice, not the mouth */
  int corrige = fabs(formante - tom) > 1e-3;
  if (corrige) envelope(v);
  memset(v->smag, 0, sizeof v->smag);
  memset(v->sfreq, 0, sizeof v->sfreq);
  for (int k = 0; k < NB; k++) {
    int j = (int)(k * tom + 0.5);
    if (j >= NB) break;
    double m = v->mag[k];
    if (corrige) {
      double g = env_em(v, j / formante) / (v->env[k] + 1e-9);
      if (g > 8) g = 8;  /* no more than +18 dB: noise in a deep valley stays noise */
      m *= g;
    }
    v->smag[j] += (float)m;
    v->sfreq[j] = (float)(v->freq[k] * tom);
  }
  double robo = v->robo;
  for (int k = 0; k < NB; k++) {
    v->fase_soma[k] += (float)(v->sfreq[k] * esperado);
    v->fase_soma[k] -= (float)(TWO_PI * floor(v->fase_soma[k] / TWO_PI));
  }
  /* normal resynthesis */
  float tmp[N];
  int vezes = robo < 1 ? 1 : 0;
  if (vezes) {
    for (int k = 0; k < NB; k++) { re[k] = v->smag[k] * cosf(v->fase_soma[k]); im[k] = v->smag[k] * sinf(v->fase_soma[k]); }
    for (int k = NB; k < N; k++) { re[k] = re[N - k]; im[k] = -im[N - k]; }
    fft(v, re, im, 1);
    for (int i = 0; i < N; i++) tmp[i] = re[i] * (float)(1 - robo);
  } else memset(tmp, 0, sizeof tmp);
  if (robo > 0) {  /* every bin at phase 0 (pulse in the middle of the frame): one buzz per hop */
    for (int k = 0; k < NB; k++) { re[k] = (k & 1) ? -v->smag[k] : v->smag[k]; im[k] = 0; }
    for (int k = NB; k < N; k++) { re[k] = re[N - k]; im[k] = 0; }
    fft(v, re, im, 1);
    for (int i = 0; i < N; i++) tmp[i] += re[i] * (float)robo;
  }
  /* the inverse FFT's N, the magnitudes' 2 above, and Hann twice at 8x overlap summing to 3 */
  const float escala = 1.0f / (6.0f * N);
  for (int i = 0; i < N; i++) v->acumulado[i] += tmp[i] * v->janela[i] * escala;
  v->quadros++;
}

static inline double pv_amostra(Voz *v, double x) {
  /* Bernsee's streaming: a FIFO of N, a frame every HOP, output LATENCY samples late */
  v->entrada[v->pos] = (float)x;
  double y = v->saida[v->pos - LATENCY];
  v->pos++;
  if (v->pos >= N) {
    v->pos = LATENCY;
    quadro(v);
    for (int i = 0; i < HOP; i++) v->saida[i] = v->acumulado[i];
    memmove(v->acumulado, v->acumulado + HOP, (2 * N - HOP) * sizeof(float));
    memset(v->acumulado + 2 * N - HOP, 0, HOP * sizeof(float));
    memmove(v->entrada, v->entrada + HOP, LATENCY * sizeof(float));
  }
  return y;
}

static void voz_processa(Voz *v, const float *in, float *out, int n) {
  if (v->sujo) derivar(v);
  const double ataque = 1 - exp(-1 / (0.4 * v->sr)), aj = 1 - exp(-1 / (0.25 * v->sr));
  for (int i = 0; i < n; i++) {
    double seco = in[i], x = seco;
    if (v->usa_pv) x = pv_amostra(v, x);
    if (v->anel_mix > 0) {
      x *= (1 - v->anel_mix) + v->anel_mix * sin(v->anel_fase);
      v->anel_fase += TWO_PI * v->anel_hz / v->sr;
      if (v->anel_fase > TWO_PI) v->anel_fase -= TWO_PI;
    }
    for (int k = 0; k < 2; k++) {
      if (v->usa_grave) x = biquad(&v->grave[k], x);
      if (v->usa_agudo) x = biquad(&v->agudo[k], x);
    }
    if (v->saturacao > 0) {
      double g = 1 + 40 * v->saturacao;
      x = tanh(g * x) / g;
    }
    if (v->eco_mix > 0) {
      int ler = v->eco_pos - v->eco_atraso;
      if (ler < 0) ler += v->eco_tam;
      double d = v->eco[ler];
      v->eco[v->eco_pos] = (float)(x + v->eco_retorno * d);
      if (++v->eco_pos >= v->eco_tam) v->eco_pos = 0;
      x += v->eco_mix * d;
    }
    if (v->sala_mix > 0) {
      double entra = x * 0.015, sai = 0;
      for (int c = 0; c < NCOMB; c++) {
        float *b = v->comb[c];
        double o = b[v->comb_pos[c]];
        v->comb_filtro[c] = o * 0.7 + v->comb_filtro[c] * 0.3;
        b[v->comb_pos[c]] = (float)(entra + v->comb_filtro[c] * v->sala_fb);
        if (++v->comb_pos[c] >= v->comb_tam[c]) v->comb_pos[c] = 0;
        sai += o;
      }
      for (int a = 0; a < NALL; a++) {
        float *b = v->all[a];
        double o = b[v->all_pos[a]];
        b[v->all_pos[a]] = (float)(sai + o * 0.5);
        sai = o - sai;
        if (++v->all_pos[a] >= v->all_tam[a]) v->all_pos[a] = 0;
      }
      x += v->sala_mix * sai * 3;
    }
    /* level match: the wet's loudness follows the dry's while he speaks (held in silence, so tails don't swell) */
    v->nivel_seco += ataque * (seco * seco - v->nivel_seco);
    v->nivel_molhado += ataque * (x * x - v->nivel_molhado);
    if (v->nivel_seco > 1e-6 && v->nivel_molhado > 1e-9) {
      double alvo = sqrt(v->nivel_seco / v->nivel_molhado);
      if (alvo > 4) alvo = 4;
      if (alvo < 0.25) alvo = 0.25;
      v->nivel_ganho += aj * (alvo - v->nivel_ganho);
    }
    x *= v->nivel_ganho * v->ganho;
    if (x > 0.95) x = 0.95 + 0.05 * tanh((x - 0.95) / 0.05);
    else if (x < -0.95) x = -0.95 + 0.05 * tanh((x + 0.95) / 0.05);
    out[i] = (float)x;
  }
}

/* ------------------------------------------------------------------------------------------------- VST 2 ---- */
#ifdef VST
typedef struct AEffect AEffect;
typedef intptr_t (*Dispatcher)(AEffect *, int32_t, int32_t, intptr_t, void *, float);
typedef intptr_t (*HostCallback)(AEffect *, int32_t, int32_t, intptr_t, void *, float);
struct AEffect {
  int32_t magic;
  Dispatcher dispatcher;
  void (*process)(AEffect *, float **, float **, int32_t);
  void (*setParameter)(AEffect *, int32_t, float);
  float (*getParameter)(AEffect *, int32_t);
  int32_t numPrograms, numParams, numInputs, numOutputs, flags;
  intptr_t resvd1, resvd2;
  int32_t initialDelay, realQualities, offQualities;
  float ioRatio;
  void *object, *user;
  int32_t uniqueID, version;
  void (*processReplacing)(AEffect *, float **, float **, int32_t);
  void (*processDoubleReplacing)(AEffect *, double **, double **, int32_t);
  char future[56];
};

typedef struct { AEffect fx; Voz *voz; float sobra[8192]; } Plugin;

#define FOURCC(a, b, c, d) (((int32_t)(a) << 24) | ((int32_t)(b) << 16) | ((int32_t)(c) << 8) | (int32_t)(d))

static void copia(char *dst, const char *src, int max) { strncpy(dst, src, max - 1); dst[max - 1] = 0; }

static intptr_t despacha(AEffect *fx, int32_t op, int32_t idx, intptr_t val, void *ptr, float opt) {
  Plugin *pl = (Plugin *)fx->object;
  (void)val;
  switch (op) {
    case 1: /* effClose */ voz_libera(pl->voz); free(pl); return 0;
    case 6: /* effGetParamLabel */ if (idx >= 0 && idx < NP) copia(ptr, UNIDADES[idx], 8); return 0;
    case 7: /* effGetParamDisplay */
      if (idx >= 0 && idx < NP) {
        double r = real(idx, pl->voz->p[idx]);
        char s[32];
        snprintf(s, sizeof s, idx == P_GRAVE || idx == P_AGUDO || idx == P_ECO_MS ? "%.0f" : "%.2f", r);
        copia(ptr, s, 8);
      }
      return 0;
    case 8: /* effGetParamName */ if (idx >= 0 && idx < NP) copia(ptr, NOMES[idx], 32); return 0;
    case 10: /* effSetSampleRate */ voz_taxa(pl->voz, opt > 0 ? opt : 48000); return 0;
    case 45: /* effGetEffectName */ copia(ptr, "Vozes muanlartins", 32); return 1;
    case 47: /* effGetVendorString */ copia(ptr, "muanlartins", 64); return 1;
    case 48: /* effGetProductString */ copia(ptr, "Vozes muanlartins", 64); return 1;
    case 49: /* effGetVendorVersion */ return 1;
    case 26: /* effCanBeAutomated */ return 1;
    case 35: /* effGetPlugCategory: kPlugCategEffect */ return 1;
    case 58: /* effGetVstVersion */ return 2400;
    default: return 0;
  }
}

static void define(AEffect *fx, int32_t i, float v) {
  Plugin *pl = (Plugin *)fx->object;
  if (i < 0 || i >= NP) return;
  pl->voz->p[i] = v < 0 ? 0 : v > 1 ? 1 : v;
  pl->voz->sujo = 1;
}

static float le(AEffect *fx, int32_t i) {
  Plugin *pl = (Plugin *)fx->object;
  return i >= 0 && i < NP ? pl->voz->p[i] : 0;
}

/* The left channel in (the mic is mono; OBS hands it as two equal ones), the voice out on both. The host's arrays
 * are its own: walk them with local pointers. */
static void processa(AEffect *fx, float **in, float **out, int32_t n) {
  Plugin *pl = (Plugin *)fx->object;
  const float *x = in[0];
  float *e = out[0], *d = out[1];
  while (n > 0) {
    int m = n > 8192 ? 8192 : n;
    memcpy(pl->sobra, x, m * sizeof(float));  /* in may be out */
    voz_processa(pl->voz, pl->sobra, e, m);
    memcpy(d, e, m * sizeof(float));
    x += m; e += m; d += m; n -= m;
  }
}

static void processa_velho(AEffect *fx, float **in, float **out, int32_t n) { processa(fx, in, out, n); }

__declspec(dllexport) AEffect *VSTPluginMain(HostCallback host) {
  (void)host;
  Plugin *pl = calloc(1, sizeof(Plugin));
  pl->voz = voz_nova(48000);
  AEffect *fx = &pl->fx;
  fx->magic = FOURCC('V', 's', 't', 'P');
  fx->dispatcher = despacha;
  fx->process = processa_velho;
  fx->setParameter = define;
  fx->getParameter = le;
  fx->numPrograms = 0;
  fx->numParams = NP;
  fx->numInputs = 2;
  fx->numOutputs = 2;
  fx->flags = 1 << 4; /* effFlagsCanReplacing; no chunks, so OBS keeps the parameters themselves */
  fx->ioRatio = 1;
  fx->object = pl;
  fx->uniqueID = FOURCC('m', 'V', 'o', 'z');
  fx->version = 1;
  fx->processReplacing = processa;
  return fx;
}
#endif

/* ---------------------------------------------------------------------------------------------- preview ---- */
#ifdef CLI
#include <stdio.h>
int main(int argc, char **argv) {
  double sr = 48000;
  Voz *v = voz_nova(sr);
  for (int a = 1; a < argc; a++) {
    char *eq = strchr(argv[a], '=');
    if (!eq) continue;
    *eq = 0;
    double alvo = atof(eq + 1);
    int achou = 0;
    for (int i = 0; i < NP; i++) {
      char nome[32]; int n = 0;
      for (const char *c = NOMES[i]; *c && n < 31; c++) nome[n++] = *c == ' ' ? '_' : (*c >= 'A' && *c <= 'Z' ? *c + 32 : *c);
      nome[n] = 0;
      if (strcmp(nome, argv[a])) continue;
      /* invert real() by bisection: every mapping is monotonic */
      double lo = 0, hi = 1;
      int sobe = real(i, 1) > real(i, 0);
      for (int it = 0; it < 60; it++) { double m = (lo + hi) / 2; if ((real(i, m) < alvo) == sobe) lo = m; else hi = m; }
      v->p[i] = (float)((lo + hi) / 2);
      achou = 1;
    }
    if (!achou) { fprintf(stderr, "parâmetro desconhecido: %s\n", argv[a]); return 2; }
  }
  v->sujo = 1;
  float in[4096], out[4096];
  size_t n;
  while ((n = fread(in, sizeof(float), 4096, stdin)) > 0) {
    voz_processa(v, in, out, (int)n);
    fwrite(out, sizeof(float), n, stdout);
  }
  return 0;
}
#endif
