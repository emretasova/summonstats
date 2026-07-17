import type { GameAssetDescriptor } from "@summonstats/static-data";
import type { ReactNode } from "react";

export { GameAsset } from "./GameAsset";

export type ImageDescriptor = Pick<
  GameAssetDescriptor,
  "url" | "width" | "height" | "alt" | "rightsReview"
>;

export type VideoDescriptor = {
  mp4Url?: string;
  webmUrl?: string;
  width: number;
  height: number;
  rightsReview: GameAssetDescriptor["rightsReview"];
};

export function BrandLogo({
  source = "/brand/summonstats-logo.review.png",
  width = 1303,
  height = 155,
  alt = "SummonStats",
}: {
  source?: string;
  width?: number;
  height?: number;
  alt?: string;
}) {
  return (
    <img
      className="ss-brand-logo"
      src={source}
      width={width}
      height={height}
      alt={alt}
      decoding="async"
    />
  );
}

export function AtmosphereMedia({
  kind,
  poster,
  video,
  focalPoint = "50% 50%",
  overlay = "hero-readable",
  decorative = true,
}: {
  kind: "image" | "video" | "gradient";
  poster?: ImageDescriptor;
  video?: VideoDescriptor;
  focalPoint?: string;
  overlay?: "hero-readable" | "soft" | "none";
  decorative?: boolean;
}) {
  return (
    <div
      className={`ss-atmosphere ss-atmosphere--${overlay}`}
      aria-hidden={decorative || undefined}
      data-media-kind={kind}
      style={{ "--ss-media-focal-point": focalPoint } as React.CSSProperties}
    >
      {kind === "video" && poster && video ? (
        <video
          className="ss-atmosphere__video"
          width={video.width}
          height={video.height}
          poster={poster.url}
          muted
          loop
          playsInline
          preload="metadata"
          tabIndex={-1}
        >
          {video.webmUrl ? (
            <source
              src={video.webmUrl}
              type="video/webm"
              media="(min-width: 1025px) and (prefers-reduced-motion: no-preference)"
            />
          ) : null}
          {video.mp4Url ? (
            <source
              src={video.mp4Url}
              type="video/mp4"
              media="(min-width: 1025px) and (prefers-reduced-motion: no-preference)"
            />
          ) : null}
        </video>
      ) : null}
      {poster ? (
        <img
          className="ss-atmosphere__poster"
          src={poster.url}
          width={poster.width}
          height={poster.height}
          alt={decorative ? "" : poster.alt}
          decoding="async"
        />
      ) : null}
    </div>
  );
}

export function Reveal({ children }: { children: ReactNode }) {
  return <div className="ss-motion ss-motion--reveal">{children}</div>;
}

export function FloatLayer({ children }: { children: ReactNode }) {
  return <div className="ss-motion ss-motion--float">{children}</div>;
}

export function ReducedMotionBoundary({ children }: { children: ReactNode }) {
  return <div className="ss-reduced-motion-boundary">{children}</div>;
}
