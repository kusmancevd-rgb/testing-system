$ErrorActionPreference = "Stop"

$USER = "root"
$SERVER = "191.101.176.194"
$REMOTE_DIR = "/root/site"
$SERVICE = "myapp"

Write-Host ">>> Uploading files to server..."
tar --exclude=".git" --exclude=".idea" --exclude=".venv" --exclude="venv" --exclude="__pycache__" --exclude="*.pyc" --exclude="*.sqlite3" --exclude=".env" --exclude=".env.*" --exclude="deploy.ps1" --exclude="deploy.tar.gz" -czf deploy.tar.gz .
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

scp deploy.tar.gz "${USER}@${SERVER}:/tmp/deploy.tar.gz"
$scpExit = $LASTEXITCODE
Remove-Item deploy.tar.gz -Force
if ($scpExit -ne 0) { exit $scpExit }

Write-Host ">>> Updating server, checking .env and restarting $SERVICE..."
$remoteScript = @'
set -e
REMOTE_DIR="__REMOTE_DIR__"
SERVICE="__SERVICE__"

mkdir -p "$REMOTE_DIR"
tar -xzf /tmp/deploy.tar.gz -C "$REMOTE_DIR" --overwrite -m
rm -f /tmp/deploy.tar.gz

# 1. Находим Python, которым запускается сервис
PY=""
EXEC_PATH=$(systemctl show -p ExecStart --value "$SERVICE" 2>/dev/null | sed -n 's/.*path=\([^ ;]*\).*/\1/p' | head -n 1 || true)
if [ -n "$EXEC_PATH" ] && [ -x "$EXEC_PATH" ]; then
    case "$(basename "$EXEC_PATH")" in
        python*)
            PY="$EXEC_PATH"
            ;;
        *)
            if [ "$(head -c 2 "$EXEC_PATH" 2>/dev/null || true)" = "#!" ]; then
                SHEBANG=$(head -n 1 "$EXEC_PATH" | sed -n 's/^#![[:space:]]*\([^[:space:]]*\).*/\1/p' || true)
                if [ -n "$SHEBANG" ] && [ -x "$SHEBANG" ] && echo "$SHEBANG" | grep -qi 'python'; then
                    PY="$SHEBANG"
                fi
            fi
            if [ -z "$PY" ]; then
                EXEC_DIR=$(dirname "$EXEC_PATH")
                if [ -x "$EXEC_DIR/python3" ]; then
                    PY="$EXEC_DIR/python3"
                elif [ -x "$EXEC_DIR/python" ]; then
                    PY="$EXEC_DIR/python"
                fi
            fi
            ;;
    esac
fi
if [ -z "$PY" ]; then
    for cand in "$REMOTE_DIR/.venv/bin/python3" "$REMOTE_DIR/.venv/bin/python" "$REMOTE_DIR/venv/bin/python3" "$REMOTE_DIR/venv/bin/python" "$(command -v python3 || true)"; do
        if [ -n "$cand" ] && [ -x "$cand" ]; then
            PY="$cand"
            break
        fi
    done
fi
if [ -z "$PY" ]; then
    echo "ERROR: python3 not found on server" >&2
    exit 1
fi

# 2. Создаём .env на сервере (если нет) и генерируем SECRET_KEY, не затирая существующий
ENV_FILE="$REMOTE_DIR/.env"
touch "$ENV_FILE"
if ! grep -q '^SECRET_KEY=.' "$ENV_FILE"; then
    sed -i '/^SECRET_KEY=[[:space:]]*$/d' "$ENV_FILE"
    SECRET=$("$PY" -c 'import secrets; print(secrets.token_hex(32))')
    if [ -s "$ENV_FILE" ] && [ -n "$(tail -c 1 "$ENV_FILE")" ]; then
        echo "" >> "$ENV_FILE"
    fi
    echo "SECRET_KEY=$SECRET" >> "$ENV_FILE"
    echo ">>> Generated SECRET_KEY in $ENV_FILE"
fi
SVC_USER=$(systemctl show -p User --value "$SERVICE" 2>/dev/null || true)
if [ -n "$SVC_USER" ]; then
    chown "$SVC_USER" "$ENV_FILE"
fi
chmod 600 "$ENV_FILE"

# 3. Устанавливаем python-dotenv, если его ещё нет в окружении сервиса
if ! "$PY" -c "import dotenv" 2>/dev/null; then
    echo ">>> Installing python-dotenv ($PY)..."
    "$PY" -m pip install -q python-dotenv || "$PY" -m pip install -q --break-system-packages python-dotenv || (apt-get update -qq && apt-get install -y -qq python3-dotenv)
fi

systemctl reset-failed "$SERVICE" 2>/dev/null || true
systemctl restart "$SERVICE"
sleep 2
if ! systemctl is-active --quiet "$SERVICE"; then
    echo "ERROR: $SERVICE failed to stay active. Recent logs:" >&2
    journalctl -u "$SERVICE" -n 30 --no-pager >&2
    exit 1
fi
echo "active"
'@
$remoteScript = $remoteScript.Replace("__REMOTE_DIR__", $REMOTE_DIR).Replace("__SERVICE__", $SERVICE).Replace("`r`n", "`n")
$remoteScriptB64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($remoteScript))

ssh "${USER}@${SERVER}" "echo $remoteScriptB64 | base64 -d | bash"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ">>> Done!"
