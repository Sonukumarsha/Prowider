export function selectProviderCodes(
  mandatoryCodes: string[],
  candidateCodes: string[],
  additionalCount: number,
  rotationCursor: number,
  isEligible: (providerCode: string) => boolean,
): { selectedCodes: string[]; nextCursor: number } {
  for (const code of mandatoryCodes) {
    if (!isEligible(code)) {
      throw new Error(`Mandatory provider ${code} is not eligible.`);
    }
  }

  const selectedCodes = [...mandatoryCodes];
  if (candidateCodes.length === 0) {
    if (additionalCount > 0) {
      throw new Error("No candidate providers are configured.");
    }
    return { selectedCodes, nextCursor: 0 };
  }

  const startCursor = rotationCursor % candidateCodes.length;
  let nextCursor = startCursor;
  let selectedAdditional = 0;
  for (
    let offset = 0;
    offset < candidateCodes.length && selectedAdditional < additionalCount;
    offset += 1
  ) {
    const candidateIndex = (startCursor + offset) % candidateCodes.length;
    const candidateCode = candidateCodes[candidateIndex];
    if (isEligible(candidateCode)) {
      selectedCodes.push(candidateCode);
      selectedAdditional += 1;
      nextCursor = (candidateIndex + 1) % candidateCodes.length;
    }
  }

  if (selectedAdditional < additionalCount) {
    throw new Error("Not enough eligible candidate providers.");
  }
  return { selectedCodes, nextCursor };
}
