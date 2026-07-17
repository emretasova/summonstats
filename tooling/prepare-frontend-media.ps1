param(
  [Parameter(Mandatory = $true)]
  [string]$FfmpegPath
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$sourceVideo = Join-Path $repoRoot "graphics\background-landing.mp4"
$brandDirectory = Join-Path $repoRoot "apps\web\public\brand"
$atmosphereDirectory = Join-Path $repoRoot "apps\web\public\atmosphere"
$mp4Output = Join-Path $atmosphereDirectory "background-landing.review.mp4"
$webmOutput = Join-Path $atmosphereDirectory "background-landing.review.webm"
$posterOutput = Join-Path $atmosphereDirectory "background-landing.poster.review.webp"
$maxVideoBytes = 6000000
$maxPosterBytes = 250000

if (-not (Test-Path -LiteralPath $FfmpegPath)) {
  throw "FFmpeg executable was not found at the supplied path."
}
if (-not (Test-Path -LiteralPath $sourceVideo)) {
  throw "Source video is missing."
}
New-Item -ItemType Directory -Force -Path $brandDirectory | Out-Null
New-Item -ItemType Directory -Force -Path $atmosphereDirectory | Out-Null
& node (Join-Path $repoRoot "tooling\prepare-frontend-logo.mjs")
if ($LASTEXITCODE -ne 0) { throw "Logo derivative generation failed." }

& $FfmpegPath -y -i $sourceVideo -an -vf "fps=24,scale='min(1920,iw)':-2" -c:v libx264 -preset slow -pix_fmt yuv420p -b:v 1050k -maxrate 1200k -bufsize 2400k -movflags +faststart $mp4Output
if ($LASTEXITCODE -ne 0) { throw "MP4 derivative generation failed." }

& $FfmpegPath -y -i $sourceVideo -an -vf "fps=24,scale='min(1920,iw)':-2" -c:v libvpx-vp9 -deadline good -cpu-used 2 -b:v 950k -maxrate 1100k -bufsize 2200k $webmOutput
if ($LASTEXITCODE -ne 0) { throw "WebM derivative generation failed." }

& $FfmpegPath -y -ss 00:00:01 -i $sourceVideo -frames:v 1 -vf "scale='min(1920,iw)':-2" -c:v libwebp -quality 76 $posterOutput
if ($LASTEXITCODE -ne 0) { throw "Poster derivative generation failed." }

foreach ($video in @($mp4Output, $webmOutput)) {
  if ((Get-Item -LiteralPath $video).Length -gt $maxVideoBytes) {
    throw "Generated video exceeds the 6 MB review budget: $video"
  }
}
if ((Get-Item -LiteralPath $posterOutput).Length -gt $maxPosterBytes) {
  throw "Generated poster exceeds the 250 KB review budget."
}

Write-Output "Review-only frontend media derivatives are ready."
