// Cores de destaque que o usuário pode escolher. Cada uma traz a cor do texto que vai por cima
// (botões, selos), para manter o contraste.
export type Accent = {
  id: string;
  name: string;
  color: string;
  text: string;
};

export const ACCENTS: readonly Accent[] = [
  { id: "gold", name: "Dourado", color: "#e8b04a", text: "#0a0708" },
  { id: "red", name: "Vermelho", color: "#ff5a5f", text: "#0a0708" },
  { id: "orange", name: "Laranja", color: "#ff8a3d", text: "#0a0708" },
  { id: "green", name: "Verde", color: "#4ade80", text: "#0a0708" },
  { id: "cyan", name: "Ciano", color: "#3fd0e0", text: "#0a0708" },
  { id: "purple", name: "Roxo", color: "#b197fc", text: "#0a0708" },
  { id: "pink", name: "Rosa", color: "#ff7eb6", text: "#0a0708" },
];

export const DEFAULT_ACCENT: Accent = ACCENTS[0];

export function findAccent(id: string | null | undefined): Accent {
  return ACCENTS.find((a) => a.id === id) ?? DEFAULT_ACCENT;
}
