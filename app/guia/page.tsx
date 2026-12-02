// Página pública do guia de praias e passeios em Prado, Cumuruxatiba e Corumbau.
import AccountBar from "../account-bar";
import type { Metadata } from "next";
import NativeBackToSection from "../native-back-to-section";
import GuideExplorer from "./guide-explorer";
import styles from "./guia.module.css";

// Identifica o guia nas buscas por passeios em Prado e nos destinos da região.
export const metadata: Metadata = {
  title: "O que fazer em Prado e região | Casa Yamamoto Basevi",
  description:
    "Explore praias e passeios em Prado, Cumuruxatiba, Corumbau e na Costa das Baleias. Planeje sua viagem com o guia da Casa Yamamoto Basevi, em Prado, Bahia.",
};

// Monta a página pública de exploração dos destinos turísticos.
export default function GuidePage() {
  // Renderiza a interface com os dados e as ações preparados acima.
  return (
    <main className={styles.guidePage}>
      <NativeBackToSection returnHash="#experiencias" />
      <a className={styles.skipLink} href="#lugares">Pular para os lugares</a>
      {/* Cabeçalho com identidade e ações de navegação desta página. */}
      <header className="site-header album-header">
        <div className="shell header-inner">
          <a className="brand-symbol" href="/#experiencias" aria-label="Casa Yamamoto Basevi — início">
            <span className="brand-mark" aria-hidden="true"><img src="/logo-symbol.png" alt="" /></span>
          </a>
          <a className="brand-name" href="/guia" aria-label="Guia turístico">
            <span className={`brand-name-text ${styles.guideTitle}`}><span>Guia Turístico</span></span>
            <span className="brand-rule" aria-hidden="true"><span /></span>
          </a>
        <div className="header-account"><AccountBar compact /></div></div>
      </header>

      <GuideExplorer />

    </main>
  );
}
