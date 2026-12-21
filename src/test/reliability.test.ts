import { describe, expect, it } from "vitest";
import {
  analyses,
  analysisApplies,
  appVacancyAvg,
  city,
  districtByName,
  thresholdText,
  vacancyReliable,
  verdict,
} from "@/lib/radar";
import { recommend } from "@/lib/recommendations";

const d = (name: string) => districtByName.get(name)!;
const analysis = (id: string) => analyses.find((a) => a.id === id)!;

describe.skipIf(city.name !== "Lüneburg")("vacancy is only used where the data carries it", () => {
  it("marks thinly covered districts as uncertain", () => {
    for (const n of ["Ochtmissen", "Ebensberg", "Häcklingen", "Wilschenbruch"])
      expect(vacancyReliable(d(n)), n).toBe(false);
    for (const n of ["Altstadt", "Kreideberg", "Kaltenmoor"])
      expect(vacancyReliable(d(n)), n).toBe(true);
  });
  it("knows how far the grid values are from the official rate", () => {
    expect(city.officialVacancy!.rate).toBe(3.52);
    expect(appVacancyAvg!).toBeCloseTo(11.4, 1);
  });
  it("shows an analysis only where a district meets it", () => {
    for (const a of ["leerstand-versorgung", "wohn-gewerbe-leerstand"])
      expect(analysisApplies(analysis(a), d("Wilschenbruch")), a).toBe(false);
    expect(analysisApplies(analysis("leerstand-versorgung"), d("Ochtmissen"))).toBe(false);
    expect(analysisApplies(analysis("wohn-gewerbe-leerstand"), d("Altstadt"))).toBe(true);
    expect(analysisApplies(analysis("wohnungstausch"), d("Wilschenbruch"))).toBe(true);
    // only 5 % of residents live in matching blocks
    expect(analysisApplies(analysis("wohnungstausch"), d("Mittelfeld"))).toBe(false);
  });
  it("states the lower bar of the commercial analysis", () => {
    const c = analysis("wohn-gewerbe-leerstand").conditions[0]!;
    expect(thresholdText({ ...c, dir: "high" })).toBe("≥ 10 %");
  });
});

describe.skipIf(city.name !== "Lüneburg")("short text and measures agree on scarcity", () => {
  it("calls Bockelsberg and Schützenplatz scarce in both", () => {
    for (const n of ["Bockelsberg", "Schützenplatz", "Mittelfeld"]) {
      expect(verdict(d(n))).toContain("knapp");
      const ids = recommend(
        { wohnflaecheProKopf: d(n).wohnflaecheProKopf },
        { wohnflaecheProKopf: 53.14 },
      ).map((i) => i.id);
      expect(ids, n).toEqual(["knapp"]);
    }
  });
});
