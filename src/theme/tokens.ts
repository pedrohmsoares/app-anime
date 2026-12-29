// Tokens de tema do visual "Híbrido" (cinemático + mangá), paleta Haki: preto e vermelho escuro.
// A cor de destaque é escolhida pelo usuário na tela Aparência e lida aqui ao abrir o app.
import { findAccent } from "@/features/appearance/accents";
import { readAccentId } from "@/features/appearance/storage";

const accent = findAccent(readAccentId());

export const colors = {
  background: "#0a0708",
  surface: "#161012",
  surface2: "#221719",
  text: "#f3efe6",
  textSoft: "#ece3e0",
  textMuted: "#b3a6a6",
  accent: accent.color,
  accentText: accent.text,
  crimson: "#c8102e",
  haki: "#5c0a12",
  danger: "#ff7a7e",
} as const;

/** Id da cor de destaque em uso (ver features/appearance/accents.ts). */
export const accentId = accent.id;

export const fonts = {
  display: "Anton_400Regular",
  body: "Inter_400Regular",
  bodyMedium: "Inter_500Medium",
  bodySemiBold: "Inter_600SemiBold",
  bodyBold: "Inter_700Bold",
} as const;
