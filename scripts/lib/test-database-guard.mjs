// Stops test/seed scripts from writing to the client's live database.
//
// These scripts create demo rows, test bookings and a dev admin account. They
// are for a developer's own Supabase project only. If .env points at a
// protected project, the script exits before touching anything.
//
// Protected projects: the built-in list below, plus any refs in
// PROTECTED_SUPABASE_REFS (comma-separated) in .env.
// Deliberate override for a one-off, agreed run: ALLOW_PROTECTED_DATABASE=yes

/** Project refs of live (client) Supabase projects. */
const PROTECTED_SUPABASE_REFS = [
  "hwsqyvellomgrhegiraa", // Fly Time client production
];

export function assertTestDatabase(supabaseUrl, scriptName, env = process.env) {
  let ref;

  try {
    ref = new URL(supabaseUrl).hostname.split(".")[0];
  } catch {
    // Missing/invalid URL: the script's own env checks report it.
    return;
  }

  const extra = (env.PROTECTED_SUPABASE_REFS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (![...PROTECTED_SUPABASE_REFS, ...extra].includes(ref)) {
    return;
  }

  if (env.ALLOW_PROTECTED_DATABASE === "yes" || process.env.ALLOW_PROTECTED_DATABASE === "yes") {
    console.warn(`[${scriptName}] ALLOW_PROTECTED_DATABASE=yes: running against protected project ${ref}.`);
    return;
  }

  console.error(
    [
      `[${scriptName}] Refusing to run: .env points at the client's live Supabase project (${ref}).`,
      "This script writes demo/test data and is for your own test database only.",
      "Switch .env to your test project, or set ALLOW_PROTECTED_DATABASE=yes for a deliberate one-off run.",
    ].join("\n"),
  );
  process.exit(1);
}
