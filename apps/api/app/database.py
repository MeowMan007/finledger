import os
from sqlalchemy import create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError
from sqlalchemy.orm import DeclarativeBase, sessionmaker

def normalize_database_url(url: str) -> str:
    """Normalize managed Postgres URLs to use the psycopg v3 SQLAlchemy driver."""
    if url.startswith('postgres://'):
        return 'postgresql+psycopg://' + url[len('postgres://'):]
    if url.startswith('postgresql://'):
        return 'postgresql+psycopg://' + url[len('postgresql://'):]
    return url


def resolve_database_url() -> str:
    configured_url = os.getenv('DATABASE_URL', '').strip()
    if os.getenv('RENDER', '').lower() == 'true':
        message = (
            'Render requires DATABASE_URL to point to PostgreSQL. Set it on '
            'the web service using the database Internal Database URL, or link '
            'the database through render.yaml.'
        )
        if not configured_url:
            raise RuntimeError(message)
        try:
            url = make_url(normalize_database_url(configured_url))
        except (ArgumentError, ValueError):
            raise RuntimeError(message) from None
        if url.drivername != 'postgresql+psycopg' or not url.host or not url.database:
            raise RuntimeError(message)
    return normalize_database_url(configured_url or 'sqlite:///./finledger.db')


DATABASE_URL = resolve_database_url()
engine = create_engine(DATABASE_URL, pool_pre_ping=True, connect_args={'check_same_thread': False} if DATABASE_URL.startswith('sqlite') else {})
SessionLocal = sessionmaker(engine, expire_on_commit=False)

if DATABASE_URL.startswith('sqlite'):
    @event.listens_for(engine, 'connect')
    def sqlite_constraints(connection, _):
        connection.execute('PRAGMA foreign_keys=ON')

class Base(DeclarativeBase):
    pass

def database():
    with SessionLocal() as session:
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
