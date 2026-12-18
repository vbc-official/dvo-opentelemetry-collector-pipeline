#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="138"
SKILL_SLUG="dvo-opentelemetry-collector-pipeline"
REPO_URL="https://github.com/vbc-official/dvo-opentelemetry-collector-pipeline.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Telemetry Signals" "Traces, metrics, and/or logs ingested via OTLP gRPC (4317) and HTTP (4318)."
  printf '  - %s: %s\n' "Deployment Topology" "DaemonSet/sidecar agents forwarding to a centralized Gateway Collector tier."
  printf '  - %s: %s\n' "Sampling & Scrubbing Rules" "Error/latency retention policies and attributes/regexes to redact."
  printf '  - %s: %s\n' "Export Backends" "Target OTLP/Tempo/Jaeger/Prometheus/Loki/Datadog endpoints and auth headers."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Validated otel-collector-config.yaml with receivers, processors, exporters, and service pipelines"
  printf '%s\n' "2. [ ] PII/secret scrubbing rules via OTTL/attributes processor"
  printf '%s\n' "3. [ ] Tail-sampling or head-sampling policy documented with memory sizing"
  printf '%s\n' "4. [ ] Verified end-to-end distributed trace with W3C traceparent propagation"
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
