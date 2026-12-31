"use client";

import { useEffect, useRef } from "react";
import { content } from "@/content.js";
import { stageMarkup } from "@/stage.js";

// The words are rendered on the server. The 3D world is loaded on top of them in the browser.
const markup = { __html: stageMarkup(content) };

export default function Surprise() {
  const sky = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLElement>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let gone = false;
    import("@/start.js").then(({ start }) => {
      if (!gone && stage.current && sky.current) stop = start(stage.current, sky.current);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, []);

  return (
    <>
      <div id="sky" ref={sky} aria-hidden="true" />
      <div id="track" aria-hidden="true" />
      <main id="stage" ref={stage} dangerouslySetInnerHTML={markup} />
    </>
  );
}
