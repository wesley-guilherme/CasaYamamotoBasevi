// Página pública dos eventos confirmados e do calendário tradicional de Prado e Cumuruxatiba, Bahia.
import AccountBar from "../account-bar";
import type { Metadata } from "next";
import NativeBackToSection from "../native-back-to-section";
import { listAllPublishedEvents, type EventRecord } from "../../db/events";
import { UpcomingEvents } from "./confirmed-events";
import TraditionalCalendar, { type TraditionalEvent } from "./traditional-calendar";
import styles from "./eventos.module.css";

// Renderiza a cada requisição para refletir a identidade ou os dados atuais do servidor.
export const dynamic = "force-dynamic";

// Identifica a programação local nas buscas por eventos e viagens a Prado, Bahia.
export const metadata: Metadata = {
  title: "Eventos em Prado, Bahia | Casa Yamamoto Basevi",
  description: "Planeje sua viagem com os eventos confirmados e o calendário tradicional de Prado e Cumuruxatiba, Bahia. Consulte a programação antes de escolher suas datas.",
};

// Referências do calendário tradicional apresentadas separadamente dos eventos confirmados.
const traditionalEvents: TraditionalEvent[] = [
  { title: "São Sebastião — padroeiro de Cumuruxatiba", when: "20 de janeiro", summary: "Celebração tradicional de Cumuruxatiba.", months: [1] },
  { title: "Nossa Senhora da Purificação — padroeira de Prado", when: "2 de fevereiro", summary: "Festa religiosa dedicada à padroeira do município.", months: [2] },
  { title: "Carnaval de Prado", when: "Fevereiro ou março", summary: "A data varia a cada ano conforme o calendário do Carnaval.", months: [2, 3] },
  { title: "Prado Moto Rock", when: "Março", summary: "Encontro de motociclistas e programação musical na cidade.", months: [3] },
  { title: "Festa de São Benedito", when: "Abril, após a Semana Santa", summary: "Celebração realizada depois da Semana Santa.", months: [4] },
  { title: "São João de Prado", when: "Entre junho e julho", summary: "Festejos juninos com programação distribuída entre os dois meses.", months: [6, 7] },
  { title: "Visita às baleias-jubarte", when: "Julho a novembro", summary: "Temporada anual de observação; o auge da movimentação ocorre entre agosto e setembro.", months: [7, 8, 9, 10, 11] },
  { title: "Festival Gastronômico e Cultural de Prado", when: "Todo o mês de outubro", summary: "Gastronomia, cultura e experiências locais durante o mês.", months: [10] },
  { title: "Réveillon de Prado", when: "31 de dezembro ao início de janeiro", summary: "Conforme o dia da semana, a programação pode seguir até o primeiro fim de semana de janeiro.", months: [12, 1] },
];

// Determina o mês atual no fuso de Prado para organizar a agenda de eventos.
function currentPradoMonth() {
  return Number(new Intl.DateTimeFormat("en", { month: "numeric", timeZone: "America/Bahia" }).format(new Date()));
}

// Carrega os eventos publicados e apresenta a agenda confirmada e o calendário tradicional.
export default async function EventsPage() {
  let events: EventRecord[] = [];
  let loadError = false;
  try {
    events = await listAllPublishedEvents();
  } catch {
    loadError = true;
  }

  const month = currentPradoMonth();
  const monthName = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "America/Bahia" }).format(new Date());
  const monthTraditions = traditionalEvents.filter((event) => event.months.includes(month));

  // Renderiza a interface com os dados e as ações preparados acima.
  return (
    <main className={styles.eventsPage}>
      <NativeBackToSection returnHash="#planeje" />
      <a className="skip-link" href="#agenda">Pular para a agenda</a>
      {/* Cabeçalho com identidade e ações de navegação desta página. */}
      <header className="site-header album-header">
        <div className="shell header-inner">
          <a className="brand-symbol" href="/#planeje" aria-label="Casa Yamamoto Basevi — início">
            <span className="brand-mark" aria-hidden="true"><img src="/logo-symbol.png" alt="" /></span>
          </a>
          <a className="brand-name" href="/eventos" aria-label="Eventos em Prado e região">
            <span className={`brand-name-text ${styles.headerTitle}`}><span>Eventos em Prado e região</span></span>
            <span className="brand-rule" aria-hidden="true"><span /></span>
          </a>
        <div className="header-account"><AccountBar compact /></div></div>
      </header>

      {/* Apresenta a agenda de eventos de Prado e Cumuruxatiba para o planejamento da viagem. */}
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <a className="album-breadcrumb" href="/#planeje">Início</a>
          <span className={styles.eyebrow}>Agenda local</span>
          <h1>Eventos em Prado para planejar sua viagem.</h1>
          <p>Consulte a programação de Prado e Cumuruxatiba, na Bahia, e conheça as celebrações tradicionais da região. Confira as datas antes de planejar sua estadia.</p>
        </div>
        <figure className={styles.heroImage}>
          <img src="/images/guia/prado/baleia_jubarte.webp" alt="Baleia-jubarte na costa de Prado" />
          <figcaption>Temporada das baleias-jubarte · julho a novembro</figcaption>
        </figure>
      </section>

      {/* Agrupa o conteúdo e as ações desta seção da página. */}
      <section className={styles.monthSection} aria-labelledby="month-title">
        <div className={styles.sectionIntro}>
          <span className={styles.eyebrow}>Agora em Prado</span>
          <h2 id="month-title">Destaques de {monthName}</h2>
        </div>
        {monthTraditions.length ? (
          <div className={styles.monthGrid}>
            {monthTraditions.map((event) => (
              <article className={styles.traditionalFeatured} key={event.title}>
                <span className={styles.nowTag}>Calendário tradicional</span>
                <h3>{event.title}</h3><strong>{event.when}</strong><p>{event.summary}</p>
              </article>
            ))}
          </div>
        ) : <p className={styles.monthEmpty}>Ainda não há evento confirmado para este mês. Consulte abaixo a próxima programação e o calendário tradicional.</p>}
      </section>

      {/* Seção de conteúdo: Eventos publicados. */}
      <section className={styles.agendaSection} id="agenda" aria-labelledby="agenda-title">
        <div className={styles.sectionIntro}>
          <span className={styles.eyebrow}>Programação confirmada</span>
          <h2 id="agenda-title">Eventos publicados</h2>
          <p>Todos os eventos marcados pelo anfitrião para exibição no site.</p>
        </div>
        <UpcomingEvents events={events} loadError={loadError} />
      </section>

      {/* Seção de conteúdo: Calendário tradicional de Prado. */}
      <section className={styles.calendarSection} aria-labelledby="calendar-title">
        <div className={styles.sectionIntro}>
          <span className={styles.eyebrow}>Referência anual</span>
          <h2 id="calendar-title">Calendário tradicional de Prado</h2>
          <p>Datas recorrentes para ajudar no planejamento. Eventos com calendário variável devem ser confirmados antes da viagem.</p>
        </div>
        <TraditionalCalendar events={traditionalEvents} currentMonth={month} />
      </section>

    </main>
  );
}
