import { processDueSubscriptionCycles } from "@/lib/services/cycle-processor";

async function main() {
  const startedAt = new Date();
  const result = await processDueSubscriptionCycles(startedAt);

  console.log(
    JSON.stringify(
      {
        ok: result.errors.length === 0,
        processedAt: startedAt.toISOString(),
        processedSubscriptions: result.processedSubscriptions,
        advancedCycles: result.advancedCycles,
        expiredSubscriptions: result.expiredSubscriptions,
        errors: result.errors
      },
      null,
      2
    )
  );

  if (result.errors.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Falha ao processar os ciclos:", error);
  process.exit(1);
});
