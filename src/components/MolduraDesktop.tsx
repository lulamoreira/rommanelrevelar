import { ASSETS_MARCA } from "@/config/filtro";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { urlOficial } from "@/lib/config-dinamica";
import QRCode from "qrcode";
import { CONSULTA_DESKTOP, ehDesktopMoldura, rotaUsaMoldura } from "@/lib/moldura-desktop";
import { cn } from "@/lib/utils";
import { usePreviaAdmin } from "@/lib/previa-admin";

function assinar(cb: () => void) {
  const mq = window.matchMedia(CONSULTA_DESKTOP);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
const lerDesktop = () => ehDesktopMoldura(window.matchMedia(CONSULTA_DESKTOP).matches, navigator.maxTouchPoints);

function CartaoQr() {
  const href = useRouterState({ select: (s) => s.location.href });
  const [qr, setQr] = useState("");
  useEffect(() => {
    // Keep ?loja= so the phone opens the same store experience.
    const url = urlOficial(href);
    QRCode.toDataURL(url, { width: 360, margin: 1, color: { dark: "#4E304D", light: "#FFFFFF" } }).then(setQr).catch(() => setQr(""));
  }, [href]);
  return (
    <aside className="desk-lateral desk-qr" aria-label="Abrir no celular">
      {qr && <img src={qr} alt="QR code para abrir o APP REVELAR no celular" width={180} height={180} />}
      <p>Melhor no celular: aponte a câmera e abra no seu telefone</p>
    </aside>
  );
}

/** On desktop the app runs inside a phone frame that is the containing block for every fixed element. */
export function MolduraDesktop({ children }: { children: ReactNode }) {
  const desktop = useSyncExternalStore(assinar, lerDesktop, () => false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // The waiting page (app off, no admin preview) is a full-width site, never inside the phone frame.
  const appNoAr = useRouterState({ select: (s) => {
    const m = s.matches.find((x) => x.routeId === "/");
    return (m?.loaderData as { app_no_ar?: boolean } | undefined)?.app_no_ar;
  } });
  const previa = usePreviaAdmin();
  const emEspera = pathname === "/" && appNoAr !== true && !previa;
  const ativa = desktop && rotaUsaMoldura(pathname) && !emEspera;
  // Same element tree in both modes, so toggling never remounts the camera.
  return (
    <div className={cn(ativa && "desk-palco")} data-moldura={ativa ? "on" : "off"}>
      {ativa && (
        <aside className="desk-lateral desk-marca" aria-label="Coleção REVELAR">
          <p className="desk-colecao">Coleção</p>
          <img src={ASSETS_MARCA.wordmarkBranco} alt="REVELAR" width={280} height={70} />
          <p className="desk-frase">Revele o que faz você ser única.</p>
        </aside>
      )}
      <div className={cn(ativa && "desk-celular")}>
        <div className={cn(ativa && "desk-tela")} data-app-tela={ativa ? "moldura" : undefined}>{children}</div>
      </div>
      {ativa && <CartaoQr />}
    </div>
  );
}
