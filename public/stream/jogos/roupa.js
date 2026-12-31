// What the games' wardrobes agree on (faroeste/roupa.js was the first; bomba/, desenho/).
/** Heads that are props themselves: they stay, and the game's hat goes up on top. */
export const CABECA = /esponja|capuz|cranio|olho-e|plumagem|capsula|pelagem|mascara|elmo|capacete|carro|ornitorrinco|crista|diadema-orbital|gorro-de-(dobra|caranguejo)/
/** Everyday tops, which a costume may replace. */
export const COMUM = /^(camiseta|camiseta-gola-v|regata|manga-longa|camisa-social|camisa-com-gravata|camiseta-listras-largas|jaqueta-de-gola|jaqueta-ampla|jaqueta-ajustada|camiseta-com-suspensorio|cardiga-xadrez)$/
export const conta = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
