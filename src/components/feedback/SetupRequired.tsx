import Container from "@/components/layout/Container";
import { getIcon } from "@/lib/icons";

const TriangleAlert = getIcon("TriangleAlert");

export default function SetupRequired({ missing }: { missing: string[] }) {
  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-cream py-16">
      <Container>
        <div className="mx-auto max-w-xl rounded-3xl border border-line bg-white p-8 shadow-sm sm:p-10">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-gold/15 text-brand-gold-dark">
            <TriangleAlert size={24} />
          </span>
          <h1 className="mt-5 font-display text-2xl font-extrabold text-ink">
            Setup required
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-body">
            Setup required &mdash; add the missing environment variables, then
            restart the server.
          </p>

          {missing.length > 0 && (
            <ul className="mt-5 flex flex-col gap-2">
              {missing.map((name) => (
                <li
                  key={name}
                  className="rounded-xl border border-line bg-cream px-4 py-2.5 font-mono text-sm text-ink"
                >
                  {name}
                </li>
              ))}
            </ul>
          )}

          <p className="mt-5 text-xs leading-relaxed text-body">
            Add them to <code className="font-mono text-ink">.env.local</code>{" "}
            (copy from <code className="font-mono text-ink">.env.example</code>
            ). Anon key also works in place of the publishable key. See{" "}
            <code className="font-mono text-ink">README.md</code> for setup
            instructions.
          </p>
        </div>
      </Container>
    </main>
  );
}
