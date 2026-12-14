from pathlib import Path
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.database import normalize_database_url, resolve_database_url
from app.keepalive import keepalive_interval_seconds, keepalive_lifespan, resolve_keepalive_url
from app.main import mount_frontend_spa


def test_normalize_database_url():
    assert normalize_database_url('postgres://u:p@host/db') == 'postgresql+psycopg://u:p@host/db'
    assert normalize_database_url('postgresql://u:p@host/db') == 'postgresql+psycopg://u:p@host/db'
    assert normalize_database_url('postgresql+psycopg://u:p@host/db') == 'postgresql+psycopg://u:p@host/db'
    assert normalize_database_url('sqlite:///./finledger.db') == 'sqlite:///./finledger.db'


def test_render_requires_postgres_without_breaking_local_sqlite(monkeypatch):
    monkeypatch.delenv('RENDER', raising=False)
    monkeypatch.delenv('DATABASE_URL', raising=False)
    assert resolve_database_url() == 'sqlite:///./finledger.db'

    monkeypatch.setenv('RENDER', 'true')
    for invalid in ('', 'sqlite:////tmp/finledger.db', 'not-a-connection-string', 'postgresql://'):
        monkeypatch.setenv('DATABASE_URL', invalid)
        with pytest.raises(RuntimeError, match='Render requires DATABASE_URL to point to PostgreSQL'):
            resolve_database_url()

    monkeypatch.setenv('DATABASE_URL', 'postgres://user:pass@db.internal/finledger')
    assert resolve_database_url() == 'postgresql+psycopg://user:pass@db.internal/finledger'


def test_mount_frontend_spa_serves_index_assets_and_blocks_api_fallback(tmp_path: Path, monkeypatch):
    dist = tmp_path / 'dist'
    assets = dist / 'assets'
    assets.mkdir(parents=True)
    (dist / 'index.html').write_text('<!doctype html><html><body>FinLedger SPA</body></html>', encoding='utf-8')
    (assets / 'app.js').write_text('console.log("ok");', encoding='utf-8')
    monkeypatch.setenv('FRONTEND_DIST_DIR', str(dist))

    test_app = FastAPI()

    @test_app.get('/health/live')
    def health():
        return {'status': 'ok'}

    mount_frontend_spa(test_app)

    with TestClient(test_app) as client:
        assert client.get('/').text == '<!doctype html><html><body>FinLedger SPA</body></html>'
        assert client.get('/payments/new').status_code == 200
        assert 'FinLedger SPA' in client.get('/payments/new').text
        assert client.get('/assets/app.js').status_code == 200
        assert client.get('/api/v1/nonexistent').status_code == 404
        assert client.get('/health/live').json() == {'status': 'ok'}


def test_keepalive_resolution_and_lifespan(monkeypatch):
    monkeypatch.delenv('ENABLE_SELF_PING', raising=False)
    monkeypatch.setenv('RENDER_EXTERNAL_URL', 'https://finledger.onrender.com')
    assert resolve_keepalive_url() is None

    monkeypatch.setenv('ENABLE_SELF_PING', 'true')
    assert resolve_keepalive_url() == 'https://finledger.onrender.com/health/live'

    monkeypatch.setenv('KEEP_ALIVE_URL', 'https://custom.example.com/health/ready')
    assert resolve_keepalive_url() == 'https://custom.example.com/health/ready'

    monkeypatch.setenv('KEEP_ALIVE_INTERVAL_SECONDS', '10')
    assert keepalive_interval_seconds() == 60

    monkeypatch.setenv('KEEP_ALIVE_INTERVAL_SECONDS', 'bad')
    assert keepalive_interval_seconds() == 600

    test_app = FastAPI(lifespan=keepalive_lifespan)

    @test_app.get('/health/live')
    def health():
        return {'status': 'ok'}

    with TestClient(test_app) as client:
        assert client.get('/health/live').status_code == 200
