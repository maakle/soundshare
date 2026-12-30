import { expect, it } from "vitest";
import { layoutRail } from "./layout";

const CARD = 200;
const GAP = 10;

it("centres cards on their moment when there's room", () => {
  expect(layoutRail([0.5], CARD, GAP, 1000).lefts).toEqual([400]);
});

it("keeps cards inside the edges", () => {
  expect(layoutRail([0, 1], CARD, GAP, 1000).lefts).toEqual([0, 800]);
});

it("spreads colliding cards evenly around where they belong", () => {
  expect(layoutRail([0.5, 0.5], CARD, GAP, 1000).lefts).toEqual([295, 505]);
});

it.each([
  [[0, 0.01, 0.02, 0.9]],
  [[0.3, 0.45, 0.5, 0.52]],
  [[0.97, 0.98, 0.99, 1]],
  [Array.from({ length: 12 }, (_, i) => (i / 12) ** 2)],
])("never overlaps or overflows: %j", (positions) => {
  const { lefts, width } = layoutRail(positions, CARD, GAP, 1000);
  expect(lefts).toHaveLength(positions.length);
  expect(lefts[0]).toBeGreaterThanOrEqual(0);
  expect(lefts.at(-1)! + CARD).toBeLessThanOrEqual(width + 0.001);
  for (let i = 1; i < lefts.length; i++) {
    expect(lefts[i] - lefts[i - 1]).toBeGreaterThanOrEqual(CARD + GAP - 0.001);
  }
});
