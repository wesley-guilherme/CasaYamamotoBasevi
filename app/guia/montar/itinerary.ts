// Planeja passeios por direção, prioridade e duração, reservando dias inteiros quando necessário.
import { guideDestinations, routeSideLabels, type Destination, type GuideTrait, type RouteSide } from "../guide-data";

// Paradas de um dia do roteiro, opção noturna e indicação de direções misturadas.
export type ItineraryDay = { title: string; subtitle: string; places: Destination[]; nightOption?: Destination; mixedDirections: boolean };

// Relaciona o perfil do grupo às características usadas na pontuação dos passeios.
const groupTraits: Record<string, GuideTrait> = {
  Casal: "casal",
  "Família com crianças": "familia-criancas",
  "Grupo de amigos": "grupo-amigos",
  "Com idosos": "idoso",
};

// Remove acentos e diferenças entre maiúsculas e minúsculas para comparações de texto.
function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

// Exclui praias e rios das sugestões noturnas pela categoria e pelas características cadastradas.
function isSafeAtNight(destination: Destination) {
  const title = normalize(destination.title);
  const category = normalize(destination.category);
  return !destination.traits.includes("rio")
    && !title.includes("praia")
    && !category.startsWith("praia")
    && !category.startsWith("rio");
}

// Prioriza escolhas explícitas, perfil do grupo e acesso, usando a distância no desempate.
function preferenceScore(destination: Destination, group: string, selected: string[]) {
  const groupTrait = groupTraits[group];
  const groupScore = groupTrait && destination.traits.includes(groupTrait) ? 18 : 0;
  const selectedScore = selected.includes(destination.id) ? 1000 : 0;
  const accessPenalty = group === "Com idosos" && normalize(destination.access).includes("nao paviment") ? -20 : 0;
  return selectedScore + groupScore + accessPenalty - destination.distanceKm / 100;
}

// Distribui os destinos por dias e direção, respeitando prioridades e duração dos passeios.
export function generateItinerary(availability: string, group: string, pace: string, selected: string[]) {
  // Define a capacidade diária e ordena as sugestões pelas preferências informadas.
  const halfDay = availability === "meio-periodo";
  const dayCount = halfDay ? 1 : Number(availability);
  const defaultLimit = halfDay ? 2 : pace === "Intenso" ? 3 : 2;
  const ranked = guideDestinations
    // Meio período nunca comporta passeios classificados como dia inteiro.
    .filter((place) => !halfDay || place.durationFilter !== "dia-inteiro")
    .map((place) => ({
      place,
      score: preferenceScore(place, group, selected) + (selected.length ? 0 : Math.random() * 8),
    }))
    .sort((a, b) => b.score - a.score)
    .map(({ place }) => place);
  const remaining = [...ranked];
  const itinerary: ItineraryDay[] = [];
  const usedPrimarySides = new Set<RouteSide>();

  // Escolhe uma direção por dia, priorizando os lugares obrigatórios e variando as direções usadas.
  for (let day = 0; day < dayCount && remaining.length; day += 1) {
    const groupEntries = (Object.keys(routeSideLabels) as RouteSide[]).map((side) => ({
      side,
      candidates: remaining.filter((place) => place.routeSide === side),
      randomOrder: Math.random(),
    })).filter((entry) => entry.candidates.length);
    const chosenGroup = groupEntries.sort((a, b) => {
      const selectedA = a.candidates.filter((place) => selected.includes(place.id)).length;
      const selectedB = b.candidates.filter((place) => selected.includes(place.id)).length;
      const usedA = usedPrimarySides.has(a.side) ? 1 : 0;
      const usedB = usedPrimarySides.has(b.side) ? 1 : 0;
      return selectedB - selectedA
        || usedA - usedB
        || (selected.length ? b.candidates.length - a.candidates.length : b.randomOrder - a.randomOrder);
    })[0];
    if (!chosenGroup) break;
    usedPrimarySides.add(chosenGroup.side);

    // Reserva todo o período diurno para um único passeio de dia inteiro.
    const requiredForSide = chosenGroup.candidates.filter((place) => selected.includes(place.id));
    const fullDayRequired = requiredForSide.find((place) => place.durationFilter === "dia-inteiro");
    let places = fullDayRequired ? [fullDayRequired] : requiredForSide.filter((place) => place.durationFilter !== "dia-inteiro").slice(0, defaultLimit);
    const firstRecommendation = chosenGroup.candidates.find((place) => !selected.includes(place.id));
    const limit = places[0]?.durationFilter === "dia-inteiro" || (!places.length && firstRecommendation?.durationFilter === "dia-inteiro") ? 1 : defaultLimit;
    if (!places.length && firstRecommendation) places = [firstRecommendation];
    if (places.length < limit) places.push(...chosenGroup.candidates.filter((place) => place.durationFilter !== "dia-inteiro" && !places.some((current) => current.id === place.id)).slice(0, limit - places.length));

    // Separa a opção noturna e retira os lugares utilizados do conjunto de sugestões restantes.
    let nightOption = places.length > 1
      ? places.find((place) => selected.includes(place.id) && place.durationFilter !== "dia-inteiro" && place.traits.includes("bom-noite") && isSafeAtNight(place))
      : undefined;
    if (nightOption) places = places.filter((place) => place.id !== nightOption?.id);
    places.sort((a, b) => a.distanceKm - b.distanceKm);
    places.forEach((place) => remaining.splice(remaining.findIndex((item) => item.id === place.id), 1));
    // Permite somente atrações com indicação noturna, sem consumir outro passeio de dia inteiro.
    nightOption ??= remaining.find((place) => place.durationFilter !== "dia-inteiro" && place.traits.includes("bom-noite") && isSafeAtNight(place) && (place.routeSide === chosenGroup.side || place.routeSide === "prado"));
    if (nightOption) remaining.splice(remaining.findIndex((item) => item.id === nightOption.id), 1);
    const placeSides = new Set([...places, ...(nightOption ? [nightOption] : [])].map((place) => place.routeSide).filter((side) => side !== "prado"));
    const mixedDirections = placeSides.has("alcobaca") && placeSides.has("cumuruxatiba");

    itinerary.push({
      title: halfDay ? mixedDirections ? "Meio período · roteiro combinado" : `Meio período · ${routeSideLabels[chosenGroup.side]}` : mixedDirections ? `Dia ${day + 1} · roteiro combinado` : `Dia ${day + 1} · ${routeSideLabels[chosenGroup.side]}`,
      subtitle: places.some((place) => place.durationFilter === "dia-inteiro") ? "Dia inteiro reservado · livre somente à noite" : "Paradas na mesma direção",
      places,
      nightOption,
      mixedDirections,
    });
  }

  return itinerary;
}

