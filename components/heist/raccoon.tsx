import { raccoonBox, raccoonMarkup, type Pose } from "@/lib/raccoon";

export const Raccoon = ({ pose, className = "" }: { pose: Pose; className?: string }) => (
  <svg className={`raccoon ${className}`} viewBox={raccoonBox(pose)} aria-hidden="true" dangerouslySetInnerHTML={{ __html: raccoonMarkup(pose) }} />
);
