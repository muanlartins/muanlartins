// Who counts as a fan on the site (Luan, 2026-12-04: "conseguimos nos livrar de bots?"). The stand credits everyone
// with the chat open, Twitch's viewbots and lurker accounts included (about a third of the audience by then: names
// like "ufduk43", one live each, some past Bronze 2 on minutes alone). Σ never told them apart, so a sign of a person
// does: someone who spoke in the chat, follows the channel, subscribed, gifted or cheered, or came to the site signed
// in with Twitch (and anyone who sent a Pix as themselves). Luan's rule: any one of them.
//
// Nobody is erased: the minutes and the Σ still count for everyone, and whoever shows a sign later comes in with all
// of it. What changes is who the public lists show: the audience, the latest live's (the end credits'), each kept
// live's people and numbers, the crowd's tree, and the Christmas subs' draw. The stand on the live, which follows the
// chat's membership, still shows everyone (Luan's call: whoever just arrived sees themselves there).
//
// The signs live on the viewer's item as a string set, `sinais`, added and never taken away:
// - "chat": spoke in the chat, sent by the stand with its minute (POST /presenca's `falaram`); before 2026-12-04, from
//   the VODs' chat replays (scripts/torcedores_reais.py);
// - "segue": follows the channel, sent by the Efeitos dock signed in as the channel (all of them once a day, and each
//   new follow);
// - "apoio": subscribed, gifted subs or cheered bits, from the same dock;
// - "site": signed in on the site with Twitch (GET /eu, the profile's and the mural's), or had a saved fan by then.
// A sign is written only on someone who has watched (attribute_exists(lives)), so a follower who never came adds no
// item; they get it the next time the dock sends the list after they watch.

export const SINAIS = ["chat", "segue", "apoio", "site"]

export const temSinal = (i, sinal) => Boolean(i?.sinais?.has?.(sinal) ?? i?.sinais?.includes?.(sinal))

/** Whether a viewer's item shows a person: any sign, or a Pix sent signed in. */
export const real = (i) => Boolean(i && (SINAIS.some((s) => temSinal(i, s)) || Number(i.doado) > 0))

/** The update that adds a sign to someone who has watched. */
export const marcar = (login, sinal) => ({
  Key: { login },
  ConditionExpression: "attribute_exists(lives)",
  UpdateExpression: "ADD sinais :s",
  ExpressionAttributeValues: { ":s": new Set([sinal]) },
})
