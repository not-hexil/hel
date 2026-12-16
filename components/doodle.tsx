import { BoilFilter, DoodleIcon } from "@oreo-design/doodle-icons";

export const Doodle = ({ name, size = 32 }: { name: string; size?: number }) => (
  <DoodleIcon name={name} size={size} className="doodle" aria-hidden="true" />
);

export const DoodleFilter = () => <BoilFilter id="boil" />;
