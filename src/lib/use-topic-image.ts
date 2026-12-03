import { useEffect, useState } from "react";
import { resolveTopicImageUrl } from "./topic-image";
export function useTopicImage(reference: string | null | undefined) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    setUrl("");
    const load = () => { if (reference) resolveTopicImageUrl(reference).then(value => { if (active) setUrl(value); }).catch(() => { if (active) setUrl(""); }); };
    load();
    const timer = reference?.startsWith("topic-image:") ? setInterval(load, 480000) : undefined;
    return () => { active = false; clearInterval(timer); };
  }, [reference]);
  return url;
}
