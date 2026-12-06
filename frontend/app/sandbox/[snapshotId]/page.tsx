import { SandboxView } from "@/components/tactics/sandbox-view";

export default async function SandboxPage({ params }: PageProps<"/sandbox/[snapshotId]">) {
  const { snapshotId } = await params;
  return <SandboxView snapshotId={decodeURIComponent(snapshotId)} />;
}
