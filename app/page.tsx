import { portfolioContent } from "@/data/content";
import { resolvePublicMedia } from "@/lib/media";
import { PortfolioClient } from "@/components/PortfolioClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const media = resolvePublicMedia();
  return <PortfolioClient content={portfolioContent} media={media} />;
}
