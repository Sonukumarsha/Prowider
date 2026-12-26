export const serviceCatalog = [
  {
    code: "SVC-1",
    name: "Home Renovation",
    description: "Renovation, remodeling and home improvement enquiries",
    mandatoryProviderCodes: ["P01"],
    candidateProviderCodes: ["P02", "P03", "P04"],
    additionalProviderCount: 2,
  },
  {
    code: "SVC-2",
    name: "Solar Installation",
    description: "Residential and commercial solar installation enquiries",
    mandatoryProviderCodes: ["P05"],
    candidateProviderCodes: ["P06", "P07", "P08"],
    additionalProviderCount: 2,
  },
  {
    code: "SVC-3",
    name: "Interior Design",
    description: "Interior planning, design and furnishing enquiries",
    mandatoryProviderCodes: ["P01", "P04"],
    candidateProviderCodes: ["P02", "P03", "P05", "P06", "P07", "P08"],
    additionalProviderCount: 1,
  },
] as const;

export const providerCatalog = [
  { code: "P01", name: "Aarav Spaces", email: "aarav@example.com", serviceCodes: ["SVC-1", "SVC-3"] },
  { code: "P02", name: "Blue Oak Projects", email: "blueoak@example.com", serviceCodes: ["SVC-1", "SVC-3"] },
  { code: "P03", name: "Cedar & Co.", email: "cedar@example.com", serviceCodes: ["SVC-1", "SVC-3"] },
  { code: "P04", name: "Dawnline Studio", email: "dawnline@example.com", serviceCodes: ["SVC-1", "SVC-3"] },
  { code: "P05", name: "Evergreen Energy", email: "evergreen@example.com", serviceCodes: ["SVC-2", "SVC-3"] },
  { code: "P06", name: "Fieldstone Solar", email: "fieldstone@example.com", serviceCodes: ["SVC-2", "SVC-3"] },
  { code: "P07", name: "Golden Hour Homes", email: "goldenhour@example.com", serviceCodes: ["SVC-2", "SVC-3"] },
  { code: "P08", name: "Horizon Works", email: "horizon@example.com", serviceCodes: ["SVC-2", "SVC-3"] },
] as const;
