import { connectToDatabase } from "../src/lib/db";
import { Provider, Service } from "../src/lib/models";
import { providerCatalog, serviceCatalog } from "../src/lib/service-catalog";

async function seed() {
  await connectToDatabase();

  for (const service of serviceCatalog) {
    await Service.updateOne(
      { code: service.code },
      {
        $setOnInsert: {
          ...service,
          rotationCursor: 0,
        },
      },
      { upsert: true },
    );
  }

  for (const provider of providerCatalog) {
    await Provider.updateOne(
      { code: provider.code },
      {
        $setOnInsert: {
          ...provider,
          isActive: true,
          monthlyQuota: 10,
          monthlyLeadCount: 0,
          quotaMonth: "",
        },
      },
      { upsert: true },
    );
  }

  console.log(`Seeded ${serviceCatalog.length} services and ${providerCatalog.length} providers.`);
  await (await import("mongoose")).default.disconnect();
}

seed().catch(async (error: unknown) => {
  console.error("Database seeding failed:", error);
  await (await import("mongoose")).default.disconnect();
  process.exitCode = 1;
});
