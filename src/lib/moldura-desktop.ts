/** Desktop = wide screen with a precise hovering pointer and no touch at all; iPad and phones never qualify. */
export const CONSULTA_DESKTOP = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";

export function ehDesktopMoldura(consultaAtende: boolean, maxTouchPoints: number): boolean {
  return consultaAtende && maxTouchPoints === 0;
}

/** /admin stays full screen on desktop. */
export function rotaUsaMoldura(pathname: string): boolean {
  return !/^\/admin(\/|$)/.test(pathname);
}

/** Portal target so sheets stay inside the phone frame on desktop. */
export function containerTelaApp(): HTMLElement | undefined {
  if (typeof document === "undefined") return undefined;
  return document.querySelector<HTMLElement>('[data-app-tela="moldura"]') ?? undefined;
}
