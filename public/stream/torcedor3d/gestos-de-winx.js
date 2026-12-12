import * as T from "three"
import { v, suave, TAU, curva, aro, ovo, grupo, parte } from "./formas-de-efeito.js"

const janela = (p, a, b, c, d) => suave(p, a, b) * (1 - suave(p, c, d))

export const maosDeWinx = {
  escudo_digital(p) {
    const abrir = janela(p,.12,.44,.79,.99)
    return [1,-1].map(s => v(s*(.08+.18*abrir), -.28+.11*abrir, .26+.12*abrir))
  },
  chama_do_dragao(p) {
    const disparo = janela(p,.36,.53,.72,.96)
    return [v(.21-.09*disparo,-.33,.15),v(-.19,-.30+.18*disparo,.19+.29*disparo)]
  },
  disco_solar(p) {
    const erguer = janela(p,.08,.40,.72,.98)
    return [v(.24+.14*erguer,-.31+.40*erguer,.16),v(-.17,-.30,.17)]
  },
  jardim_de_alfea(p) {
    const abrir = janela(p,.19,.61,.79,.98)
    return [1,-1].map(s => v(s*(.07+.25*abrir),-.42+.24*abrir,.20))
  },
  pulso_sonoro(p) {
    const batida = Math.sin(p*TAU*2.5), peso = janela(p,0,.18,.79,1)
    return [1,-1].map(s => v(s*.25,-.28+s*.12*batida*peso,.24-s*.07*batida*peso))
  },
  mare_de_morphix(p) {
    const onda = janela(p,.04,.23,.77,.98)
    return [1,-1].map(s => v(s*.21+.10*Math.sin(p*TAU)*onda,-.30+s*.14*Math.cos(p*TAU)*onda,.28))
  },
}

export function olharDeWinx(nome,p) {
  const peso = janela(p,.06,.27,.77,.97)
  const angulos = {
    escudo_digital: [.10,0,0], chama_do_dragao: [-.07,-.17,0], disco_solar: [-.13,.22,-.08],
    jardim_de_alfea: [.14,0,.06], pulso_sonoro: [.05,0,.12*Math.sin(p*TAU*2.5)],
    mare_de_morphix: [.08,.19*Math.sin(p*TAU),0],
  }
  return v(...angulos[nome]).multiplyScalar(peso)
}

function escudoDigital(g) {
  const tela = grupo(g)
  const celulas = [[0,0], ...Array.from({length:6},(_,i)=>[.119*Math.cos(i*TAU/6),.119*Math.sin(i*TAU/6)])]
  const hexagonos = celulas.map(([x,y],i)=>{
    const hex = grupo(tela)
    hex.position.set(x,y,0)
    const face = parte(hex,new T.CircleGeometry(.066,6,Math.PI/6),0x76d4bc)
    face.material.transparent = true
    face.material.opacity = .34
    face.material.depthWrite = false
    const pts = Array.from({length:7},(_,k)=>[.067*Math.cos((k+.5)*TAU/6),.067*Math.sin((k+.5)*TAU/6),.003])
    curva(hex,pts,.0035,i===0?0xf1ffaf:0xacfa56)
    return hex
  })
  return (p,{esquerda,direita})=>{
    tela.position.copy(esquerda).lerp(direita,.5)
    tela.position.z += .06
    hexagonos.forEach((h,i)=>h.scale.setScalar(janela(p,.14+i*.028,.32+i*.028,.77,.94)))
  }
}

function chamaDoDragao(g) {
  const fogo = grupo(g)
  for (const [i,cor] of [0xff6937,0xffb53b,0xffe896].entries()) {
    const a=i*TAU/3
    const pontos=Array.from({length:11},(_,k)=>{
      const t=k/10, r=.055*Math.sin(Math.PI*t)
      return [r*Math.cos(a+t*5),r*Math.sin(a+t*5)+.045*t*t,.32*t]
    })
    curva(fogo,pontos,.014-i*.002,cor)
  }
  return (p,{direita})=>{
    fogo.position.copy(direita)
    const avanco = suave(p,.51,.81)
    fogo.position.add(v(-.24*avanco,.09*avanco,.25*avanco))
    fogo.rotation.set(-.18,-.76,p*TAU,"YXZ")
    fogo.scale.setScalar(janela(p,.29,.52,.69,.86))
  }
}

function discoSolar(g) {
  const sol = grupo(g)
  ovo(sol,0xffdc68,0,0,0,.073,.073,.026)
  aro(sol,.097,.006,0xffab28)
  for(let i=0;i<12;i++) {
    const raio=parte(sol,new T.ConeGeometry(.013,.065,5),i%2?0xffd05b:0xffa739)
    const a=i*TAU/12
    raio.position.set(-.138*Math.sin(a),.138*Math.cos(a),0)
    raio.rotation.z=a
  }
  return (p,{esquerda})=>{
    sol.position.copy(esquerda); sol.position.y+=.12
    sol.rotation.z=p*2.4; sol.scale.setScalar(janela(p,.14,.42,.76,.94))
  }
}

function jardimDeAlfea(g) {
  const flores=[-1,0,1].map((lado,i)=>{
    const flor=grupo(g), x=.054*lado, y=.14+(i%2)*.06
    curva(flor,[[0,0,0],[x*.35,y*.55,0],[x,y,0]],.007,0x67ac64)
    for(let j=0;j<5;j++) {
      const a=j*TAU/5
      const petala=ovo(flor,i%2?0xffa1bf:0xf1b0eb,x-.027*Math.sin(a),y+.027*Math.cos(a),0,.018,.026,.012)
      petala.rotation.z=a
    }
    ovo(flor,0xffdf78,x,y,.013,.014,.014,.011)
    return flor
  })
  return (p,{direita,esquerda})=>flores.forEach((flor,i)=>{
    flor.position.copy(direita).lerp(esquerda,i*.5)
    flor.scale.setScalar(janela(p,.12+i*.06,.45+i*.07,.80,.98))
  })
}

function pulsoSonoro(g) {
  const ondas = Array.from({length:6},(_,i)=>aro(g,.13,.006,i%2?0xf5a4d5:0x9edaf5))
  return (p,{esquerda,direita})=>ondas.forEach((onda,i)=>{
    const t=(p-.13)*2.5-i*.24
    onda.visible=t>0 && t<1
    if(!onda.visible)return
    onda.position.copy(i%2?esquerda:direita)
    onda.position.z+=.29*t
    onda.scale.setScalar((.23+1.05*t)*(1-suave(t,.81,1)))
  })
}

function mareDeMorphix(g) {
  const gotas = Array.from({length:15},(_,i)=>ovo(g,i%3?0xe794dc:0xf6bee7,0,0,0,1,1,1))
  return (p,{direita,esquerda})=>gotas.forEach((gota,i)=>{
    const t=i/(gotas.length-1), fase=t*TAU+p*TAU, peso=janela(p,.08,.34,.77,.98)
    gota.position.copy(direita).lerp(esquerda,t)
    gota.position.y+=.065*Math.sin(fase)*Math.sin(t*Math.PI)
    gota.position.z+=.07*Math.sin(t*Math.PI)
    const r=(.024+.017*Math.sin(fase)**2)*peso
    gota.scale.set(r*1.3,r,r)
  })
}

export const efeitosDeWinx = {
  escudo_digital: escudoDigital, chama_do_dragao: chamaDoDragao, disco_solar: discoSolar,
  jardim_de_alfea: jardimDeAlfea, pulso_sonoro: pulsoSonoro, mare_de_morphix: mareDeMorphix,
}
