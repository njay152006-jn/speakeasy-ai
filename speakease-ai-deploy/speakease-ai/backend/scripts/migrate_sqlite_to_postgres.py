"""Copy a SpeakEase SQLite database into an empty PostgreSQL database.

Set SOURCE_DATABASE_URL and TARGET_DATABASE_URL in the invoking environment.
The source is read-only; target rows are inserted with primary keys preserved.
"""
import os
import sys
from pathlib import Path

from sqlalchemy import create_engine, inspect, select, text

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.models import (  # noqa: E402
    Base,
    Category,
    User,
    UserProfile,
    CommunicationCard,
    CommunicationHistory,
    FavoriteMessage,
    CustomCard,
    VoiceSetting,
    SignLanguageResource,
    SignRecognitionHistory,
    EmergencyContact,
)


def normalize_url(url: str) -> str:
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


def main() -> None:
    source_url = os.environ.get("SOURCE_DATABASE_URL", "")
    target_url = os.environ.get("TARGET_DATABASE_URL", "")
    if not source_url.startswith("sqlite:") or not target_url.startswith(("postgres://", "postgresql://", "postgresql+psycopg://")):
        raise SystemExit("Set SOURCE_DATABASE_URL to the local SQLite URI and TARGET_DATABASE_URL to Supabase PostgreSQL.")

    source = create_engine(source_url, connect_args={"check_same_thread": False})
    target = create_engine(normalize_url(target_url))
    if not inspect(source).get_table_names():
        raise SystemExit("Source database has no tables; refusing to migrate.")

    Base.metadata.create_all(target)
    ordered_models = [
        User, Category, UserProfile, CommunicationCard, CommunicationHistory,
        FavoriteMessage, CustomCard, VoiceSetting, SignLanguageResource,
        SignRecognitionHistory, EmergencyContact,
    ]
    with source.connect() as src, target.begin() as dst:
        for model in ordered_models:
            table = model.__table__
            if dst.execute(select(table.c[next(iter(table.primary_key.columns.keys()))]).limit(1)).first():
                raise SystemExit(f"Target table {table.name} is not empty; refusing to overwrite data.")
        for model in ordered_models:
            table = model.__table__
            rows = [dict(row._mapping) for row in src.execute(select(table))]
            if rows:
                dst.execute(table.insert(), rows)

        # Reset PostgreSQL sequences so new rows follow explicitly copied IDs.
        for model in ordered_models:
            table = model.__table__
            pk = next(iter(table.primary_key.columns), None)
            if pk is not None and pk.autoincrement:
                dst.execute(text(
                    "SELECT setval(pg_get_serial_sequence(:table_name, :column_name), "
                    "COALESCE((SELECT MAX(id) FROM \"" + table.name + "\"), 1), "
                    "EXISTS (SELECT 1 FROM \"" + table.name + "\"))"
                ), {"table_name": table.name, "column_name": pk.name})

    source.dispose()
    target.dispose()
    print("Migration complete. Confirm target row counts and test authentication before cutover.")


if __name__ == "__main__":
    main()
