# Unified Traces, Metrics, and Logs via OpenTelemetry Collector (Hợp nhất Trace, Metric và Log qua OpenTelemetry Collector)

> **Category / Danh mục:** Cloud, DevOps & Platform | **Repository:** `vbc-official/dvo-opentelemetry-collector-pipeline` | **License:** MIT

- **EN:** Configures vendor-neutral OpenTelemetry Collector pipelines for distributed tracing, metrics, and structured logs with tail-based sampling, PII scrubbing, and resilient batching.
- **VI:** **Hợp nhất Trace, Metric và Log qua OpenTelemetry Collector** - Cấu hình pipeline OpenTelemetry Collector độc lập nhà cung cấp cho distributed tracing, metric và log có cấu trúc với tail-based sampling, ẩn PII và batching bền bỉ.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Unified Traces, Metrics, and Logs via OpenTelemetry Collector** (**Hợp nhất Trace, Metric và Log qua OpenTelemetry Collector**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Services send telemetry directly to vendor SDKs, creating lock-in and inconsistent trace context propagation.
- High trace volume drives up observability bills and needs intelligent tail-based sampling (keep 100% errors/slow traces, sample healthy ones).
- Sensitive headers, tokens, or PII leak into spans and logs before leaving the cluster.

**Sample Prompts (EN / VI):**
- *"Use `dvo-opentelemetry-collector-pipeline` to execute Unified Traces, Metrics, and Logs via OpenTelemetry Collector for my current project."*
- *"Áp dụng skill `dvo-opentelemetry-collector-pipeline` (Hợp nhất Trace, Metric và Log qua OpenTelemetry Collector) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Unified Traces, Metrics, and Logs via OpenTelemetry Collector."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Decouple application instrumentation (OTLP) from backend vendors using the OpenTelemetry Collector.
- Always place memory_limiter first in every processor pipeline to prevent Collector OOMKills under traffic spikes.
- Propagate W3C TraceContext (traceparent) consistently across HTTP, gRPC, and async message queues.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Telemetry Signals** | Traces, metrics, and/or logs ingested via OTLP gRPC (4317) and HTTP (4318). |
| **Deployment Topology** | DaemonSet/sidecar agents forwarding to a centralized Gateway Collector tier. |
| **Sampling & Scrubbing Rules** | Error/latency retention policies and attributes/regexes to redact. |
| **Export Backends** | Target OTLP/Tempo/Jaeger/Prometheus/Loki/Datadog endpoints and auth headers. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Telemetry Signals": "<Traces, metrics, and/or logs ingested via OTLP g>",
  "Deployment Topology": "<DaemonSet/sidecar agents forwarding to a central>",
  "Sampling & Scrubbing Rules": "<Error/latency retention policies and attributes/>",
  "Export Backends": "<Target OTLP/Tempo/Jaeger/Prometheus/Loki/Datadog>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Design Agent-to-Gateway Collector Topology
  - Deploy lightweight node-local agents to receive OTLP from apps and enrich k8sattributes (pod, namespace, node).
  - Route traces via loadbalancing exporter (by traceID) to a stateful Gateway tier if using tail_sampling.

### Step 2: Configure Receivers and Mandatory Processors
  - Enable otlp receiver (gRPC 4317, HTTP 4318) and configure memory_limiter as the very first processor.
  - Add batch processor to compress and group payloads before export.

### Step 3: Implement PII Redaction and Attribute Hygiene
  - Use attributes and transform (OTTL) processors to delete or hash authorization headers, cookies, emails, and credit card patterns.
  - Normalize service.name, deployment.environment, and service.version resource attributes.

### Step 4: Configure Tail-Based Sampling (If Required)
  - Add tail_sampling processor on the Gateway tier to retain 100% of status_code=ERROR and latency > threshold, plus 1-5% probabilistic baseline.
  - Size decision_wait and num_traces to match peak traces per second.

### Step 5: Verify Pipeline Health and End-to-End Trace Continuity
  - Validate config with otelcol --config=config.yaml --dry-run (or validate subcommand).
  - Inspect Collector internal metrics (otelcol_exporter_sent_spans, otelcol_processor_refused_spans) and verify full parent-child traces in backend.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Processor order rule: memory_limiter MUST be first; batch MUST be near the end before exporters.
- Tail-sampling memory sizing: num_traces >= peak_traces_per_sec * decision_wait_seconds * 1.5.
- Always enable sending_queue with retry_on_failure on exporters to survive brief backend outages.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Running tail_sampling across multiple replicas without traceID-aware load balancing, splitting spans of one trace across different collectors.
- [!] Omitting memory_limiter, causing the Collector to OOM-loop during traffic bursts.
- [!] Using deprecated jaeger/zipkin receivers when apps can emit native OTLP.

### Verification Checklist
- [ ] Validated otel-collector-config.yaml with receivers, processors, exporters, and service pipelines
- [ ] PII/secret scrubbing rules via OTTL/attributes processor
- [ ] Tail-sampling or head-sampling policy documented with memory sizing
- [ ] Verified end-to-end distributed trace with W3C traceparent propagation

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/dvo-opentelemetry-collector-pipeline.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\dvo-opentelemetry-collector-pipeline` (Windows) or `~/.gemini/config/plugins/dvo-opentelemetry-collector-pipeline` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/dvo-opentelemetry-collector-pipeline/` into `.agents/skills/dvo-opentelemetry-collector-pipeline` or `.claude/skills/dvo-opentelemetry-collector-pipeline`.

### Repository Layout / Cấu trúc tệp
```text
dvo-opentelemetry-collector-pipeline/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/dvo-opentelemetry-collector-pipeline/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
