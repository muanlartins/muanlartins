import * as T from "three"
import { v, suave, TAU, curva, ovo, grupo, parte } from "./formas-de-efeito.js"

const janela = (p, a, b, c, d) => suave(p, a, b) * (1 - suave(p, c, d))

export const maosDaVila = {
  ora_veja_so(p) {
    const apontar = janela(p,.22,.45,.72,.94)
    return [v(.19,-.31,.09), v(-.18-.08*apontar,-.31+.32*apontar,.15+.22*apontar)]
  },
  sem_querer_querendo(p) {
    const juntar = janela(p,.05,.26,.75,.97), mexer = .025*Math.sin(3*TAU*p)*juntar
    return [v(.17-.13*juntar,-.34+.08*juntar+mexer,.20),v(-.17+.13*juntar,-.34+.08*juntar-mexer,.21)]
  },
  bola_quadrada(p) {
    const alto = janela(p,.10,.38,.71,.94)
    return [v(.145,-.34+.24*alto,.28),v(-.145,-.34+.24*alto,.28)]
  },
  choro_da_chiquinha(p) {
    const choro = janela(p,.05,.25,.79,.98)
    return [1,-1].map(s=>v(s*(.20-.10*choro),-.34+(.34+.022*Math.sin(p*TAU*4+s))*choro,.19+.06*choro))
  },
}

export function olharDaVila(nome, p) {
  const ativo=janela(p,.05,.24,.78,.98)
  switch (nome) {
    case "ora_veja_so": return v(-.12,.24*Math.sin(p*TAU*2),-.09).multiplyScalar(ativo)
    case "sem_querer_querendo": return v(.23,-.28+.10*Math.sin(p*TAU*2),.15).multiplyScalar(ativo)
    case "bola_quadrada": return v(-.12,.18,.08).multiplyScalar(ativo)
    case "choro_da_chiquinha": return v(-.16,.05,.10*Math.sin(p*TAU*4)).multiplyScalar(ativo)
  }
}

function indignacao(g) {
  const sinais = [-1,1].map(s=>curva(g,[[0,0,0],[s*.016,.028,0],[s*.042,.047,0]],.005,0xe7a051))
  return (p,{cabeca})=>sinais.forEach((m,i)=>{
    m.position.copy(cabeca).add(v(-.24+i*.05,.22+i*.028,.09))
    m.scale.setScalar(janela(p,.26+i*.045,.34+i*.045,.47,.60))
  })
}
function semGraca(g) {
  const gota=ovo(g,0x78c8db,0,0,0,.018,.032,.012)
  return (p,{cabeca})=>{
    gota.position.copy(cabeca).add(v(.24,.21-.13*suave(p,.30,.74),.12))
    gota.visible=p>.29 && p<.75
  }
}
function bolaQuadrada(g) {
  const bola=grupo(g)
  const geom=new T.BoxGeometry(.225,.225,.225)
  parte(bola,geom,0xf8c648)
  for (const s of [-1,1]) {
    const faixa = parte(bola,new T.BoxGeometry(.077,.228,.228),s>0?0x578fca:0xd15a43)
    faixa.position.x=s*.072
  }
  return (p,{esquerda,direita})=>{
    bola.position.copy(esquerda).lerp(direita,.5)
    bola.rotation.set(.14,.23,.045*Math.sin(p*TAU))
    bola.scale.setScalar(janela(p,.02,.16,.80,.97))
  }
}
function lagrimas(g) {
  const gotas=Array.from({length:6},()=>ovo(g,0x76bddc,0,0,0,.012,.022,.012))
  return (p,{cabeca})=>gotas.forEach((m,i)=>{
    const t=p*3-i*.35, s=i%2 ? 1 : -1
    m.visible=t>0 && t<1 && p>.20 && p<.84
    m.position.copy(cabeca).add(v(s*(.13+.13*t),.06-.23*t*t,.21+.03*t))
  })
}
export const efeitosDaVila = { ora_veja_so: indignacao, sem_querer_querendo: semGraca, bola_quadrada: bolaQuadrada, choro_da_chiquinha: lagrimas }
