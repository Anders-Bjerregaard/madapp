# Aabner Madapp i sit eget vindue paa computeren. Bruges af genvejen "Madapp" paa skrivebordet.
# Starter den lokale server skjult, hvis den ikke koerer, og aabner saa appen som et app-vindue.

$rod = Split-Path -Parent $PSScriptRoot
$adresse = 'http://localhost:8080/'

function Test-Madapp {
    # Hurtigt tjek foerst: lytter der overhovedet nogen paa porten?
    $forbindelse = New-Object System.Net.Sockets.TcpClient
    try {
        if (-not $forbindelse.ConnectAsync('127.0.0.1', 8080).Wait(300)) { return $false }
    } catch {
        return $false
    } finally {
        $forbindelse.Close()
    }
    try {
        # 127.0.0.1 og ikke localhost: Windows kan bruge et par sekunder paa at slaa localhost op.
        $svar = Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:8080/' -TimeoutSec 3
        return $svar.Content -match '<title>Madapp</title>'
    } catch {
        return $false
    }
}

function Show-Fejl($tekst) {
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show($tekst, 'Madapp') | Out-Null
}

if (-not (Test-Madapp)) {
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'User') + ';' + [Environment]::GetEnvironmentVariable('Path', 'Machine')
    $node = (Get-Command node -ErrorAction SilentlyContinue).Source
    if (-not $node) {
        Show-Fejl 'Appen kan ikke starte, fordi Node.js ikke blev fundet paa computeren.'
        exit 1
    }
    Start-Process -FilePath $node -ArgumentList 'tools\server.mjs', '--stop-efter-min=15' -WorkingDirectory $rod -WindowStyle Hidden
    $klar = $false
    foreach ($forsoeg in 1..25) {
        Start-Sleep -Milliseconds 200
        if (Test-Madapp) { $klar = $true; break }
    }
    if (-not $klar) {
        Show-Fejl 'Appen kunne ikke starte. Maaske bruger et andet program port 8080.'
        exit 1
    }
}

# Brug standardbrowseren, hvis den kan vise et app-vindue (Chrome eller Edge). Ellers den, der findes.
$chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$standard = (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice' -ErrorAction SilentlyContinue).ProgId

$browser = if ($standard -like 'MSEdge*' -and $edge) { $edge } elseif ($chrome) { $chrome } else { $edge }

if ($browser) {
    Start-Process -FilePath $browser -ArgumentList "--app=$adresse", '--window-size=440,900'
} else {
    Start-Process $adresse
}
