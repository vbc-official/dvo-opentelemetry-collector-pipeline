<#
.SYNOPSIS
PowerShell runner for standalone skill repository dvo-opentelemetry-collector-pipeline.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/dvo-opentelemetry-collector-pipeline'
)

$ErrorActionPreference = 'Stop'
$SkillId = '138'
$SkillSlug = 'dvo-opentelemetry-collector-pipeline'
$RepoUrl = 'https://github.com/vbc-official/dvo-opentelemetry-collector-pipeline.git'

$RequiredInputs = @(
    @{ Field = 'Telemetry Signals'; Detail = 'Traces, metrics, and/or logs ingested via OTLP gRPC (4317) and HTTP (4318).' },
    @{ Field = 'Deployment Topology'; Detail = 'DaemonSet/sidecar agents forwarding to a centralized Gateway Collector tier.' },
    @{ Field = 'Sampling & Scrubbing Rules'; Detail = 'Error/latency retention policies and attributes/regexes to redact.' },
    @{ Field = 'Export Backends'; Detail = 'Target OTLP/Tempo/Jaeger/Prometheus/Loki/Datadog endpoints and auth headers.' }
)
$Checklist = @(
    'Validated otel-collector-config.yaml with receivers, processors, exporters, and service pipelines',
    'PII/secret scrubbing rules via OTTL/attributes processor',
    'Tail-sampling or head-sampling policy documented with memory sizing',
    'Verified end-to-end distributed trace with W3C traceparent propagation'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Unified Traces, Metrics, and Logs via OpenTelemetry Collector'
            Category = 'Cloud, DevOps & Platform'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
