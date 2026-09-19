import Container from "@/components/layout/Container";
import SectionTitle from "@/components/ui/SectionTitle";
import { helpTopics } from "@/data/site";
import { getIcon } from "@/lib/icons";

const ArrowRight = getIcon("ArrowRight");

export default function HelpTopics() {
  return (
    <section className="bg-white py-16">
      <Container>
        <SectionTitle
          align="center"
          title="Need help with something?"
          description="Choose a topic to connect with the right expert"
        />

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {helpTopics.map((topic) => {
            const Icon = getIcon(topic.icon);
            return (
              <a
                key={topic.id}
                href="#live-assistance"
                className="flex flex-col items-start gap-4 rounded-2xl border border-contact-line bg-white p-5 transition-shadow hover:shadow-md"
              >
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: topic.soft, color: topic.accent }}
                >
                  <Icon size={22} />
                </span>
                <span className="text-sm font-semibold leading-snug text-ink">
                  {topic.title}
                </span>
              </a>
            );
          })}

          <div className="flex flex-col justify-between gap-4 rounded-2xl bg-contact-green p-5 text-white">
            <span>
              <span className="block text-base font-bold">Start Live Chat</span>
              <span className="mt-1.5 block text-xs leading-snug text-white/75">
                Chat instantly with our experts now
              </span>
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-contact-green">
              <ArrowRight size={16} />
            </span>
          </div>
        </div>
      </Container>
    </section>
  );
}
