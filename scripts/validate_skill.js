#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function renderFullPlaybook(payload) {
  const val = validateInput(payload || {});
  const out = [
    `# Playbook: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `Ready: ${val.ready} (${val.readinessPercent}%)`,
    "",
    "## Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((s, i) => {
    out.push(`${i + 1}. ${s.stepTitle}`);
    s.actions.forEach((a) => out.push(`   - ${a}`));
  });
  out.push("", "## Rules");
  SKILL_SPEC.rules.forEach((r) => out.push(`- ${r}`));
  return out.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
