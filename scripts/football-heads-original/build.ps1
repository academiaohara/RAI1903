param(
    [string]$OriginalSwf = (Join-Path $env:USERPROFILE 'Downloads\3992.swf'),
    [string]$Java = '',
    [string]$FfdecJar = ''
)
$ErrorActionPreference = 'Stop'
$projectPath = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$workPath = Join-Path $projectPath 'artifacts\original-football'
$toolPath = Join-Path $workPath 'toolchain'
if (!$Java) { $Java = (Get-ChildItem -LiteralPath (Join-Path $toolPath 'jre') -Filter java.exe -Recurse | Select-Object -First 1).FullName }
if (!$FfdecJar) { $FfdecJar = Join-Path $toolPath 'ffdec\ffdec.jar' }
if (!(Test-Path -LiteralPath $Java) -or !(Test-Path -LiteralPath $FfdecJar)) { throw 'Provide Java 17+ and the official JPEXS FFDec 26.5.0 jar with -Java and -FfdecJar.' }
$sourceHash = (Get-FileHash -LiteralPath $OriginalSwf -Algorithm SHA256).Hash.ToLowerInvariant()
if ($sourceHash -ne '219ee4496843d45e7cf624a9187f3bda8c3e465fd1db4cb49cd6f24a1a0ec48d') { throw 'This patch targets the original 3992.swf supplied by the user; SHA256 differs.' }
New-Item -ItemType Directory -Path $workPath -Force | Out-Null
$sourcePath = Join-Path $workPath 'build-source'
$exportLog = Join-Path $workPath 'export.log'
& $Java '-Djava.awt.headless=true' -jar $FfdecJar -selectclass 'SPL_dist1_fla.MainTimeline,SPL_dist1_fla.mb_intro_9' -export script $sourcePath $OriginalSwf *> $exportLog
if ($LASTEXITCODE -ne 0) { throw "JPEXS export failed; see $exportLog" }
$mainSource = Join-Path $sourcePath 'scripts\SPL_dist1_fla\MainTimeline.as'
$patchedSource = Join-Path $workPath 'MainTimeline.patched.as'
& python (Join-Path $PSScriptRoot 'patch-main.py') $mainSource $patchedSource
if ($LASTEXITCODE -ne 0) { throw 'ActionScript patch failed' }
$introSource = Join-Path $sourcePath 'scripts\SPL_dist1_fla\mb_intro_9.as'
$patchedIntro = Join-Path $workPath 'mb_intro_9.patched.as'
& python (Join-Path $PSScriptRoot 'patch-intro.py') $introSource $patchedIntro
if ($LASTEXITCODE -ne 0) { throw 'Intro navigation patch failed' }
$compiledSwf = Join-Path $workPath ("rai-football-compiled-$([guid]::NewGuid().ToString('N')).swf")
$compileLog = Join-Path $workPath 'compile.log'
& $Java '-Djava.awt.headless=true' -jar $FfdecJar -replace $OriginalSwf $compiledSwf 'SPL_dist1_fla.MainTimeline' $patchedSource 'SPL_dist1_fla.mb_intro_9' $patchedIntro *> $compileLog
if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $compiledSwf)) { throw "JPEXS compilation failed; see $compileLog" }
$outputPath = Join-Path $projectPath 'public\juegos\football-heads\original\rai-football.swf'
$stagedSwf = Join-Path $workPath 'rai-football-cropped.swf'
& python (Join-Path $PSScriptRoot 'crop-stage.py') $compiledSwf $stagedSwf
if ($LASTEXITCODE -ne 0) { throw 'Stage crop failed' }
New-Item -ItemType Directory -Path (Split-Path $outputPath) -Force | Out-Null
Move-Item -LiteralPath $stagedSwf -Destination $outputPath -Force
$nativeArt = Join-Path $workPath 'native-sprites'
& $Java '-Djava.awt.headless=true' -jar $FfdecJar -selectid '164,163,160,159,156,155,152,149,148,147,146,145,140,139,131,130,127,122,319' -format 'sprite:png' -ignorebackground -export sprite $nativeArt $OriginalSwf *> (Join-Path $workPath 'native-art-export.log')
if ($LASTEXITCODE -ne 0) { throw 'Original icon/boot export failed' }
& python (Join-Path $PSScriptRoot 'copy-native-art.py') $nativeArt (Split-Path $outputPath)
if ($LASTEXITCODE -ne 0) { throw 'Original icon/boot publication failed' }
$metadata = [ordered]@{
    source = 'User-supplied 3992.swf'; sourceSha256 = $sourceHash
    outputSha256 = (Get-FileHash -LiteralPath $outputPath -Algorithm SHA256).Hash.ToLowerInvariant()
    stage = @{ width = 800; height = 480; fps = 30 }
    compiler = 'JPEXS FFDec 26.5.0'; runtime = 'Ruffle 0.8.0'
    bridgeVersion = 1
}
$metadata | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path (Split-Path $outputPath) 'provenance.json') -Encoding utf8
Write-Output "Built $outputPath"
