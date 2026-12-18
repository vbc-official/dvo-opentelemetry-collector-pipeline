---
name: dvo-opentelemetry-collector-pipeline
description: >-
  Use when: Services send telemetry directly to vendor SDKs, creating lock-in and inconsistent trace context propagation. Configures vendor-neutral OpenTelemetry Collector pipelines for distributed tracing, metrics, and structured logs with tail-based sampling, PII scrubbing, and resilient batching. Produces: Validated otel-collector-config.yaml with receivers, processors, exporters, and service pipelines. | Kích hoạt khi cần: Hợp nhất Trace, Metric và Log qua OpenTelemetry Collector - Cấu hình pipeline OpenTelemetry Collector độc lập nhà cung cấp cho distributed tracing, metric và log có cấu trúc với tail-based sampling, ẩn PII và batching bền bỉ..
---

# Unified Traces, Metrics, and Logs via OpenTelemetry Collector (Hợp nhất Trace, Metric và Log qua OpenTelemetry Collector)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Cloud, DevOps & Platform | **Repository:** `vbc-official/dvo-opentelemetry-collector-pipeline`
> **VI Summary:** Cấu hình pipeline OpenTelemetry Collector độc lập nhà cung cấp cho distributed tracing, metric và log có cấu trúc với tail-based sampling, ẩn PII và batching bền bỉ.

## 1. When to Use / Khi nào kích hoạt
- Services send telemetry directly to vendor SDKs, creating lock-in and inconsistent trace context propagation.
- High trace volume drives up observability bills and needs intelligent tail-based sampling (keep 100% errors/slow traces, sample healthy ones).
- Sensitive headers, tokens, or PII leak into spans and logs before leaving the cluster.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Decouple application instrumentation (OTLP) from backend vendors using the OpenTelemetry Collector.
- Always place memory_limiter first in every processor pipeline to prevent Collector OOMKills under traffic spikes.
- Propagate W3C TraceContext (traceparent) consistently across HTTP, gRPC, and async message queues.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Telemetry Signals** | Traces, metrics, and/or logs ingested via OTLP gRPC (4317) and HTTP (4318). |
| **Deployment Topology** | DaemonSet/sidecar agents forwarding to a centralized Gateway Collector tier. |
| **Sampling & Scrubbing Rules** | Error/latency retention policies and attributes/regexes to redact. |
| **Export Backends** | Target OTLP/Tempo/Jaeger/Prometheus/Loki/Datadog endpoints and auth headers. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Processor order rule: memory_limiter MUST be first; batch MUST be near the end before exporters.
- Tail-sampling memory sizing: num_traces >= peak_traces_per_sec * decision_wait_seconds * 1.5.
- Always enable sending_queue with retry_on_failure on exporters to survive brief backend outages.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Running tail_sampling across multiple replicas without traceID-aware load balancing, splitting spans of one trace across different collectors.
- [!] Omitting memory_limiter, causing the Collector to OOM-loop during traffic bursts.
- [!] Using deprecated jaeger/zipkin receivers when apps can emit native OTLP.

### Verification Checklist
- [ ] Validated otel-collector-config.yaml with receivers, processors, exporters, and service pipelines
- [ ] PII/secret scrubbing rules via OTTL/attributes processor
- [ ] Tail-sampling or head-sampling policy documented with memory sizing
- [ ] Verified end-to-end distributed trace with W3C traceparent propagation
