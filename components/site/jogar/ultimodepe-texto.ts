/** What Último de Pé's screens write with. */
export const com = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(v[k]))
export const dois = (n: number) => String(n).padStart(2, "0")
