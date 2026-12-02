// Exploração de praias e passeios em Prado e região, com busca, filtros, fotografias e rotas.
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { casaAddress, casaPlusCode, guideAreas, guideDestinations, type GuideArea } from "./guide-data";
import styles from "./guia.module.css";

// Região escolhida na pesquisa ou a opção de exibir todas as regiões.
type AreaFilter = GuideArea | "Todos";
// Título, imagens e posição atual da galeria ampliada de um destino.
type PhotoViewer = { title: string; images: string[]; index: number };

// Monta alternativas de rota para os aplicativos de mapas disponíveis.
function routeUrls(destination: string) {
  const target = encodeURIComponent(destination);
  const google = `https://www.google.com/maps/dir/?api=1&destination=${target}&travelmode=driving`;
  return {
    google,
    apple: `https://maps.apple.com/?daddr=${target}&dirflg=d`,
    waze: `https://www.waze.com/ul?q=${target}&navigate=yes`,
    android: `geo:0,0?q=${target}`,
  };
}

// Identifica a plataforma do dispositivo para oferecer a opção de navegação apropriada.
function devicePlatform() {
  const agent = navigator.userAgent;
  if (/Android/i.test(agent)) return "android" as const;
  if (/iPhone|iPad|iPod/i.test(agent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "ios" as const;
  const isMobileDevice = /Mobile/i.test(agent)
    || (navigator.maxTouchPoints > 1 && window.matchMedia("(pointer: coarse)").matches);
  return isMobileDevice ? "mobile" as const : "desktop" as const;
}

// Remove acentos e diferenças entre maiúsculas e minúsculas para comparações de texto.
function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

// Classifica a relevância da busca por nome, região e categoria do destino.
function destinationScore(destination: (typeof guideDestinations)[number], query: string) {
  const normalizedQuery = normalize(query).trim();
  if (!normalizedQuery) return 1;
  const title = normalize(destination.title);
  const area = normalize(destination.area);
  const category = normalize(destination.category);
  if (title.startsWith(normalizedQuery)) return 4;
  if (title.includes(normalizedQuery)) return 3;
  if (area.includes(normalizedQuery)) return 2;
  if (category.includes(normalizedQuery)) return 1;
  return 0;
}

// Filtra destinos turísticos e controla sugestões, rotas e visualização de fotos.
export default function GuideExplorer() {
  // Estado e referências usados para acompanhar a interação e atualizar este componente.
  const [area, setArea] = useState<AreaFilter>("Todos");
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [routePicker, setRoutePicker] = useState<string | null>(null);
  const [photoViewer, setPhotoViewer] = useState<PhotoViewer | null>(null);
  const [showDesktopAction, setShowDesktopAction] = useState(false);
  const [filterPinned, setFilterPinned] = useState(false);
  const desktopPlannerRef = useRef<HTMLElement>(null);
  const filterAnchorRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const areaScrollAnimationRef = useRef<number | null>(null);

  // Recalcula os dados derivados apenas quando as dependências relevantes mudam.
  const destinations = useMemo(() => {
    return guideDestinations.map((destination) => ({ destination, score: destinationScore(destination, query) })).filter(({ destination, score }) => {
      const matchesArea = area === "Todos" || destination.area === area;
      return matchesArea && score > 0;
    }).sort((a, b) => b.score - a.score || a.destination.distanceKm - b.destination.distanceKm).map(({ destination }) => destination);
  }, [area, query]);

  const suggestions = useMemo(() => {
    if (normalize(query).trim().length < 2) return [];
    return guideDestinations
      .map((destination) => ({ destination, score: destinationScore(destination, query) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || a.destination.distanceKm - b.destination.distanceKm)
      .slice(0, 5)
      .map(({ destination }) => destination);
  }, [query]);

  // Sincroniza a interface com a posição da página e cancela eventos ou animações ao desmontar.
  useEffect(() => {
    const planner = desktopPlannerRef.current;
    if (!planner) return;
    const desktop = window.matchMedia("(min-width: 760px)");
    let animationFrame = 0;

    // Atualiza o atalho do planejador quando a apresentação sai da tela no computador.
    const updateDesktopAction = () => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(() => {
        const plannerHasLeftViewport = planner.getBoundingClientRect().bottom <= 0;
        setShowDesktopAction(desktop.matches && plannerHasLeftViewport);
      });
    };

    updateDesktopAction();
    window.addEventListener("scroll", updateDesktopAction, { passive: true });
    window.addEventListener("resize", updateDesktopAction);
    desktop.addEventListener("change", updateDesktopAction);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("scroll", updateDesktopAction);
      window.removeEventListener("resize", updateDesktopAction);
      desktop.removeEventListener("change", updateDesktopAction);
    };
  }, []);

  // Sincroniza a interface com a posição da página e cancela eventos ou animações ao desmontar.
  useEffect(() => {
    const anchor = filterAnchorRef.current;
    if (!anchor) return;
    let animationFrame = 0;

    // Acompanha a posição do cabeçalho para fixar os filtros do guia.
    const updateFilterPosition = () => {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = window.requestAnimationFrame(() => {
        const header = document.querySelector<HTMLElement>(".site-header");
        const headerBottom = header?.getBoundingClientRect().bottom ?? 0;
        setFilterPinned(anchor.getBoundingClientRect().top <= headerBottom);
      });
    };

    updateFilterPosition();
    window.addEventListener("scroll", updateFilterPosition, { passive: true });
    window.addEventListener("resize", updateFilterPosition);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("scroll", updateFilterPosition);
      window.removeEventListener("resize", updateFilterPosition);
    };
  }, []);

  // Controla teclado e rolagem enquanto a interface está aberta e restaura ambos ao fechar.
  useEffect(() => {
    if (!photoViewer) return;
    const previousOverflow = document.body.style.overflow;
    // Trata Escape para fechar a galeria e as setas para navegar entre fotos.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPhotoViewer(null);
      if (event.key === "ArrowLeft") {
        setPhotoViewer((current) => current ? { ...current, index: (current.index - 1 + current.images.length) % current.images.length } : null);
      }
      if (event.key === "ArrowRight") {
        setPhotoViewer((current) => current ? { ...current, index: (current.index + 1) % current.images.length } : null);
      }
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [photoViewer]);

  // Sincroniza o componente com as dependências e executa a limpeza quando necessária.
  useEffect(() => () => {
    if (areaScrollAnimationRef.current !== null) window.cancelAnimationFrame(areaScrollAnimationRef.current);
  }, []);

  // Atualiza a pesquisa e remove o filtro de região para ampliar os resultados.
  function updateSearch(value: string) {
    setQuery(value);
    setArea("Todos");
  }

  // Aplica a sugestão escolhida e leva a navegação à lista de lugares.
  function chooseSuggestion(title: string) {
    setQuery(title);
    setArea("Todos");
    setSearchFocused(false);
    document.querySelector("#lugares")?.scrollIntoView({ behavior: "smooth" });
  }

  // Aplica o filtro de região e anima a rolagem até os cartões correspondentes.
  function chooseArea(item: AreaFilter) {
    setSearchFocused(false);
    if (areaScrollAnimationRef.current !== null) {
      window.cancelAnimationFrame(areaScrollAnimationRef.current);
      areaScrollAnimationRef.current = null;
    }

    setArea(item);
    setQuery("");

    // Calcula a posição dos cartões e prepara a animação de rolagem após a troca de região.
    const beginScroll = () => {
      const cards = cardsRef.current;
      if (!cards) {
        areaScrollAnimationRef.current = null;
        return;
      }

      const startPosition = window.scrollY;
      const scrollMargin = Number.parseFloat(window.getComputedStyle(cards).scrollMarginTop) || 0;
      const targetPosition = Math.max(0, cards.getBoundingClientRect().top + startPosition - scrollMargin);
      const distance = targetPosition - startPosition;

      if (Math.abs(distance) < 2) {
        areaScrollAnimationRef.current = null;
        return;
      }

      const duration = Math.min(1000, Math.max(600, Math.abs(distance) * 0.2));
      const startTime = window.performance.now();
      // Aplica a interpolação de movimento e agenda os quadros até alcançar a seção.
      const animateScroll = (currentTime: number) => {
        const progress = Math.min((currentTime - startTime) / duration, 1);
        const easedProgress = progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

        window.scrollTo({ top: startPosition + distance * easedProgress, behavior: "auto" });

        if (progress < 1) {
          areaScrollAnimationRef.current = window.requestAnimationFrame(animateScroll);
        } else {
          areaScrollAnimationRef.current = null;
        }
      };

      areaScrollAnimationRef.current = window.requestAnimationFrame(animateScroll);
    };

    areaScrollAnimationRef.current = window.requestAnimationFrame(() => {
      areaScrollAnimationRef.current = window.requestAnimationFrame(beginScroll);
    });
  }

  // Escolhe o comportamento de abertura da rota conforme a plataforma do visitante.
  function openRoute(destination: string) {
    const platform = devicePlatform();
    const urls = routeUrls(destination);

    if (platform === "android") {
      window.location.assign(urls.android);
      return;
    }

    if (platform === "ios" || platform === "mobile") {
      setRoutePicker(destination);
      return;
    }

    window.open(urls.google, "_blank", "noopener,noreferrer");
  }

  // Avança ou retorna na sequência de fotos do destino selecionado.
  function movePhoto(direction: number) {
    setPhotoViewer((current) => current ? {
      ...current,
      index: (current.index + direction + current.images.length) % current.images.length,
    } : null);
  }

  // Renderiza a interface com os dados e as ações preparados acima.
  return (
    <>
      {/* Apresenta o guia de Prado, Cumuruxatiba e Corumbau antes da pesquisa de destinos. */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <Link className="album-breadcrumb" href="/#experiencias">Início</Link>
            <p className={styles.eyebrow}>Seu tempo em Prado, bem aproveitado</p>
            <h1>O que fazer em Prado?</h1>
            <p>Explore praias e passeios em Prado, Cumuruxatiba e Corumbau, na Bahia. Pesquise um lugar ou escolha uma região para ver as informações e abrir a rota no GPS.</p>
          </div>
          <div className={styles.heroPanel} onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setSearchFocused(false);
          }}>
            <label className={styles.searchBox}>
              <span aria-hidden="true">⌕</span>
              <span className={styles.srOnly}>Pesquisar lugares</span>
              <input type="search" value={query} placeholder="Ex.: Centro Histórico, Cumuruxatiba..." onFocus={() => setSearchFocused(true)} onChange={(event) => updateSearch(event.target.value)} />
            </label>
            {searchFocused && suggestions.length > 0 ? (
              <div className={styles.searchSuggestions} role="listbox" aria-label="Sugestões de lugares">
                {suggestions.map((destination) => (
                  <button type="button" role="option" aria-selected={query === destination.title} onClick={() => chooseSuggestion(destination.title)} key={destination.id}>
                    <span><strong>{destination.title}</strong><small>{destination.area} · {destination.category}</small></span>
                    <small>{destination.distance}</small>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        <div className={styles.quickChoices} aria-label="Opções disponíveis no roteiro para hóspedes">
          <div className={styles.quickChoice}><span aria-hidden="true">⌖</span><strong>Perto da Casa</strong><small>até 4 horas</small></div>
          <div className={styles.quickChoice}><span aria-hidden="true">◒</span><strong>Meio período</strong><small>vá sem pressa</small></div>
          <div className={styles.quickChoice}><span aria-hidden="true">☀</span><strong>Dia inteiro</strong><small>saia cedo</small></div>
          <div className={styles.quickChoice}><span aria-hidden="true">☺</span><strong>Com crianças</strong><small>escolhas práticas</small></div>
        </div>
      </section>

      {/* Seção de conteúdo: Seu passeio, do seu jeito. */}
      <section className={styles.explorer} id="lugares">
        <div className={styles.filterAnchor} ref={filterAnchorRef}>
          <div className={`${styles.filterShell} ${filterPinned ? styles.filterPinned : ""}`}>
            <div className={styles.areaScroller} aria-label="Filtrar por localidade">
              {["Todos" as const, ...guideAreas].map((item) => (
                <button className={area === item ? styles.activeChip : undefined} type="button" aria-pressed={area === item} onClick={() => chooseArea(item)} key={item}>{item}</button>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.contentGrid}>
          {/* Conteúdo complementar e ações de apoio à navegação. */}
          <aside className={styles.desktopPlanner} id="planeje" ref={desktopPlannerRef}>
            <p className={styles.eyebrow}>Exclusivo para hóspedes</p>
            <h2>Seu passeio, do seu jeito.</h2>
            <p>Conte quem vai com você e o guia automatizado prepara o roteiro, priorizando seus interesses e reduzindo deslocamentos.</p>
            <ul><li>Roteiro gerado na hora</li><li>Ordem inteligente de paradas</li><li>Cuidados de estrada e maré</li></ul>
            <a href="/guia/montar">Gerar meu roteiro</a>
            <small>Disponível para usuários conectados.</small>
          </aside>

          <div className={styles.results}>
            <div className={styles.resultsHeading}>
              <div><p className={styles.eyebrow}>Explore no seu ritmo</p><h2>{query ? "Lugares encontrados" : area === "Todos" ? "Todos os lugares" : area}</h2></div>
              <span>{destinations.length} {destinations.length === 1 ? "resultado" : "resultados"}</span>
            </div>

            <div className={styles.cards} ref={cardsRef}>
              {destinations.map((destination) => {
                // Renderiza a interface com os dados e as ações preparados acima.
                return (
                  <article className={styles.card} key={destination.id}>
                    {destination.images?.length ? (
                      <button
                        className={`${styles.cardVisual} ${styles.hasPhoto}`}
                        type="button"
                        aria-label={`Ver ${destination.images.length === 1 ? "foto" : `${destination.images.length} fotos`} de ${destination.title}`}
                        onClick={() => setPhotoViewer({ title: destination.title, images: destination.images ?? [], index: 0 })}
                      >
                        <img src={destination.images[0]} alt="" loading="lazy" />
                        <i className={styles.imageShade} aria-hidden="true" />
                        <span className={styles.photoArea}>{destination.area}</span>
                        <strong>{destination.category}</strong>
                        <span className={styles.photoCount}>{destination.images.length === 1 ? "Ver foto" : `Ver ${destination.images.length} fotos`}</span>
                      </button>
                    ) : (
                      <div className={`${styles.cardVisual} ${styles[destination.color]}`}><span>{destination.area}</span><strong>{destination.category}</strong></div>
                    )}
                    <div className={styles.cardBody}>
                      <span className={styles.placeTag}>{destination.area}</span>
                      <h3>{destination.title}</h3>
                      <p>{destination.summary}</p>
                      <div className={styles.cardStats}>
                        <span><small>Da Casa</small><strong>{destination.distance}</strong></span>
                        <span><small>De carro</small><strong>{destination.driveTime}</strong></span>
                        <span><small>Reserve</small><strong>{destination.duration}</strong></span>
                      </div>
                      <div className={styles.accessLine}><span aria-hidden="true">↝</span><p><small>Acesso</small>{destination.access}</p></div>
                      <div className={styles.featureList}>{destination.features.map((feature) => <span key={feature}>{feature}</span>)}</div>
                      {destination.tide ? <p className={styles.tideNote}><strong>Maré:</strong> {destination.tide}</p> : null}
                      {destination.alert ? <p className={styles.alertNote}><strong>Confira antes:</strong> {destination.alert}</p> : null}
                      <div className={styles.gpsAction}>
                        <button type="button" onClick={() => openRoute(destination.routeQuery)}>Como chegar <span className={styles.routeIcon} aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 21s6-5.2 6-11a6 6 0 1 0-12 0c0 5.8 6 11 6 11Z" /><circle cx="12" cy="10" r="2.2" /></svg></span></button>
                        <p className={styles.gpsNote}>O aplicativo usará sua localização atual como ponto de partida.</p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {destinations.length === 0 ? (
              <div className={styles.emptyState}><strong>Nenhum lugar encontrado.</strong><p>Tente outro nome ou escolha uma região.</p><button type="button" onClick={() => { setArea("Todos"); setQuery(""); }}>Limpar pesquisa</button></div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Seção de conteúdo: Informação boa é informação conferida. */}
      <section className={styles.guideNotes}>
        <div><p className={styles.eyebrow}>Antes de sair</p><h2>Informação boa é informação conferida.</h2></div>
        <div className={styles.noteCards}>
          <article><strong>Maré e mar</strong><p>Confira a previsão no dia. Passeios marítimos podem mudar ou ser cancelados.</p></article>
          <article><strong>Estradas</strong><p>Chuva altera acessos não pavimentados. Consulte a previsão antes de seguir.</p></article>
          <article><strong>Acesso responsável</strong><p>Cumuruxatiba e Corumbau exigem confirmação atual de acesso e segurança.</p></article>
        </div>
        <p className={styles.originNote}><strong>Referência das distâncias:</strong> {casaAddress} · Plus Code {casaPlusCode}. São estimativas rodoviárias a partir da Casa; ao abrir um GPS, a navegação parte da localização atual do aparelho e mostra a condição real daquele momento.</p>
      </section>

      {/* Conteúdo complementar e ações de apoio à navegação. */}
      <aside className={`${styles.mobileAction} ${showDesktopAction ? styles.desktopActionVisible : ""}`}><span><small>Acesso com sua conta</small><strong>Gerar meu roteiro</strong></span><a href="/guia/montar">Começar</a></aside>

      {routePicker ? (
        <div className={styles.routePicker} role="dialog" aria-modal="true" aria-labelledby="route-picker-title">
          <button className={styles.routePickerBackdrop} type="button" aria-label="Fechar escolha de GPS" onClick={() => setRoutePicker(null)} />
          <div className={styles.routePickerPanel}>
            <span className={styles.routePickerHandle} aria-hidden="true" />
            <div className={styles.routePickerHeading}>
              <div><small>Abrir fora do site</small><h2 id="route-picker-title">Escolha seu GPS</h2></div>
              <button type="button" aria-label="Fechar" onClick={() => setRoutePicker(null)}>×</button>
            </div>
            <p>O aplicativo escolhido usará sua localização atual como ponto de partida.</p>
            <div className={styles.routePickerApps}>
              <a href={routeUrls(routePicker).apple} onClick={() => setRoutePicker(null)}><span aria-hidden="true">A</span><strong>Mapas da Apple</strong><small>iPhone e iPad</small></a>
              <a href={routeUrls(routePicker).google} onClick={() => setRoutePicker(null)}><span aria-hidden="true">G</span><strong>Google Maps</strong><small>Aplicativo ou navegador</small></a>
              <a href={routeUrls(routePicker).waze} onClick={() => setRoutePicker(null)}><span aria-hidden="true">W</span><strong>Waze</strong><small>Aplicativo ou navegador</small></a>
            </div>
          </div>
        </div>
      ) : null}

      {photoViewer ? (
        <div className={styles.photoViewer} role="dialog" aria-modal="true" aria-label={`Fotos de ${photoViewer.title}`}>
          <button className={styles.photoViewerBackdrop} type="button" aria-label="Fechar fotos" onClick={() => setPhotoViewer(null)} />
          <div className={styles.photoViewerPanel}>
            {/* Cabeçalho com identidade e ações de navegação desta página. */}
            <header>
              <div><small>{photoViewer.index + 1} de {photoViewer.images.length}</small><strong>{photoViewer.title}</strong></div>
              <button type="button" aria-label="Fechar fotos" onClick={() => setPhotoViewer(null)}>×</button>
            </header>
            <div className={styles.photoViewerStage}>
              {photoViewer.images.length > 1 ? <button className={styles.previousPhoto} type="button" aria-label="Foto anterior" onClick={() => movePhoto(-1)}>‹</button> : null}
              <img src={photoViewer.images[photoViewer.index]} alt={`${photoViewer.title} — foto ${photoViewer.index + 1}`} />
              {photoViewer.images.length > 1 ? <button className={styles.nextPhoto} type="button" aria-label="Próxima foto" onClick={() => movePhoto(1)}>›</button> : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
