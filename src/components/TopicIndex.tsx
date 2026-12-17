import Link from "next/link";
import Sparkline from "./Sparkline";
import { Arrow, categoryIcon } from "./Icons";
import type { TopicWithStats } from "@/lib/types";
import { peopleLine } from "@/lib/words";

export default function TopicIndex({ topics }: { topics: TopicWithStats[] }) {
  return (
    <div className="hair-t">
      {topics.map((t) => {
        const Icon = categoryIcon(t.category);
        return (
          <Link key={t.id} href={`/curve/${t.slug}`} className="group grid grid-cols-[auto_1fr_auto_auto] items-center gap-6 py-6 hair-b hover:bg-faint transition-colors">
            <span className="w-9 h-9 flex items-center justify-center hair text-ink-60 group-hover:text-ink group-hover:border-ink transition-colors">
              <Icon size={18} />
            </span>
            <div className="min-w-0">
              <div className="heading text-[clamp(26px,3.4vw,44px)] truncate">{t.name}</div>
              <div className="text-ink-60 text-[15px] mt-1 truncate">{t.hook ?? t.description ?? ""}</div>
            </div>
            <div className="hidden sm:flex items-center gap-4">
              <Sparkline values={t.sparkline} />
              <span className="label text-ink-60 w-28 text-right">{peopleLine(t.count)}{t.markers ? <span className="block text-ink-40">{t.markers} markers</span> : null}</span>
            </div>
            <Arrow className="opacity-50 group-hover:opacity-100 group-hover:translate-x-1 transition" size={22} />
          </Link>
        );
      })}
    </div>
  );
}
