param(
    [int]$Port = 3000
)

$ErrorActionPreference = "Stop"

function Get-PortConnections {
    param(
        [int]$TargetPort
    )

    return Get-NetTCPConnection -LocalPort $TargetPort -ErrorAction SilentlyContinue
}

$connections = Get-PortConnections -TargetPort $Port

if (-not $connections) {
    Write-Host "No TCP connections found on port $Port."
    exit 0
}

$listeningConnections = $connections | Where-Object { $_.State -eq "Listen" }
$procIds = $listeningConnections | Select-Object -ExpandProperty OwningProcess -Unique

if (-not $procIds) {
    Write-Host "No listening process found on port $Port."
    exit 0
}

Write-Host "Found process(es) listening on port ${Port}:"
foreach ($processId in $procIds) {
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if ($null -ne $process) {
        Write-Host "- PID $processId ($($process.ProcessName))"
    }
    else {
        Write-Host "- PID $processId (process already exited)"
    }
}

foreach ($processId in $procIds) {
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue

    if ($null -eq $process) {
        Write-Host "PID $processId is no longer running."
        continue
    }

    Write-Host "Stopping PID $processId ($($process.ProcessName))..."
    Stop-Process -Id $processId -Force -ErrorAction Stop
}

Start-Sleep -Milliseconds 500

$remainingListening = Get-PortConnections -TargetPort $Port | Where-Object { $_.State -eq "Listen" }

if ($remainingListening) {
    $remainingProcIds = $remainingListening | Select-Object -ExpandProperty OwningProcess -Unique
    Write-Error "Port ${Port} is still in use by PID(s): $($remainingProcIds -join ', ')"
}

Write-Host "Port ${Port} is free."
