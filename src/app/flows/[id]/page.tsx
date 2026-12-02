/**
 * FlowOps - Flow Detail Page
 *
 * フロー詳細ページ
 */

import { notFound } from 'next/navigation';
import { getFlow, getFlowYaml, getFlowRoleLabels } from '@/lib/flow-service';
import { sha256 } from '@/core/patch';
import { FlowViewerClient } from './FlowViewerClient';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const flowData = await getFlow(id);

  if (!flowData) {
    return { title: 'Flow Not Found - FlowOps' };
  }

  return {
    title: `${flowData.flow.title} - FlowOps`,
    description: `${flowData.flow.layer} フロー: ${flowData.flow.title}`,
  };
}

export default async function FlowDetailPage({ params }: PageProps) {
  const { id } = await params;
  const flowData = await getFlow(id);

  if (!flowData) {
    notFound();
  }

  const [yamlContent, roleLabels] = await Promise.all([getFlowYaml(id), getFlowRoleLabels()]);
  // グリッド編集の陳腐化検知用ハッシュ(サーバ側で計算: sha256 は node crypto 依存)
  const baseHash = yamlContent ? sha256(yamlContent) : undefined;

  return (
    <div className="h-[calc(100vh-0px)]">
      <FlowViewerClient
        flow={flowData.flow}
        mermaidContent={flowData.mermaid}
        yamlContent={yamlContent || undefined}
        baseHash={baseHash}
        roleLabels={roleLabels}
      />
    </div>
  );
}
