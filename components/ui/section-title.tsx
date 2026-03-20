import { ReactNode } from "react";

interface SectionTitleProps {
  title: string;
  description?: ReactNode;
}

export function SectionTitle({ title, description }: SectionTitleProps) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
    </div>
  );
}
