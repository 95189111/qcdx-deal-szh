$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)

function Invoke-Step([string] $Program, [string[]] $Arguments) {
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Program $($Arguments[0]) failed (exit $LASTEXITCODE)."
    }
}

$lock = [System.Threading.Mutex]::new($false, 'Local\qcdx-deal-szh-publish')
try {
    try {
        $acquired = $lock.WaitOne(0)
    } catch [System.Threading.AbandonedMutexException] {
        $acquired = $true
    }
    if (-not $acquired) { throw 'Another publish is already running.' }

    $branch = Invoke-Step git @('branch', '--show-current')
    if ($branch -ne 'main') { throw 'Switch to main before publishing.' }

    Write-Host '[1/3] Building the site...'
    if (-not (Test-Path -LiteralPath 'node_modules/.bin/vite.cmd')) {
        Invoke-Step npm.cmd @('ci')
    }
    Invoke-Step npm.cmd @('run', 'build')

    Write-Host '[2/3] Committing and pushing to GitHub...'
    Invoke-Step git @('add', '-A', '--', '.')
    git diff --cached --quiet
    if ($LASTEXITCODE -eq 1) {
        $message = 'Update training project ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss')
        Invoke-Step git @('commit', '-m', $message)
    } elseif ($LASTEXITCODE -ne 0) {
        throw 'Could not check the staged changes.'
    }
    Invoke-Step git @('push', 'origin', 'main')

    Write-Host '[3/3] Deploying to Cloudflare Pages...'
    $env:CLOUDFLARE_ACCOUNT_ID = 'c8f66567702a4a330cd9d6bc87a59317'
    if (-not $env:HTTPS_PROXY) {
        $site = [uri]'https://api.cloudflare.com'
        $proxy = [System.Net.WebRequest]::GetSystemWebProxy().GetProxy($site)
        if ($proxy -and $proxy -ne $site) { $env:HTTPS_PROXY = $proxy.AbsoluteUri }
    }
    $commit = Invoke-Step git @('rev-parse', 'HEAD')
    Invoke-Step npx.cmd @('--yes', 'wrangler@4.172.1', 'pages', 'deploy', 'dist',
        '--project-name', 'qcdx-deal-szh', '--branch', 'main', '--commit-hash', $commit)
    Write-Host 'Published: https://qcdx-deal-szh.pages.dev/'
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
} finally {
    if ($acquired) { $lock.ReleaseMutex() }
    $lock.Dispose()
}
