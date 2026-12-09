param(
    [switch]$Watch,
    [int]$IntervalSeconds = 30,
    [int]$DebounceSeconds = 10,
    [string]$Branch = "main",
    [string]$CommitMessage = ""
)

$ErrorActionPreference = "Stop"

$RepoRoot = Split-Path -Parent $PSScriptRoot
$LogDir = Join-Path $RepoRoot "logs"
$LogFile = Join-Path $LogDir "auto-push.log"
$LockFile = Join-Path $RepoRoot ".git-sync.lock"

if (-not (Test-Path $LogDir)) {
    New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
}

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $line = "[$timestamp] [$Level] $Message"
    Write-Host $line

    # Rotate log if larger than 2 MB
    if ((Test-Path $LogFile) -and ((Get-Item $LogFile).Length -gt 2MB)) {
        $backup = "$LogFile.old"
        if (Test-Path $backup) { Remove-Item $backup -Force }
        Move-Item $LogFile $backup -Force
    }
    Add-Content -Path $LogFile -Value $line -Encoding UTF8
}

function Invoke-Git {
    param(
        [string[]]$GitArgs,
        [switch]$AllowNetworkRetry
    )
    Push-Location $RepoRoot
    $prevPref = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        $output = & git @GitArgs 2>&1
        $exitCode = $LASTEXITCODE
        $text = ($output | ForEach-Object { "$_" }) -join "`n"
        $text = $text.Trim()

        if ($AllowNetworkRetry -and $exitCode -ne 0 -and $text -match "SEC_E_UNTRUSTED_ROOT") {
            Write-Log "Schannel root cert error detected; retrying with OpenSSL backend..." "WARN"
            $output = & git -c http.sslBackend=openssl @GitArgs 2>&1
            $exitCode = $LASTEXITCODE
            $text = ($output | ForEach-Object { "$_" }) -join "`n"
            $text = $text.Trim()
        }

        return [PSCustomObject]@{
            ExitCode = $exitCode
            Output   = $text
        }
    }
    finally {
        $ErrorActionPreference = $prevPref
        Pop-Location
    }
}

function Test-GitOperationInProgress {
    $gitDir = Join-Path $RepoRoot ".git"
    $markers = @("MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "rebase-merge", "rebase-apply")
    foreach ($marker in $markers) {
        if (Test-Path (Join-Path $gitDir $marker)) {
            return $true
        }
    }
    return $false
}

function Invoke-GitSync {
    param([string]$CustomMessage = "")

    $mutex = New-Object System.Threading.Mutex($false, "Global\FitnessFreakAutoPushMutex")
    $acquired = $false
    try {
        $acquired = $mutex.WaitOne(0)
        if (-not $acquired) {
            Write-Log "Another sync process is already running. Skipping." "WARN"
            return
        }

        if (Test-GitOperationInProgress) {
            Write-Log "Git merge/rebase/cherry-pick in progress. Skipping auto-sync." "WARN"
            return
        }

        $branchRes = Invoke-Git -GitArgs @("symbolic-ref", "--short", "HEAD")
        if ($branchRes.ExitCode -ne 0) {
            Write-Log "Failed to read current branch (detached HEAD?): $($branchRes.Output)" "ERROR"
            return
        }
        $currentBranch = $branchRes.Output
        if ($currentBranch -ne $Branch) {
            Write-Log "Current branch is '$currentBranch' (expected '$Branch'). Skipping auto-sync." "WARN"
            return
        }

        $statusRes = Invoke-Git -GitArgs @("status", "--porcelain")
        if ($statusRes.ExitCode -ne 0) {
            Write-Log "git status failed: $($statusRes.Output)" "ERROR"
            return
        }

        $hasChanges = -not [string]::IsNullOrWhiteSpace($statusRes.Output)
        if ($hasChanges) {
            $addRes = Invoke-Git -GitArgs @("add", "-A")
            if ($addRes.ExitCode -ne 0) {
                Write-Log "git add failed: $($addRes.Output)" "ERROR"
                return
            }

            $stagedRes = Invoke-Git -GitArgs @("diff", "--cached", "--name-only")
            $stagedFiles = @()
            if (-not [string]::IsNullOrWhiteSpace($stagedRes.Output)) {
                $stagedFiles = $stagedRes.Output -split "`r?`n" | Where-Object { $_ -ne "" }
            }

            if ($stagedFiles.Count -gt 0) {
                if ([string]::IsNullOrWhiteSpace($CustomMessage)) {
                    $fileNames = $stagedFiles | ForEach-Object { Split-Path $_ -Leaf }
                    $preview = ($fileNames | Select-Object -First 3) -join ", "
                    if ($fileNames.Count -gt 3) {
                        $preview += ", +$($fileNames.Count - 3) more"
                    }
                    $ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
                    $msg = "chore: auto-sync ($($stagedFiles.Count) file(s): $preview) [$ts]"
                }
                else {
                    $msg = $CustomMessage
                }

                $commitRes = Invoke-Git -GitArgs @("commit", "-m", $msg)
                if ($commitRes.ExitCode -ne 0) {
                    Write-Log "git commit failed: $($commitRes.Output)" "ERROR"
                    return
                }
                Write-Log "Committed: $msg"
            }
        }

        if (-not $hasChanges) {
            $localAhead = Invoke-Git -GitArgs @("rev-list", "--count", "origin/$Branch..HEAD")
            if ($localAhead.ExitCode -eq 0 -and [int]$localAhead.Output -eq 0) {
                return
            }
        }

        # Check if remote branch exists; if so, pull --rebase before pushing
        $lsRemote = Invoke-Git -GitArgs @("ls-remote", "--heads", "origin", $Branch) -AllowNetworkRetry
        if ($lsRemote.ExitCode -ne 0) {
            Write-Log "Cannot reach origin: $($lsRemote.Output)" "ERROR"
            return
        }

        $remoteExists = -not [string]::IsNullOrWhiteSpace($lsRemote.Output)
        if ($remoteExists) {
            $fetchRes = Invoke-Git -GitArgs @("fetch", "origin", $Branch) -AllowNetworkRetry
            if ($fetchRes.ExitCode -ne 0) {
                Write-Log "git fetch failed: $($fetchRes.Output)" "ERROR"
                return
            }

            $behindRes = Invoke-Git -GitArgs @("rev-list", "--count", "HEAD..origin/$Branch")
            if ($behindRes.ExitCode -eq 0 -and [int]$behindRes.Output -gt 0) {
                Write-Log "Remote has $($behindRes.Output) newer commit(s); rebasing..."
                $pullRes = Invoke-Git -GitArgs @("pull", "--rebase", "--autostash", "origin", $Branch) -AllowNetworkRetry
                if ($pullRes.ExitCode -ne 0) {
                    Write-Log "Rebase failed; aborting rebase to keep repo clean: $($pullRes.Output)" "ERROR"
                    Invoke-Git -GitArgs @("rebase", "--abort") | Out-Null
                    return
                }
            }

            $aheadRes = Invoke-Git -GitArgs @("rev-list", "--count", "origin/$Branch..HEAD")
            if ($aheadRes.ExitCode -eq 0 -and [int]$aheadRes.Output -eq 0) {
                if ($hasChanges) {
                    Write-Log "Working tree synced; nothing new to push."
                }
                return
            }
        }
        else {
            # Empty remote repo: only push if we actually have at least one local commit
            $headCheck = Invoke-Git -GitArgs @("rev-parse", "--verify", "HEAD")
            if ($headCheck.ExitCode -ne 0) {
                Write-Log "No local commits yet; skipping push."
                return
            }
        }

        $pushRes = Invoke-Git -GitArgs @("push", "-u", "origin", $Branch) -AllowNetworkRetry
        if ($pushRes.ExitCode -ne 0) {
            Write-Log "git push failed: $($pushRes.Output)" "ERROR"
            return
        }

        Write-Log "Successfully pushed changes to origin/$Branch."
    }
    finally {
        if ($acquired) {
            $mutex.ReleaseMutex()
        }
        $mutex.Dispose()
    }
}

if (-not $Watch) {
    Invoke-GitSync -CustomMessage $CommitMessage
    exit 0
}

Write-Log "Starting watch mode on '$RepoRoot' (branch: $Branch, poll: ${IntervalSeconds}s, debounce: ${DebounceSeconds}s)..."

$watcher = New-Object System.IO.FileSystemWatcher
$watcher.Path = $RepoRoot
$watcher.IncludeSubdirectories = $true
$watcher.EnableRaisingEvents = $true

$syncState = [hashtable]::Synchronized(@{
    LastChangeAt  = $null
    PendingChange = $false
})

$onChanged = {
    $fullPath = $Event.SourceEventArgs.FullPath
    if ($fullPath -match "\\\.git(\\|$)" -or $fullPath -match "\\logs(\\|$)" -or $fullPath -match "\\target(\\|$)") {
        return
    }
    $state = $Event.MessageData
    $state.LastChangeAt = Get-Date
    $state.PendingChange = $true
}

$subs = @(
    Register-ObjectEvent $watcher Changed -Action $onChanged -MessageData $syncState
    Register-ObjectEvent $watcher Created -Action $onChanged -MessageData $syncState
    Register-ObjectEvent $watcher Deleted -Action $onChanged -MessageData $syncState
    Register-ObjectEvent $watcher Renamed -Action $onChanged -MessageData $syncState
)

# Initial sync at startup
Invoke-GitSync

try {
    $lastPoll = Get-Date
    while ($true) {
        Start-Sleep -Seconds 2
        $now = Get-Date

        if ($syncState.PendingChange -and $syncState.LastChangeAt -ne $null) {
            if (($now - $syncState.LastChangeAt).TotalSeconds -ge $DebounceSeconds) {
                $syncState.PendingChange = $false
                Invoke-GitSync
                $lastPoll = Get-Date
            }
        }
        elseif (($now - $lastPoll).TotalSeconds -ge $IntervalSeconds) {
            Invoke-GitSync
            $lastPoll = Get-Date
        }
    }
}
finally {
    foreach ($sub in $subs) {
        Unregister-Event -SubscriptionId $sub.SubscriptionId -ErrorAction SilentlyContinue
    }
    $watcher.Dispose()
    Write-Log "Watch mode stopped."
}
