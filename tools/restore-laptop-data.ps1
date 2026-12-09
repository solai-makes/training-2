param(
  [string]$BackupDirectory = (Join-Path $PSScriptRoot '../.local/laptop-transfer'),
  [switch]$CheckOnly
)
$ErrorActionPreference = 'Stop'
$repoRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..')).TrimEnd('\','/')
$dockerCommand = Get-Command docker -ErrorAction SilentlyContinue
if ($dockerCommand) { $dockerBinary = $dockerCommand.Source }
else {
  $dockerBinary = Join-Path $env:LOCALAPPDATA 'Programs/DockerDesktop/resources/bin/docker.exe'
  if (!(Test-Path -LiteralPath $dockerBinary)) { $dockerBinary = Join-Path $env:ProgramFiles 'Docker/Docker/resources/bin/docker.exe' }
  if (!(Test-Path -LiteralPath $dockerBinary)) { throw 'Start Docker Desktop and make its Docker CLI available.' }
}
function Invoke-DockerChecked([string[]]$Arguments) {
  $result = & $dockerBinary @Arguments
  if ($LASTEXITCODE -ne 0) { throw "Docker command failed: $($Arguments[0])" }
  return $result
}
function Normalize-Folder([string]$Folder) {
  return [IO.Path]::GetFullPath($Folder.Replace('\\','\')).TrimEnd('\','/').ToLowerInvariant()
}
$app = $null
$appIds = @(Invoke-DockerChecked @('ps','-aq','--filter','label=devcontainer.local_folder'))
foreach ($appId in $appIds) {
  if (!$appId) { continue }
  $candidate = (Invoke-DockerChecked @('inspect',$appId) | ConvertFrom-Json)[0]
  $folder = $candidate.Config.Labels.'devcontainer.local_folder'
  if ($folder -and (Normalize-Folder $folder) -eq (Normalize-Folder $repoRoot)) { $app = $candidate; break }
}
if (!$app) { throw 'First open this checkout in VS Code and choose Dev Containers: Reopen in Container.' }
$project = $app.Config.Labels.'com.docker.compose.project'
$databaseIds = @(Invoke-DockerChecked @('ps','-q','--filter',"label=com.docker.compose.project=$project",'--filter','label=com.docker.compose.service=db'))
$cognitoIds = @(Invoke-DockerChecked @('ps','-q','--filter',"label=com.docker.compose.project=$project",'--filter','label=com.docker.compose.service=cognito-local'))
if ($databaseIds.Count -ne 1 -or $cognitoIds.Count -ne 1) { throw 'Expected one running database and Cognito service for this exact checkout.' }
$databaseId = $databaseIds[0]
$cognitoId = $cognitoIds[0]
$backupRoot = (Resolve-Path -LiteralPath $BackupDirectory).Path
$sql = Join-Path $backupRoot 'solaistore-20261209.sql'
$accounts = Join-Path $backupRoot 'solaistore-cognito-20261209.tgz'
if (!(Test-Path -LiteralPath $sql) -or !(Test-Path -LiteralPath $accounts)) { throw 'Extract both approved private backup files into .local/laptop-transfer first.' }
$tables = [int](Invoke-DockerChecked @('exec',$databaseId,'psql','-U','postgres','-d','training2','-Atc',"SELECT count(*) FROM pg_tables WHERE schemaname='public'"))
Write-Output "Matched this checkout's Dev Container project: $project"
Write-Output "Existing public tables: $tables"
if ($CheckOnly) { Write-Output 'Read-only check finished. Restore is allowed only when the table count is zero.'; return }
if ($tables -ne 0) { throw 'Restore refused: this database already has tables. Use a fresh laptop Dev Container before starting pnpm dev. Existing data was not changed.' }
$cognito = (Invoke-DockerChecked @('inspect',$cognitoId) | ConvertFrom-Json)[0]
Invoke-DockerChecked @('stop',$cognitoId) | Out-Null
try {
  Invoke-DockerChecked @('run','--pull=never','--rm','--volumes-from',"${cognitoId}:rw",'--mount',"type=bind,source=$backupRoot,target=/restore,readonly",'--entrypoint','sh',$cognito.Image,'-c','tar -xzf /restore/solaistore-cognito-20261209.tgz -C /app/.cognito') | Out-Null
} finally { Invoke-DockerChecked @('start',$cognitoId) | Out-Null }
Invoke-DockerChecked @('cp',$sql,"${databaseId}:/tmp/solaistore-laptop.sql") | Out-Null
Invoke-DockerChecked @('exec',$databaseId,'psql','-U','postgres','-d','training2','--no-psqlrc','--set=ON_ERROR_STOP=1','--single-transaction','--quiet','--file=/tmp/solaistore-laptop.sql') | Out-Null
$totals = Invoke-DockerChecked @('exec',$databaseId,'psql','-U','postgres','-d','training2','-Atc','SELECT (SELECT count(*) FROM products),(SELECT count(*) FROM orders),(SELECT count(*) FROM store_delivery_people)')
Write-Output "Restored products | orders | delivery partners: $totals"
Write-Output 'Now run pnpm dev in the VS Code Dev Container terminal.'
