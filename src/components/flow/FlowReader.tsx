import type { Flow } from '@/core/parser';

type Step = Flow['nodes'][string];
type Connection = Flow['edges'][string];

/** Walk from starts; show every branch and list unreachable nodes separately. */
export function collectFlowSteps(flow: Flow) {
  const nodes = new Map(Object.values(flow.nodes).map(node => [node.id, node]));
  const outgoing = new Map<string, Connection[]>();
  for (const edge of Object.values(flow.edges)) {
    const edges = outgoing.get(edge.from) ?? [];
    edges.push(edge);
    outgoing.set(edge.from, edges);
  }
  const queue = [...nodes.values()].filter(node => node.type === 'start');
  const visited = new Set<string>();
  const steps: Step[] = [];
  for (let i = 0; i < queue.length; i++) {
    const node = queue[i];
    if (visited.has(node.id)) continue;
    visited.add(node.id);
    steps.push(node);
    for (const edge of outgoing.get(node.id) ?? []) {
      const target = nodes.get(edge.to);
      if (target && !visited.has(target.id)) queue.push(target);
    }
  }
  return {
    steps,
    detached: [...nodes.values()].filter(node => !visited.has(node.id)),
    nodes,
    outgoing,
  };
}

interface FlowReaderProps {
  flow: Flow;
  roleLabels?: Record<string, string>;
}

export function FlowReader({ flow, roleLabels = {} }: FlowReaderProps) {
  const { steps, detached, nodes, outgoing } = collectFlowSteps(flow);
  function renderStep(step: Step) {
    const edges = outgoing.get(step.id) ?? [];
    const role =
      step.role && Object.hasOwn(roleLabels, step.role) ? roleLabels[step.role] : step.role;
    const description = typeof step.meta?.description === 'string' ? step.meta.description : null;
    const evidence = Array.isArray(step.meta?.requiredEvidence)
      ? step.meta.requiredEvidence.filter((item): item is string => typeof item === 'string')
      : [];
    const byLabel = (edge: Connection) =>
      edge.label?.trim() || (edge.condition?.trim() ? '条件あり（名前未設定）' : '条件なし');
    return (
      <li key={step.id} id={`flow-step-${step.id}`} className="scroll-mt-3">
        <details className="group">
          <summary className="cursor-pointer list-none px-3 py-3 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-800 dark:hover:bg-gray-800 sm:px-4">
            <span className="flex items-start gap-3">
              <span aria-hidden="true" className="mt-0.5 w-4 shrink-0 text-gray-500">
                <span className="group-open:hidden">＋</span>
                <span className="hidden group-open:inline">−</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block break-words text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {step.label}
                </span>
                <span className="mt-1 block break-words text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                  {role ? `担当：${role}` : '担当：未設定'}
                  {edges.length > 1 ? ` ／ ${edges.length}つの行き先` : ''}
                  {step.type === 'start' ? ' ／ 開始' : step.type === 'end' ? ' ／ 終了' : ''}
                </span>
              </span>
            </span>
          </summary>
          <div className="space-y-3 border-t border-gray-100 px-4 py-3 pl-10 text-sm leading-relaxed dark:border-gray-700 sm:pl-11">
            {description && <p className="whitespace-pre-line break-words">{description}</p>}
            {evidence.length > 0 && (
              <p className="break-words">
                <strong>必要な記録：</strong>
                {evidence.join('、')}
              </p>
            )}
            {edges.length > 0 ? (
              <div>
                <h3 className="mb-1 font-semibold">次の手順</h3>
                <ul className="space-y-1">
                  {edges.map(edge => {
                    const target = nodes.get(edge.to);
                    return (
                      <li key={edge.id} className="break-words">
                        {(edges.length > 1 || edge.label || edge.condition) && (
                          <span className="text-gray-600 dark:text-gray-400">
                            {byLabel(edge)}：{' '}
                          </span>
                        )}
                        {target ? (
                          <a
                            href={`#flow-step-${target.id}`}
                            className="text-emerald-900 underline underline-offset-2 dark:text-emerald-300"
                          >
                            {target.label}
                          </a>
                        ) : (
                          '行き先を確認できません'
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : step.type !== 'end' ? (
              <p>次の手順は設定されていません。</p>
            ) : null}
          </div>
        </details>
      </li>
    );
  }

  return (
    <section
      className="mx-auto max-w-4xl space-y-5 text-gray-800 dark:text-gray-200"
      aria-label="業務の手順"
    >
      {flow.businessPurpose && (
        <p className="whitespace-pre-line border-l-2 border-gray-300 pl-3 text-sm leading-relaxed dark:border-gray-600">
          {flow.businessPurpose}
        </p>
      )}
      <div>
        <h2 className="mb-2 text-base font-semibold">業務の手順</h2>
        <p className="mb-3 text-sm text-gray-600 dark:text-gray-400">
          手順を開くと、必要な記録と次の行き先が見られます。
        </p>
        {steps.length > 0 && (
          <ul className="divide-y divide-gray-200 border-y border-gray-200 bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-900">
            {steps.map(renderStep)}
          </ul>
        )}
        {steps.length === 0 && detached.length === 0 && <p>登録された手順はありません。</p>}
      </div>
      {detached.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold">開始点から順序を確認できない手順</h2>
          <ul className="divide-y divide-gray-200 border-y border-gray-200 bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-900">
            {detached.map(renderStep)}
          </ul>
        </div>
      )}
    </section>
  );
}
