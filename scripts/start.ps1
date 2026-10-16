param([switch]$Demo,[switch]$Initialize,[string]$Url='http://localhost:5080')
$ErrorActionPreference='Stop'
$projectRoot=Split-Path -Parent $PSScriptRoot
Set-Location $projectRoot
$sdk=Get-Command dotnet -ErrorAction SilentlyContinue
if($sdk){$dotnetExe=$sdk.Source}else{
  $dotnetExe=Join-Path (Split-Path -Parent $projectRoot) '.tools\dotnet\dotnet.exe'
  if(!(Test-Path $dotnetExe)){throw 'Установите .NET 10 SDK с https://dotnet.microsoft.com/download/dotnet/10.0'}
}
$env:DOTNET_CLI_TELEMETRY_OPTOUT='1'
if($Demo){$env:ASPNETCORE_ENVIRONMENT='Development';$env:Demo__Enabled='true'}else{$env:ASPNETCORE_ENVIRONMENT='Production';$env:Demo__Enabled='false'}
if(!(Test-Path 'frontend/vendor/tesseract.min.js')){
  & npm.cmd ci --no-fund
  if($LASTEXITCODE -ne 0){throw 'npm ci failed'}
  & node scripts/vendor.mjs
  if($LASTEXITCODE -ne 0){throw 'OCR asset preparation failed'}
}
& $dotnetExe build backend/Kitap.Api
if($LASTEXITCODE -ne 0){throw 'Build failed'}
if($Initialize){
  & $dotnetExe run --no-build --project backend/Kitap.Api -- --initialize
  if($LASTEXITCODE -ne 0){throw 'Database initialization failed'}
}
& $dotnetExe run --no-build --project backend/Kitap.Api -- --urls $Url
