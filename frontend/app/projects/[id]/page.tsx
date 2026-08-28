import { ProjectDetailView } from "@/components/ProjectDetailView";

export default async function ProjectPage(props: PageProps<"/projects/[id]">) {
  const { id } = await props.params;
  return <ProjectDetailView id={id} />;
}
