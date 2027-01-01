/**
 * The viewer's profile at /perfil (/profile): an editor in tabs beside a live preview (their fan on the stand and their
 * card), saving each part on its own. The fan's options themselves are in public/stream/torcedor.js; these are their
 * names. Copy is a draft for Luan.
 */
export const profile = {
  title: { pt: "Perfil", en: "Profile" },
  description: {
    pt: "Monta o seu torcedor pra arquibancada da live e o cartão que aparece no seu nome em todo o site.",
    en: "Build your fan for the live's stand and the card that shows on your name across the site.",
  },
  signIn: { pt: "Entrar com a Twitch", en: "Sign in with Twitch" },
  signInNote: {
    pt: "Pra salvar o seu torcedor e montar o seu cartão. Sem entrar, dá pra montar e ver.",
    en: "To save your fan and make your card. Without signing in, you can build and preview.",
  },
  signedInAs: { pt: "Entrou como", en: "Signed in as" },
  myPage: { pt: "Ver minha página", en: "See my page" },
  signOut: { pt: "Sair", en: "Sign out" },
  /** Only for the channel's own account. */
  agenda: { pt: "Editar a agenda das lives", en: "Edit the lives' schedule" },
  soon: { pt: "Salvar ainda não está ligado: dá pra montar e ver.", en: "Saving isn't on yet: you can build and preview." },
  loading: { pt: "Carregando o seu perfil…", en: "Loading your profile…" },
  loadError: { pt: "Não deu pra carregar o seu perfil.", en: "Couldn't load your profile." },
  you: { pt: "você", en: "you" },

  tabs: {
    label: { pt: "Partes do perfil", en: "Parts of the profile" },
    torcedor: { pt: "Torcedor", en: "Fan" },
    cartao: { pt: "Cartão", en: "Card" },
    bolinha: { pt: "Bolinha e loadout", en: "Ball and loadout" },
    /** The same tab while Valorant is archived (lib/game.ts), with no loadout in it. */
    bolinhaSo: { pt: "Bolinha", en: "Ball" },
    contas: { pt: "Contas", en: "Accounts" },
    sigma: { pt: "Σ e medalhas", en: "Σ and medals" },
  },

  /** The preview beside the tabs. */
  preview: {
    stand: { pt: "O seu torcedor na arquibancada", en: "Your fan in the stand" },
    card: { pt: "O seu cartão, como aparece no seu nome", en: "Your card, as it shows on your name" },
    try: { pt: "Testar", en: "Try" },
    goal: { pt: "Gol nosso", en: "Our goal" },
    against: { pt: "Gol deles", en: "Their goal" },
    arrive: { pt: "Chegada", en: "Arrival" },
  },

  // The fan's save bar.
  save: { pt: "Salvar", en: "Save" },
  saving: { pt: "Salvando…", en: "Saving…" },
  saved: { pt: "Salvo. Com a live no ar, em até 2 minutos você aparece assim.", en: "Saved. With the live on, you'll look like this within 2 minutes." },
  unsaved: { pt: "Alterações não salvas", en: "Unsaved changes" },
  error: { pt: "Não deu pra salvar. Tenta de novo.", en: "Couldn't save. Try again." },
  expired: { pt: "A Twitch pediu pra você entrar de novo.", en: "Twitch asked you to sign in again." },
  /** The note on a character Luan made for them, once. TODO(Luan): the wording. */
  gift: {
    pt: "Surpresa! O Luan fez um personagem sob medida pra você. Ele já tá no seu cartão e na arquibancada da live. Se preferir o de antes, é só voltar ao padrão aqui embaixo.",
    en: "Surprise! Luan made a character just for you. It's already on your card and in the stream's stand. If you'd rather keep the old one, go back to the default below.",
  },
  giftOk: { pt: "Valeu, Luan!", en: "Thanks, Luan!" },
  reset: { pt: "Voltar ao padrão", en: "Back to default" },
  erase: { pt: "Apagar meu torcedor", en: "Delete my fan" },
  confirmErase: { pt: "Apagar mesmo? Clica de novo", en: "Delete for real? Click again" },
  erased: { pt: "Apagado. Na live você volta ao torcedor padrão.", en: "Deleted. In the live you're back to the default fan." },

  groups: {
    look: { pt: "Visual", en: "Look" },
    live: { pt: "Na live", en: "In the live" },
    team: { pt: "Time do coração", en: "Your team" },
    teamHint: { pt: "Veste as cores da camisa, sem escudo.", en: "Wears the shirt's colours, no crest." },
    teamNone: { pt: "Nenhum", en: "None" },
    teamOther: { pt: "Outro time", en: "Another team" },
    teamName: { pt: "Nome do time", en: "Team name" },
    colors: { pt: "Cores", en: "Colours" },
    color: { pt: "Corpo", en: "Body" },
    detail: { pt: "Detalhe", en: "Detail" },
    third: { pt: "Terceira cor", en: "Third colour" },
    head: { pt: "Cabeça", en: "Head" },
    outfit: { pt: "Roupa", en: "Outfit" },
    number: { pt: "Número", en: "Number" },
    accessory: { pt: "Acessório", en: "Accessory" },
    celebration: { pt: "Comemoração", en: "Celebration" },
    celebrationHint: { pt: "No gol nosso.", en: "When we score." },
    phrase: { pt: "Grito de chegada", en: "Arrival shout" },
    phraseHint: { pt: "Num balão, quando você chega na arquibancada.", en: "In a balloon, when you arrive in the stand." },
    stickers: { pt: "Stickers", en: "Stickers" },
    stickersHint: { pt: "Até 3 em cada. Saem voando do seu torcedor.", en: "Up to 3 each. They fly out of your fan." },
    onGoal: { pt: "Gol nosso", en: "Our goal" },
    onAgainst: { pt: "Gol deles", en: "Their goal" },
    otherEmoji: { pt: "Outro emoji", en: "Other emoji" },
  },

  freeColor: { pt: "Qualquer cor", en: "Any colour" },

  /** The card (lib/viewer.ts): the same everywhere on the site and on top of their page. */
  card: {
    banner: { pt: "Banner", en: "Banner" },
    photo: { pt: "Foto", en: "Photo" },
    upload: { pt: "Enviar imagem", en: "Upload a picture" },
    change: { pt: "Trocar", en: "Change" },
    bannerOff: { pt: "Usar as cores", en: "Use the colours" },
    photoOff: { pt: "Usar a da Twitch", en: "Use Twitch's" },
    bannerHint: { pt: "Sem banner, valem as suas cores.", en: "Without a banner, your colours show." },
    photoHint: { pt: "Sem foto, vale a da Twitch.", en: "Without a photo, Twitch's shows." },
    pictureError: { pt: "Não deu pra usar essa imagem. Tenta outra.", en: "That picture didn't work. Try another." },
    pictureBig: { pt: "Essa imagem ficou pesada demais. Tenta outra.", en: "That picture came out too heavy. Try another." },
    picturesNow: { pt: "Banner e foto valem na hora.", en: "The banner and photo apply at once." },
    cropBanner: { pt: "Ajusta o banner", en: "Frame the banner" },
    cropPhoto: { pt: "Ajusta a foto", en: "Frame the photo" },
    cropHint: { pt: "Arrasta pra posicionar. A roda do mouse ou a barra dá zoom.", en: "Drag to place it. The mouse wheel or the bar zooms." },
    zoom: { pt: "Zoom", en: "Zoom" },
    zoomIn: { pt: "Mais zoom", en: "Zoom in" },
    zoomOut: { pt: "Menos zoom", en: "Zoom out" },
    cancel: { pt: "Cancelar", en: "Cancel" },
    usePicture: { pt: "Usar", en: "Use it" },
    sending: { pt: "Enviando…", en: "Uploading…" },
    colors: { pt: "Cores", en: "Colours" },
    free: { pt: "Suas cores", en: "Your colours" },
    pronouns: { pt: "Pronomes", en: "Pronouns" },
    pronounsHint: { pt: "ele/dele, ela/dela…", en: "he/him, she/her…" },
    about: { pt: "Sobre mim", en: "About me" },
    aboutHint: { pt: "Passa pelo filtro de palavras do Pix.", en: "It goes through the Pix's word filter." },
    game: { pt: "Seu jogo", en: "Your game" },
    noGame: { pt: "Nenhum", en: "None" },
    save: { pt: "Salvar o cartão", en: "Save the card" },
    saved: { pt: "Salvo. O seu cartão já aparece assim no seu nome.", en: "Saved. Your card already shows like this on your name." },
    signIn: { pt: "Pra montar o seu cartão: banner, foto, cores e o que você quiser contar.", en: "To make your card: banner, photo, colours and whatever you want to say." },
  },

  /** Their ball in the minigames and their dream loadout (hidden while Valorant is archived): each is picked on its own page. */
  extras: {
    duel: { pt: "Duelo de bolinhas", en: "Ball duel" },
    random: { pt: "Classe sorteada a cada duelo", en: "A class drawn each duel" },
    pick: { pt: "Escolher a minha bolinha", en: "Pick my ball" },
    race: { pt: "Corrida de bolinhas", en: "Marble race" },
    raceHint: { pt: "Feita do seu torcedor: muda quando ele muda.", en: "Made from your fan: it changes when they do." },
    raceSee: { pt: "Ver a corrida", en: "See the race" },
    loadout: { pt: "Loadout dos sonhos no Valorant", en: "Dream Valorant loadout" },
    loadoutCount: { pt: "{n} armas com skin", en: "{n} weapons with a skin" },
    loadoutNone: { pt: "Nenhuma arma ainda.", en: "No weapon yet." },
    build: { pt: "Montar o meu", en: "Build mine" },
    edit: { pt: "Editar o meu", en: "Edit mine" },
  },

  /** Their accounts: Twitch (who they are) and the Discord server (lib/discord.ts). */
  twitch: {
    title: { pt: "Twitch", en: "Twitch" },
    hint: { pt: "O site só fica sabendo o seu nome da Twitch, que é o nome do torcedor.", en: "The site only learns your Twitch name, which is your fan's name." },
  },
  discord: {
    title: { pt: "Discord", en: "Discord" },
    hint: { pt: "Entra no servidor com o seu rank como cargo. Ele sobe sozinho com os seus Σ.", en: "Join the server with your rank as a role. It climbs by itself with your Σ." },
    connect: { pt: "Conectar o Discord", en: "Connect Discord" },
    connecting: { pt: "Conectando…", en: "Connecting…" },
    linked: { pt: "Conectado como", en: "Connected as" },
    joined: { pt: "Pronto: você entrou no servidor com o seu rank.", en: "Done: you joined the server with your rank." },
    updated: { pt: "Pronto: o seu rank chegou no servidor.", en: "Done: your rank reached the server." },
    open: { pt: "Abrir o servidor", en: "Open the server" },
    unlink: { pt: "Desconectar", en: "Disconnect" },
    error: { pt: "Não deu pra conectar:", en: "Couldn't connect:" },
    refused: { pt: "O Discord não deixou. Tenta de novo.", en: "Discord didn't allow it. Try again." },
    signInFirst: { pt: "Entra com a Twitch primeiro pra conectar o Discord.", en: "Sign in with Twitch first to connect Discord." },
  },

  /** Their birthday, for the live's party (birthday-card.tsx; the chat's !aniversario does the same). Copy is a draft for Luan. */
  birthday: {
    title: { pt: "Aniversário", en: "Birthday" },
    hint: {
      pt: "No dia, a live pode fazer a festa pra você, com bolo e parabéns. Só o dia e o mês ficam guardados, e só o canal vê.",
      en: "On the day, the live may throw you a party, with cake and all. Only the day and month are kept, and only the channel sees them.",
    },
    day: { pt: "Dia", en: "Day" },
    month: { pt: "Mês", en: "Month" },
    months: {
      pt: "janeiro,fevereiro,março,abril,maio,junho,julho,agosto,setembro,outubro,novembro,dezembro",
      en: "January,February,March,April,May,June,July,August,September,October,November,December",
    },
    save: { pt: "Salvar", en: "Save" },
    saved: { pt: "Salvo.", en: "Saved." },
    erase: { pt: "Apagar", en: "Erase" },
    error: { pt: "Não deu pra salvar. Tenta de novo.", en: "Couldn't save. Try again." },
  },

  sigma: {
    what: {
      pt: "Σ, os pontos do site, vêm de assistir às lives no chat. Nunca se gastam nem se perdem.",
      en: "Σ, the site's points, come from watching the lives in the chat. They're never spent or lost.",
    },
    how: { pt: "Como funciona", en: "How it works" },
    /** Σ lock nothing (Luan, 2026-11-23); what may come later stays unnamed. */
    howText: {
      pt: "1 Σ por minuto no chat com a live no ar, mais 10 por live e 5 por live seguida (até 50). Ganhar uma partida da torcida dá 5, o bolão dá 10 e cada real no Pix dá 10. Eles viram o seu rank, com o emblema do lado do seu nome, e a sua ordem na arquibancada e no ranking da torcida: quem tem mais fica mais na frente e, com mais de 20 pessoas no chat, garante lugar. Montar o torcedor e o cartão, com qualquer cor, é pra todo mundo, sem precisar de Σ. Mais pra frente, eles podem liberar umas coisas exclusivas.",
      en: "1 Σ a minute in the chat while the live is on, plus 10 per live and 5 per live in a row (up to 50). Winning a viewers' match gives 5, the predictions 10 and each real sent by Pix 10. They become your rank, with its emblem by your name, and your order in the stand and in the crowd's ranking: whoever has more stands further in front and, with more than 20 people in the chat, gets a place. Building your fan and card, in any colour, is for everyone, no Σ needed. Later on, they may unlock a few exclusive things.",
    },
    /** Where a total came from (sigma-origins.tsx). Copy is a draft for Luan. */
    origins: {
      title: { pt: "De onde vieram", en: "Where they came from" },
      /** Under the public bars, about "Lives seguidas e outros". */
      rest: {
        pt: "“Lives seguidas e outros” junta o bônus por lives seguidas com os Σ de Pix que não aparecem aqui separados e os de antes de o site guardar cada origem.",
        en: "“Lives in a row and others” joins the bonus for lives in a row with the Σ from Pix that aren't shown apart here and those from before the site kept each source.",
      },
      /** On your own, on /perfil. */
      own: {
        pt: "O bônus de lives seguidas é calculado pelo que sobra do total, e pode incluir uma vitória ou um bolão de antes de o site guardar cada origem. O valor total dos seus Pix só você vê.",
        en: "The bonus for lives in a row is worked out from what's left of the total, and may include a win or a prediction prize from before the site kept each source. Only you see the total of your Pix.",
      },
      /** The whole channel's: "{n}" Σ, "{p}" people. */
      channel: { pt: "A torcida já juntou {n} Σ, somando {p} pessoas.", en: "The crowd has earned {n} Σ, across {p} people." },
      error: { pt: "Não deu pra carregar os Σ do canal.", en: "Couldn't load the channel's Σ." },
    },
    signIn: { pt: "Pra ver os seus Σ, o seu rank e as suas medalhas.", en: "To see your Σ, your rank and your medals." },
    none: { pt: "Ainda nada: os seus Σ começam na próxima live em que você estiver no chat.", en: "Nothing yet: your Σ start in the next live you're in the chat for." },
    /** "{n}" Σ to "{rank}". */
    toNext: { pt: "{n} Σ pro {rank}", en: "{n} Σ to {rank}" },
    top: { pt: "O rank mais alto. Daqui pra frente, os Σ só crescem.", en: "The top rank. From here, Σ only grow." },
    medals: { pt: "Medalhas", en: "Medals" },
    level: { pt: "Nível", en: "Level" },
    notYet: { pt: "Ainda não", en: "Not yet" },
    toGo: { pt: "Próximo:", en: "Next:" },
    maxed: { pt: "Nível máximo", en: "Top level" },
    pixPrivate: { pt: "Só você vê.", en: "Only you see it." },
    /** On the mural's medal, after the number. */
    streakNow: { pt: "lives seguidas agora", en: "lives in a row now" },
    streakKeep: { pt: "Vem na próxima pra não perder.", en: "Come to the next one to keep it." },
    streakStart: { pt: "Sem sequência agora. Começa na próxima live.", en: "No run right now. It starts at the next live." },
  },

  options: {
    cabeca: {
      losango: { pt: "Losango", en: "Diamond" },
      redonda: { pt: "Redonda", en: "Round" },
      quadrada: { pt: "Quadrada", en: "Square" },
      hexagono: { pt: "Hexágono", en: "Hexagon" },
      triangulo: { pt: "Triângulo", en: "Triangle" },
    },
    roupa: {
      lisa: { pt: "Lisa", en: "Plain" },
      listra: { pt: "Listra", en: "Stripe" },
      faixa: { pt: "Faixa", en: "Sash" },
      meio: { pt: "Meio a meio", en: "Half and half" },
      numero: { pt: "Com número", en: "Numbered" },
      gola: { pt: "Gola e barra", en: "Collar and hem" },
      listras: { pt: "Listras", en: "Stripes" },
      listrado: { pt: "Listrado", en: "Hoops" },
      tricolor: { pt: "Tricolor", en: "Tricolour" },
      "faixa-dupla": { pt: "Faixa dupla", en: "Double band" },
    },
    acessorio: {
      nenhum: { pt: "Nenhum", en: "None" },
      bone: { pt: "Boné", en: "Cap" },
      cachecol: { pt: "Cachecol", en: "Scarf" },
      bandeira: { pt: "Bandeira", en: "Flag" },
      coroa: { pt: "Coroa", en: "Crown" },
      oculos: { pt: "Óculos", en: "Glasses" },
      fone: { pt: "Fone", en: "Headset" },
      cartola: { pt: "Cartola", en: "Top hat" },
    },
    comemoracao: {
      pula: { pt: "Pula", en: "Jumps" },
      danca: { pt: "Dança", en: "Dances" },
      gira: { pt: "Gira", en: "Spins" },
      acena: { pt: "Balança", en: "Sways" },
      bananeira: { pt: "Bananeira", en: "Handstand" },
    },
  },
}
