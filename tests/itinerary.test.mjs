// Testa a exclusividade dos passeios de dia inteiro e a adequação das sugestões noturnas.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

// Compila os dois módulos puros sem carregar componentes ou serviços externos.
const compile = path => ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const encoded = source => `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const dataUrl = encoded(compile("app/guia/guide-data.ts"));
const { guideDestinations } = await import(dataUrl);
const { generateItinerary } = await import(encoded(compile("app/guia/montar/itinerary.ts").replace('"../guide-data"', JSON.stringify(dataUrl))));
const boatTrips = ["recifes-guaratiba", "abrolhos", "visita-baleias"];

// Verifica a regra central em todos os dias e restringe a noite a atrações compatíveis.
function assertDayDurations(itinerary) {
  const seen = new Set();
  for (const day of itinerary) {
    if (day.places.some(place => place.durationFilter === "dia-inteiro")) {
      assert.equal(day.places.length, 1, "a full-day trip must occupy the entire daytime");
      assert.match(day.subtitle, /Dia inteiro reservado/);
    }
    for (const place of [...day.places, ...(day.nightOption ? [day.nightOption] : [])]) {
      assert.ok(!seen.has(place.id), "destinations must not repeat"); seen.add(place.id);
    }
    if (day.nightOption) {
      assert.ok(day.nightOption.traits.includes("bom-noite"));
      assert.notEqual(day.nightOption.durationFilter, "dia-inteiro");
      assert.ok(!day.nightOption.traits.includes("rio"));
      assert.doesNotMatch(day.nightOption.title, /praia/i);
    }
  }
}

// Cobre o último dia, escolhas excedentes e os dois ritmos disponíveis.
test("boat excursions occupy one full day even with extra selected destinations", () => {
  for (const id of boatTrips) {
    assert.equal(guideDestinations.find(place => place.id === id).durationFilter, "dia-inteiro");
    for (const pace of ["Tranquilo", "Intenso"]) {
      const itinerary = generateItinerary("1", "Casal", pace, [id, "praia-quati", "rio-jucurucu", "centro-historico-prado"]);
      assertDayDurations(itinerary);
      assert.ok(itinerary.some(day => day.places.some(place => place.id === id)));
    }
  }
});

// Cada um dos três passeios recebe seu próprio dia, inclusive quando há noite selecionada.
test("three selected excursions use three separate days and preserve selected night attractions", () => {
  const itinerary = generateItinerary("3", "Casal", "Intenso", [...boatTrips, "centro-historico-prado"]);
  assert.equal(itinerary.length, 3);
  assertDayDurations(itinerary);
  for (const id of boatTrips) assert.ok(itinerary.some(day => day.places.some(place => place.id === id)));
  assert.ok(itinerary.some(day => day.nightOption?.id === "centro-historico-prado"));
});

// Evita a inclusão automática de dia inteiro em meio período e cobre diferentes perfis e sorteios.
test("automatic suggestions respect duration for all groups, paces and availability", () => {
  for (const group of ["Casal", "Família com crianças", "Grupo de amigos", "Com idosos"]) {
    for (const pace of ["Tranquilo", "Intenso"]) {
      for (const availability of ["meio-periodo", "1", "3", "5", "7"]) {
        for (let attempt = 0; attempt < 10; attempt += 1) {
          const itinerary = generateItinerary(availability, group, pace, []);
          assertDayDurations(itinerary);
          if (availability === "meio-periodo") assert.ok(itinerary.every(day => day.places.every(place => place.durationFilter !== "dia-inteiro")));
        }
      }
    }
  }
});
