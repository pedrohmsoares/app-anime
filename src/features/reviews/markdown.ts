// Markdown pequeno das resenhas: **negrito**, *itálico* (ou _itálico_), ||spoiler||,
// "# " e "## " para títulos, "> " para citação, "- " para lista e "1. " para lista numerada.

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "bold" | "italic" | "spoiler"; children: Inline[] };

export type Block =
  | { kind: "h1" | "h2" | "p" | "quote"; text: string }
  | { kind: "ul" | "ol"; items: string[] };

const MARKERS = [
  { open: "||", kind: "spoiler" },
  { open: "**", kind: "bold" },
  { open: "*", kind: "italic" },
  { open: "_", kind: "italic" },
] as const;

/** Divide uma linha em trechos com negrito, itálico e spoiler (que podem se aninhar). */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let buf = "";
  let i = 0;
  while (i < text.length) {
    const m = MARKERS.find((mk) => text.startsWith(mk.open, i));
    if (m) {
      const close = text.indexOf(m.open, i + m.open.length);
      // Precisa ter conteúdo e não começar com espaço (evita "2 * 3 * 4").
      const inner = close > -1 ? text.slice(i + m.open.length, close) : "";
      if (close > -1 && inner.trim() && !/^\s/.test(inner)) {
        if (buf) out.push({ kind: "text", text: buf });
        buf = "";
        out.push({ kind: m.kind, children: parseInline(inner) });
        i = close + m.open.length;
        continue;
      }
    }
    buf += text[i];
    i += 1;
  }
  if (buf) out.push({ kind: "text", text: buf });
  return out;
}

export function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join("\n") });
    para = [];
  };
  for (const raw of source.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    let m: RegExpMatchArray | null;
    if (!line.trim()) {
      flush();
    } else if ((m = line.match(/^(#{1,2})\s+(.*)$/))) {
      flush();
      blocks.push({ kind: m[1].length === 1 ? "h1" : "h2", text: m[2] });
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      flush();
      const last = blocks[blocks.length - 1];
      if (last?.kind === "quote") last.text += `\n${m[1]}`;
      else blocks.push({ kind: "quote", text: m[1] });
    } else if ((m = line.match(/^\s*[-•]\s+(.*)$/)) || (m = line.match(/^\s*(\d+)[.)]\s+(.*)$/))) {
      flush();
      const kind = /^\s*\d/.test(line) ? "ol" : "ul";
      const item = m[m.length - 1];
      const last = blocks[blocks.length - 1];
      if (last && last.kind === kind) last.items.push(item);
      else blocks.push({ kind, items: [item] });
    } else {
      para.push(line);
    }
  }
  flush();
  return blocks;
}
