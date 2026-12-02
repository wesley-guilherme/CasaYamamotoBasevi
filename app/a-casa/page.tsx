// Apresenta os ambientes da casa em Prado para até 14 hóspedes, com fotografias responsivas.
import AccountBar from "../account-bar";
import type { Metadata } from "next";
import NativeBackToSection from "../native-back-to-section";
import GalleryExplorer, { type GalleryRoom } from "./gallery-explorer";
import manifest from "./gallery-manifest.json";

// Descreve nas buscas a capacidade e os ambientes da hospedagem em Prado.
export const metadata: Metadata = {
  title: "Casa em Prado para até 14 hóspedes | Casa Yamamoto Basevi",
  description: "Conheça as 4 suítes climatizadas, piscina privativa, área gourmet e garagem da casa de temporada em Prado, Bahia, a 300 m da praia. Consulte datas.",
};

// Títulos, descrições e ordem de apresentação de cada ambiente da casa.
const roomDetails: Record<string, { title: string; description: string; order: number }> = {
  piscina: { title: "Piscina", description: "Área de lazer privativa para aproveitar os dias de sol com tranquilidade.", order: 1 },
  "area-gourmet": { title: "Área gourmet", description: "Cozinha, churrasqueira e uma grande mesa para reunir todo o grupo.", order: 2 },
  "sala-de-estar": { title: "Sala de estar", description: "Ambiente climatizado para descansar, conversar ou assistir televisão.", order: 3 },
  "suite-1": { title: "Suíte 1", description: "Acomodação climatizada, preparada para receber a família com conforto.", order: 4 },
  "suite-2": { title: "Suíte 2", description: "Espaço privativo, iluminado e equipado para uma estadia tranquila.", order: 5 },
  "suite-3": { title: "Suíte 3", description: "Conforto e praticidade para os hóspedes descansarem depois da praia.", order: 6 },
  "suite-4": { title: "Suíte 4", description: "Suíte climatizada com banheiro privativo e espaço para a família.", order: 7 },
  "banheiro-externo": { title: "Banheiro externo", description: "Apoio prático para a área de convivência e para os momentos de lazer.", order: 8 },
  garagem: { title: "Garagem", description: "Área interna com espaço para estacionar até três veículos.", order: 9 },
};

// Combina o manifesto de imagens com os textos e a ordem de exibição dos ambientes.
const rooms: GalleryRoom[] = manifest
  .map((room) => ({
    slug: room.slug,
    title: roomDetails[room.slug]?.title ?? room.sourceFolder,
    description: roomDetails[room.slug]?.description ?? "Conheça este ambiente da casa.",
    order: roomDetails[room.slug]?.order ?? 99,
    images: room.images,
  }))
  .sort((a, b) => a.order - b.order);

// Monta a página da casa com os ambientes e as fotos do manifesto.
export default function HouseGalleryPage() {
  const photoCount = rooms.reduce((total, room) => total + room.images.length, 0);
  // Reutiliza as versões otimizadas da piscina também na fotografia de abertura.
  const heroImage = rooms.find((room) => room.slug === "piscina")?.images[1];

  // Renderiza a interface com os dados e as ações preparados acima.
  return (
    <main className="album-page">
      <NativeBackToSection returnHash="#casa" />
      <a className="skip-link" href="#album-conteudo">Pular para as fotos</a>
      {/* Cabeçalho com identidade e ações de navegação desta página. */}
      <header className="site-header album-header">
        <div className="shell header-inner">
          <a className="brand-symbol" href="/#casa" aria-label="Casa Yamamoto Basevi — início">
            <span className="brand-mark" aria-hidden="true"><img src="/logo-symbol.png" alt="" /></span>
          </a>
          <a className="brand-name" href="/#casa">
            <span className="brand-name-text"><span>Casa</span> <span>Yamamoto</span> <span>Basevi</span></span>
            <span className="brand-rule" aria-hidden="true"><span /></span>
          </a>
        <div className="header-account"><AccountBar compact /></div></div>
      </header>

      {/* Relaciona as fotografias às suítes e à piscina da casa de férias em Prado. */}
      <section className="album-hero">
        <div className="shell album-hero-grid">
          <div>
            <a className="album-breadcrumb" href="/#casa">Início</a>
            <p className="eyebrow">Conheça a casa</p>
            <h1>Quatro suítes e piscina para suas férias em Prado.</h1>
            <p className="hero-text">Conheça os ambientes da Casa Yamamoto Basevi, uma casa de temporada em Prado, Bahia, para até 14 hóspedes. Piscina privativa, área gourmet e espaço para estar junto, a 300 metros da praia.</p>
            <div className="album-summary" aria-label="Resumo do álbum">
              <span><strong>{rooms.length}</strong> ambientes</span>
              <span><strong>{photoCount}</strong> fotos</span>
              <span><strong>4</strong> suítes</span>
            </div>
          </div>
          <figure className="album-hero-photo">
            {/* Preserva o enquadramento atual e baixa somente a resolução necessária para a tela. */}
            {heroImage ? (
              <img
                src={heroImage.thumb}
                srcSet={heroImage.sources.map((source) => `${source.src} ${source.width}w`).join(", ")}
                sizes="(max-width: 900px) calc(100vw - 40px), (max-width: 1200px) calc((100vw - 100px) * 0.55), 605px"
                width={heroImage.width}
                height={heroImage.height}
                fetchPriority="high"
                alt="Piscina privativa e área interna da Casa Yamamoto Basevi"
              />
            ) : null}
          </figure>
        </div>
      </section>

      <div id="album-conteudo"><GalleryExplorer rooms={rooms} /></div>

      {/* Seção de conteúdo: Consulte as datas para sua próxima viagem a Prado. */}
      <section className="album-contact">
        <div className="shell">
          <p className="eyebrow eyebrow-light">Gostou da casa?</p>
          <h2>Consulte as datas para sua próxima viagem a Prado.</h2>
          <a className="button button-light" href="/#contato">Consultar disponibilidade</a>
        </div>
      </section>
    </main>
  );
}
