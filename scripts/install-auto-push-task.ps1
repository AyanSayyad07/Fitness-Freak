param(
    [int]$EveryMinutes = 2
)

$ErrorActionPreference = "Stop"

$TaskName = "FitnessFreak-AutoPush"
$ScriptPath = Join-Path $PSScriptRoot "auto-push.ps1"

$Action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$ScriptPath`""

$TriggerInterval = New-ScheduledTaskTrigger `
    -Once `
    -At (Get-Date).AddMinutes(1) `
    -RepetitionInterval (New-TimeSpan -Minutes $EveryMinutes) `
    -RepetitionDuration (New-TimeSpan -Days 3650)

$TriggerLogon = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME

$Settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -MultipleInstances IgnoreNew `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 5)

Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $Action `
    -Trigger @($TriggerInterval, $TriggerLogon) `
    -Settings $Settings `
    -Description "Automatically commits and pushes changes in D:\Fitness Freak to GitHub." `
    -Force | Out-Null

Write-Host "Scheduled task '$TaskName' installed (runs every $EveryMinutes minute(s) and at logon)."
