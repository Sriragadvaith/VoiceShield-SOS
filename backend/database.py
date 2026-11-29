"""
VoiceShield SOS - Database Engine, Session Management & Safe Schema Migration
"""

import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_FILE = os.path.join(os.path.dirname(__file__), "voiceshield.db")
SQLALCHEMY_DATABASE_URL = f"sqlite:///{DATABASE_FILE}"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def ensure_schema_migrations():
    """Safely add new columns to existing SQLite tables without dropping data."""
    migrations = {
        "incidents": [
            ("incident_code", "VARCHAR(32)"),
            ("activation_source", "VARCHAR(32) DEFAULT 'manual'"),
            ("accuracy", "FLOAT"),
            ("resolution", "TEXT DEFAULT ''"),
            ("is_demo", "BOOLEAN DEFAULT 0"),
        ],
        "contacts": [
            ("notes", "TEXT DEFAULT ''"),
            ("is_primary", "BOOLEAN DEFAULT 0"),
        ],
    }

    with engine.begin() as conn:
        for table_name, columns in migrations.items():
            existing_rows = conn.execute(text(f"PRAGMA table_info({table_name})")).fetchall()
            if not existing_rows:
                continue
            existing_cols = {row[1] for row in existing_rows}
            for col_name, col_def in columns:
                if col_name not in existing_cols:
                    conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col_name} {col_def}"))

        # If legacy incidents table has NOT NULL on latitude/longitude, rebuild table preserving all rows
        inc_info = conn.execute(text("PRAGMA table_info(incidents)")).fetchall()
        lat_col = next((r for r in inc_info if r[1] == "latitude"), None)
        if lat_col and lat_col[3] == 1:  # notnull == 1
            col_names = [r[1] for r in inc_info]
            cols_csv = ", ".join(col_names)
            conn.execute(text("PRAGMA foreign_keys=OFF"))
            conn.execute(text("ALTER TABLE incidents RENAME TO incidents_legacy_backup"))
            conn.execute(text("""
                CREATE TABLE incidents (
                    id VARCHAR(64) NOT NULL PRIMARY KEY,
                    incident_code VARCHAR(32),
                    created_at DATETIME,
                    updated_at DATETIME,
                    category VARCHAR(64) NOT NULL,
                    priority VARCHAR(32) NOT NULL,
                    status VARCHAR(32) NOT NULL,
                    activation_source VARCHAR(32) DEFAULT 'manual',
                    latitude FLOAT,
                    longitude FLOAT,
                    accuracy FLOAT,
                    address VARCHAR(255),
                    transcript TEXT,
                    language VARCHAR(16),
                    resolution TEXT DEFAULT '',
                    idempotency_key VARCHAR(128) UNIQUE,
                    is_simulated BOOLEAN,
                    is_demo BOOLEAN DEFAULT 0
                )
            """))
            conn.execute(text(f"INSERT INTO incidents ({cols_csv}) SELECT {cols_csv} FROM incidents_legacy_backup"))
            conn.execute(text("DROP TABLE incidents_legacy_backup"))
            conn.execute(text("PRAGMA foreign_keys=ON"))


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
