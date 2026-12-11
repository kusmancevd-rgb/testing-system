$ErrorActionPreference = "Stop"

$USER = "root"
$SERVER = "191.101.176.194"
$REMOTE_DIR = "/root/site"
$SERVICE = "myapp"

Write-Host ">>> Uploading files to server..."
tar --exclude=".git" --exclude=".idea" --exclude=".venv" --exclude="venv" --exclude="__pycache__" --exclude="*.pyc" --exclude="*.sqlite3" --exclude="deploy.ps1" --exclude="deploy.tar.gz" -czf deploy.tar.gz .
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

scp deploy.tar.gz "${USER}@${SERVER}:/tmp/deploy.tar.gz"
$scpExit = $LASTEXITCODE
Remove-Item deploy.tar.gz -Force
if ($scpExit -ne 0) { exit $scpExit }

Write-Host ">>> Restarting service $SERVICE..."
ssh "${USER}@${SERVER}" "mkdir -p $REMOTE_DIR && tar -xzf /tmp/deploy.tar.gz -C $REMOTE_DIR --overwrite -m && rm -f /tmp/deploy.tar.gz && systemctl restart $SERVICE && systemctl is-active $SERVICE"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ">>> Done!"