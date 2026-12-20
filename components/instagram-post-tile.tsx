"use client";

import Image from "next/image";

import type { InstagramWallPost } from "@/lib/instagram";
import { IgIcon, Slot } from "./ui";

export function InstagramPostTile({ post, fill = false, reel = false }: { post: InstagramWallPost; fill?: boolean; reel?: boolean }) {
  return (
    <a
      href={post.permalink}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={reel || post.isVideo ? "ריל באינסטגרם" : "פוסט באינסטגרם"}
      className={`ig-tile${reel ? " ig-tile--reel" : ""}`}
    >
      <span className="ig-tile__media" style={fill || reel ? undefined : { aspectRatio: post.aspectRatio.replace("/", " / ") }}>
        {post.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <Image src={post.imageUrl} alt="" fill sizes="(max-width: 760px) 50vw, 25vw" draggable={false} />
        ) : post.slotId ? (
          <Slot id={post.slotId} placeholder="פוסט" />
        ) : (
          <span className="ig-tile__ph">פוסט</span>
        )}
      </span>
      <span className="ig-tile__overlay" aria-hidden>
        <span className="ig-tile__ig">
          <IgIcon />
        </span>
      </span>
      {reel || post.isVideo ? (
        <span className="ig-tile__play" aria-hidden>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5v14l11-7L8 5z" />
          </svg>
        </span>
      ) : null}
    </a>
  );
}
