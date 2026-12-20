import { getIcon } from "@/lib/icons";
import { getI18n } from "@/lib/i18n/server";
import { defaultTrustBar, type TrustBarSetting } from "@/lib/site-settings";

export default async function TrustBar({
  points = defaultTrustBar,
}: {
  points?: TrustBarSetting[];
}) {
  const { locale, t } = await getI18n();
  const displayPoints =
    locale === "ja"
      ? points.map((point, index) => ({
          ...point,
          title: t.trustBar[index]?.title ?? point.title,
          description: t.trustBar[index]?.description ?? point.description,
        }))
      : points;
  return (
    <div className="w-full">
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6 lg:divide-x lg:divide-line">
        {displayPoints.map((point) => {
          const Icon = getIcon(point.icon);
          return (
            <div key={point.id} className="flex items-start gap-4 lg:pl-6 lg:first:pl-0">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-gold/10 text-brand-gold-dark">
                <Icon size={26} />
              </span>
              <div>
                <h3 className="font-display text-base font-semibold text-ink">
                  {point.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-body">
                  {point.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
