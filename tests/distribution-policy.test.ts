import assert from "node:assert/strict";
import test from "node:test";
import { selectProviderCodes } from "../src/lib/distribution-policy";
import { serviceCatalog } from "../src/lib/service-catalog";

test("service one keeps its required provider and rotates the other two fairly", () => {
  const policy = serviceCatalog[0];
  const eligible = () => true;
  const first = selectProviderCodes(
    [...policy.mandatoryProviderCodes],
    [...policy.candidateProviderCodes],
    policy.additionalProviderCount,
    0,
    eligible,
  );
  const second = selectProviderCodes(
    [...policy.mandatoryProviderCodes],
    [...policy.candidateProviderCodes],
    policy.additionalProviderCount,
    first.nextCursor,
    eligible,
  );

  assert.deepEqual(first.selectedCodes, ["P01", "P02", "P03"]);
  assert.deepEqual(second.selectedCodes, ["P01", "P04", "P02"]);
  assert.equal(second.nextCursor, 1);
});

test("service two and three preserve their required assignment rules", () => {
  const serviceTwo = serviceCatalog[1];
  const serviceThree = serviceCatalog[2];

  assert.deepEqual(
    selectProviderCodes(
      [...serviceTwo.mandatoryProviderCodes],
      [...serviceTwo.candidateProviderCodes],
      serviceTwo.additionalProviderCount,
      0,
      () => true,
    ).selectedCodes,
    ["P05", "P06", "P07"],
  );
  assert.deepEqual(
    selectProviderCodes(
      [...serviceThree.mandatoryProviderCodes],
      [...serviceThree.candidateProviderCodes],
      serviceThree.additionalProviderCount,
      0,
      () => true,
    ).selectedCodes,
    ["P01", "P04", "P02"],
  );
});

test("rotation skips inactive or quota-exhausted candidates", () => {
  const selected = selectProviderCodes(
    ["P01"],
    ["P02", "P03", "P04"],
    2,
    0,
    (code) => code !== "P02",
  );

  assert.deepEqual(selected.selectedCodes, ["P01", "P03", "P04"]);
  assert.equal(selected.nextCursor, 0);
});

test("distribution fails if a required provider or candidate capacity is unavailable", () => {
  assert.throws(
    () => selectProviderCodes(["P01"], ["P02", "P03"], 1, 0, (code) => code !== "P01"),
    /Mandatory provider P01 is not eligible/,
  );
  assert.throws(
    () => selectProviderCodes(["P01"], ["P02", "P03"], 2, 0, (code) => code !== "P03"),
    /Not enough eligible candidate providers/,
  );
});
