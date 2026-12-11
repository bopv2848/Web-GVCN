# Tao icon .ico bo tron tu logo Truong THCS Tan Hai va tao Shortcut Desktop cho Web-GVCN
Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir
$LogoSource = Join-Path $ProjectDir "public\logo-truong-thcs-Tan-Hai.jpg"
$IconTarget = Join-Path $ScriptDir "web-gvcn.ico"
$LauncherPath = Join-Path $ProjectDir "Mo-Web-GVCN.bat"
$DesktopDir = [Environment]::GetFolderPath("Desktop")
$ShortcutPath = Join-Path $DesktopDir "Web-GVCN.lnk"

function New-MultiSizeCircularIcon {
    param(
        [Parameter(Mandatory = $true)][string]$SourcePath,
        [Parameter(Mandatory = $true)][string]$OutputPath
    )

    $sizes = @(256, 64, 48, 32, 16)
    $pngFrames = @()
    $srcImage = $null

    try {
        $srcImage = [System.Drawing.Image]::FromFile($SourcePath)

        foreach ($size in $sizes) {
            $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
            $g = $null
            $clipPath = $null
            $ms = $null
            try {
                $g = [System.Drawing.Graphics]::FromImage($bmp)
                $g.Clear([System.Drawing.Color]::Transparent)
                $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
                $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
                $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

                $clipPath = New-Object System.Drawing.Drawing2D.GraphicsPath
                $clipPath.AddEllipse(0, 0, $size, $size)
                $g.SetClip($clipPath)

                $destRect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
                $g.DrawImage($srcImage, $destRect)

                $ms = New-Object System.IO.MemoryStream
                $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
                $pngFrames += ,@($size, $ms.ToArray())
            }
            finally {
                if ($ms) { $ms.Dispose() }
                if ($clipPath) { $clipPath.Dispose() }
                if ($g) { $g.Dispose() }
                if ($bmp) { $bmp.Dispose() }
            }
        }

        $fs = $null
        $bw = $null
        try {
            $fs = [System.IO.File]::Create($OutputPath)
            $bw = New-Object System.IO.BinaryWriter($fs)

            # ICONDIR header: Reserved(2), Type=1(2), Count(2)
            $bw.Write([UInt16]0)
            $bw.Write([UInt16]1)
            $bw.Write([UInt16]$pngFrames.Count)

            $offset = 6 + (16 * $pngFrames.Count)
            foreach ($frame in $pngFrames) {
                $frameSize = [int]$frame[0]
                $bytes = [byte[]]$frame[1]
                $dimByte = if ($frameSize -ge 256) { [byte]0 } else { [byte]$frameSize }

                $bw.Write($dimByte)              # Width (0 = 256)
                $bw.Write($dimByte)              # Height (0 = 256)
                $bw.Write([byte]0)               # ColorCount
                $bw.Write([byte]0)               # Reserved
                $bw.Write([UInt16]1)             # Planes
                $bw.Write([UInt16]32)            # BitCount
                $bw.Write([UInt32]$bytes.Length) # BytesInRes
                $bw.Write([UInt32]$offset)       # ImageOffset

                $offset += $bytes.Length
            }

            foreach ($frame in $pngFrames) {
                $bytes = [byte[]]$frame[1]
                $bw.Write($bytes)
            }
        }
        finally {
            if ($bw) { $bw.Dispose() }
            if ($fs) { $fs.Dispose() }
        }
    }
    finally {
        if ($srcImage) { $srcImage.Dispose() }
    }
}

try {
    if (-not (Test-Path $LogoSource)) {
        throw "Khong tim thay logo tai: $LogoSource"
    }
    if (-not (Test-Path $LauncherPath)) {
        throw "Khong tim thay tep khoi chay tai: $LauncherPath"
    }

    New-MultiSizeCircularIcon -SourcePath $LogoSource -OutputPath $IconTarget
    Write-Output "[OK] Da tao tep icon: $IconTarget"

    $wshShell = New-Object -ComObject WScript.Shell
    $shortcut = $wshShell.CreateShortcut($ShortcutPath)
    $shortcut.TargetPath = $LauncherPath
    $shortcut.WorkingDirectory = $ProjectDir
    $shortcut.IconLocation = "$IconTarget,0"
    $shortcut.Description = "Khoi dong nhanh Web-GVCN - Truong THCS Tan Hai"
    $shortcut.WindowStyle = 1
    $shortcut.Save()

    Write-Output "[OK] Da tao Shortcut Desktop: $ShortcutPath"
    exit 0
}
catch {
    Write-Error "[X] Loi tao Shortcut: $_"
    exit 1
}
