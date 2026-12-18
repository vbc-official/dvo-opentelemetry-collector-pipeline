#!/usr/bin/env python3
"""Python runner and input validator for dvo-opentelemetry-collector-pipeline."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
