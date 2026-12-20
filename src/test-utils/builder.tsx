/** The team page with its editor layer, as BuilderShell puts them together. */
import { useRef } from "react";
import { TeamBuilder } from "@/features/team-builder/team-builder";
import { EditorLayer } from "@/features/team-builder/edit-screen";

export function TestBuilder() {
  const pageRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div ref={pageRef} data-testid="team-page">
        <TeamBuilder />
      </div>
      <EditorLayer underlayRef={pageRef} />
    </>
  );
}
