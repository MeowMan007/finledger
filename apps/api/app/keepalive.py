import asyncio
import logging
import os
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI

logger = logging.getLogger(__name__)


def resolve_keepalive_url() -> str | None:
    """Return the external health URL to ping when self-pinging is explicitly enabled."""
    if os.getenv('ENABLE_SELF_PING', '').lower() != 'true':
        return None
    base = (os.getenv('KEEP_ALIVE_URL') or os.getenv('RENDER_EXTERNAL_URL') or '').strip().rstrip('/')
    if not base.startswith(('http://', 'https://')):
        return None
    if base.endswith('/health/live') or base.endswith('/health/ready'):
        return base
    return f'{base}/health/live'


def keepalive_interval_seconds() -> int:
    """Return a safe keep-alive interval (minimum 60 seconds, default 600 seconds)."""
    try:
        value = int(os.getenv('KEEP_ALIVE_INTERVAL_SECONDS', '600'))
    except ValueError:
        value = 600
    return max(60, value)


async def _keepalive_loop(url: str, interval: int, stop_event: asyncio.Event) -> None:
    async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
        while not stop_event.is_set():
            try:
                await asyncio.wait_for(stop_event.wait(), timeout=interval)
                break
            except TimeoutError:
                pass
            try:
                await client.get(url)
            except Exception as exc:
                logger.debug('Keep-alive ping failed: %s', exc)


@asynccontextmanager
async def keepalive_lifespan(_app: FastAPI):
    url = resolve_keepalive_url()
    if not url:
        yield
        return
    stop_event = asyncio.Event()
    task = asyncio.create_task(_keepalive_loop(url, keepalive_interval_seconds(), stop_event))
    try:
        yield
    finally:
        stop_event.set()
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass
