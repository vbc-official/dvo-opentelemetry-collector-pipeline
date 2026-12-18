import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "138",
  "slug": "dvo-opentelemetry-collector-pipeline",
  "title": "Unified Traces, Metrics, and Logs via OpenTelemetry Collector",
  "description": "Configures vendor-neutral OpenTelemetry Collector pipelines for distributed tracing, metrics, and structured logs with tail-based sampling, PII scrubbing, and resilient batching.",
  "category": "Cloud, DevOps & Platform",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Telemetry Signals",
      "detail": "Traces, metrics, and/or logs ingested via OTLP gRPC (4317) and HTTP (4318)."
    },
    {
      "field": "Deployment Topology",
      "detail": "DaemonSet/sidecar agents forwarding to a centralized Gateway Collector tier."
    },
    {
      "field": "Sampling & Scrubbing Rules",
      "detail": "Error/latency retention policies and attributes/regexes to redact."
    },
    {
      "field": "Export Backends",
      "detail": "Target OTLP/Tempo/Jaeger/Prometheus/Loki/Datadog endpoints and auth headers."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Design Agent-to-Gateway Collector Topology",
      "actions": [
        "Deploy lightweight node-local agents to receive OTLP from apps and enrich k8sattributes (pod, namespace, node).",
        "Route traces via loadbalancing exporter (by traceID) to a stateful Gateway tier if using tail_sampling."
      ]
    },
    {
      "stepTitle": "Configure Receivers and Mandatory Processors",
      "actions": [
        "Enable otlp receiver (gRPC 4317, HTTP 4318) and configure memory_limiter as the very first processor.",
        "Add batch processor to compress and group payloads before export."
      ]
    },
    {
      "stepTitle": "Implement PII Redaction and Attribute Hygiene",
      "actions": [
        "Use attributes and transform (OTTL) processors to delete or hash authorization headers, cookies, emails, and credit card patterns.",
        "Normalize service.name, deployment.environment, and service.version resource attributes."
      ]
    },
    {
      "stepTitle": "Configure Tail-Based Sampling (If Required)",
      "actions": [
        "Add tail_sampling processor on the Gateway tier to retain 100% of status_code=ERROR and latency > threshold, plus 1-5% probabilistic baseline.",
        "Size decision_wait and num_traces to match peak traces per second."
      ]
    },
    {
      "stepTitle": "Verify Pipeline Health and End-to-End Trace Continuity",
      "actions": [
        "Validate config with otelcol --config=config.yaml --dry-run (or validate subcommand).",
        "Inspect Collector internal metrics (otelcol_exporter_sent_spans, otelcol_processor_refused_spans) and verify full parent-child traces in backend."
      ]
    }
  ],
  "rules": [
    "Processor order rule: memory_limiter MUST be first; batch MUST be near the end before exporters.",
    "Tail-sampling memory sizing: num_traces >= peak_traces_per_sec * decision_wait_seconds * 1.5.",
    "Always enable sending_queue with retry_on_failure on exporters to survive brief backend outages."
  ],
  "pitfalls": [
    "Running tail_sampling across multiple replicas without traceID-aware load balancing, splitting spans of one trace across different collectors.",
    "Omitting memory_limiter, causing the Collector to OOM-loop during traffic bursts.",
    "Using deprecated jaeger/zipkin receivers when apps can emit native OTLP."
  ],
  "checklist": [
    "Validated otel-collector-config.yaml with receivers, processors, exporters, and service pipelines",
    "PII/secret scrubbing rules via OTTL/attributes processor",
    "Tail-sampling or head-sampling policy documented with memory sizing",
    "Verified end-to-end distributed trace with W3C traceparent propagation"
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
