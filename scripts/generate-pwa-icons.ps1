# Tao bo icon PNG chuan PWA (192x192, 512x512, maskable) va Favicon tu logo Truong THCS Tan Hai
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir
$LogoSource = Join-Path $ProjectDir "public\logo-truong-thcs-Tan-Hai.jpg"
$IconsDir = Join-Path $ProjectDir "public\icons"

function Save-CircularPng {
    param(
        [Parameter(Mandatory = $true)][System.Drawing.Image]$SourceImage,
        [Parameter(Mandatory = $true)][int]$Size,
        [Parameter(Mandatory = $true)][string]$OutputPath
    )

    $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = $null
    $clipPath = $null
    try {
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $g.Clear([System.Drawing.Color]::Transparent)
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

        $clipPath = New-Object System.Drawing.Drawing2D.GraphicsPath
        $clipPath.AddEllipse(0, 0, $Size, $Size)
        $g.SetClip($clipPath)

        $rect = New-Object System.Drawing.Rectangle(0, 0, $Size, $Size)
        $g.DrawImage($SourceImage, $rect)
        $bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    }
    finally {
        if ($clipPath) { $clipPath.Dispose() }
        if ($g) { $g.Dispose() }
        if ($bmp) { $bmp.Dispose() }
    }
}

function Save-PaddedPng {
    param(
        [Parameter(Mandatory = $true)][System.Drawing.Image]$SourceImage,
        [Parameter(Mandatory = $true)][int]$Size,
        [Parameter(Mandatory = $true)][double]$PaddingRatio,
        [Parameter(Mandatory = $true)][string]$OutputPath
    )

    $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = $null
    try {
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        $g.Clear([System.Drawing.Color]::White)
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

        $pad = [int][Math]::Round($Size * $PaddingRatio)
        $inner = $Size - (2 * $pad)
        $rect = New-Object System.Drawing.Rectangle($pad, $pad, $inner, $inner)
        $g.DrawImage($SourceImage, $rect)
        $bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    }
    finally {
        if ($g) { $g.Dispose() }
        if ($bmp) { $bmp.Dispose() }
    }
}

$srcImage = $null
try {
    if (-not (Test-Path $LogoSource)) {
        throw "Khong tim thay logo tai: $LogoSource"
    }
    if (-not (Test-Path $IconsDir)) {
        New-Item -ItemType Directory -Path $IconsDir | Out-Null
    }

    $srcImage = [System.Drawing.Image]::FromFile($LogoSource)

    Save-CircularPng -SourceImage $srcImage -Size 32 -OutputPath (Join-Path $IconsDir "favicon-32.png")
    Save-CircularPng -SourceImage $srcImage -Size 192 -OutputPath (Join-Path $IconsDir "icon-192.png")
    Save-CircularPng -SourceImage $srcImage -Size 512 -OutputPath (Join-Path $IconsDir "icon-512.png")
    Save-PaddedPng -SourceImage $srcImage -Size 180 -PaddingRatio 0.06 -OutputPath (Join-Path $IconsDir "apple-touch-icon.png")
    Save-PaddedPng -SourceImage $srcImage -Size 512 -PaddingRatio 0.12 -OutputPath (Join-Path $IconsDir "icon-512-maskable.png")

    Write-Output "[OK] Da tao du 5 icon PNG chuan PWA & Favicon trong: $IconsDir"
    exit 0
}
catch {
    Write-Error "[X] Loi tao icon PNG: $_"
    exit 1
}
finally {
    if ($srcImage) { $srcImage.Dispose() }
}
