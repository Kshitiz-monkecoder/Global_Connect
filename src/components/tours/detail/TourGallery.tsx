import Image from "next/image";
import { getIcon } from "@/lib/icons";

const ChevronRight = getIcon("ChevronRight");

export default function TourGallery({ images }: { images: string[] }) {
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
          Trip Gallery
        </h2>
        <button
          type="button"
          className="flex items-center gap-1 text-sm font-semibold text-tours-purple transition-colors hover:text-tours-purple-dark"
        >
          View All
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((image, index) => (
          <span
            key={`${image}-${index}`}
            className="relative aspect-[4/3] overflow-hidden rounded-xl"
          >
            <Image
              src={image}
              alt=""
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
              className="object-cover transition-transform duration-300 hover:scale-105"
            />
          </span>
        ))}
      </div>
    </section>
  );
}
