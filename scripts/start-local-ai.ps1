param([switch]$Cpu)

$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA 'ITerview\local-ai'
$server = Join-Path $root 'llama-b13171-vulkan\llama-server.exe'
$model = Join-Path $root 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf'
$port = 18080
$baseUrl = "http://127.0.0.1:$port"
$modelId = 'iterview-qwen3-4b'

function Test-LocalModel {
    try {
        $models = Invoke-RestMethod -Uri "$baseUrl/v1/models" -TimeoutSec 2 -ErrorAction Stop
        return $modelId -in $models.data.id
    } catch {
        return $false
    }
}

if (Test-LocalModel) {
    Write-Output "ITerview AI is already available at $baseUrl/v1"
    exit 0
}

if (!(Test-Path -LiteralPath $server -PathType Leaf) -or
    !(Test-Path -LiteralPath $model -PathType Leaf) -or
    (Get-Item -LiteralPath $model).Length -ne 2497281120) {
    throw "The local AI runtime or complete model is missing from $root."
}

if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) {
    throw "Port $port is already in use."
}

$gpuLayers = if ($Cpu) { '0' } else { '99' }
$arguments = @(
    '--model', ('"{0}"' -f $model),
    '--alias', $modelId,
    '--host', '127.0.0.1',
    '--port', "$port",
    '--ctx-size', '8192',
    '--parallel', '1',
    '--threads', '6',
    '--n-gpu-layers', $gpuLayers,
    '--no-webui',
    '--log-disable'
)
$process = Start-Process -FilePath $server -ArgumentList $arguments -WorkingDirectory (Split-Path -Parent $server) -WindowStyle Hidden -PassThru
for ($attempt = 0; $attempt -lt 80; $attempt++) {
    if (Test-LocalModel) {
        Write-Output "ITerview AI is ready at $baseUrl/v1"
        exit 0
    }
    if ($process.HasExited) {
        throw "The local AI process exited with code $($process.ExitCode)."
    }
    Start-Sleep -Milliseconds 500
}
throw 'The AI model has not finished loading.'
