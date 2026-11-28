import os
import sqlite3
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from database.models import User, Repository, AnalysisJob, AuditLog, ApiRateLimit, Base
import json

def get_sqlite_conn(db_path):
    return sqlite3.connect(db_path)

def migrate_data():
    sqlite_path = os.path.join(os.path.dirname(__file__), "..", "codeatlas.db")
    if not os.path.exists(sqlite_path):
        print(f"No SQLite database found at {sqlite_path}. Nothing to migrate.")
        return

    # Connect to PostgreSQL
    supa_url = os.environ.get("DATABASE_URL")
    if not supa_url:
        supa_url = "postgresql://postgres.dqwmdhcfzivuktcujzmr:AqWXFCkJxYgPoeKL@aws-1-ap-northeast-2.pooler.supabase.com:6543/postgres"
    
    pg_engine = create_engine(supa_url)
    Session = sessionmaker(bind=pg_engine)
    pg_session = Session()

    sqlite_conn = get_sqlite_conn(sqlite_path)
    sqlite_conn.row_factory = sqlite3.Row
    sqlite_cursor = sqlite_conn.cursor()

    try:
        # Migrate Users
        sqlite_cursor.execute("SELECT * FROM users")
        users = sqlite_cursor.fetchall()
        migrated_users = 0
        for u in users:
            exists = pg_session.query(User).filter_by(user_id=u['user_id']).first()
            if not exists:
                new_user = User(
                    user_id=u['user_id'],
                    email=u['email'],
                    name=u['name'],
                    password=u['password'],
                    role=u['role'],
                    auth_provider=u['auth_provider'],
                    created_at=u['created_at']
                )
                pg_session.add(new_user)
                migrated_users += 1
        
        pg_session.commit()
        print(f"Migrated {migrated_users} users.")

        # Migrate Repositories
        sqlite_cursor.execute("SELECT * FROM repositories")
        repos = sqlite_cursor.fetchall()
        migrated_repos = 0
        for r in repos:
            exists = pg_session.query(Repository).filter_by(repo_id=r['repo_id']).first()
            if not exists:
                new_repo = Repository(
                    repo_id=r['repo_id'],
                    name=r['name'],
                    url=r['url'],
                    created_at=r['created_at']
                )
                pg_session.add(new_repo)
                migrated_repos += 1
        
        pg_session.commit()
        print(f"Migrated {migrated_repos} repositories.")

        # Migrate AnalysisJobs
        sqlite_cursor.execute("SELECT * FROM analysis_jobs")
        jobs = sqlite_cursor.fetchall()
        migrated_jobs = 0
        for j in jobs:
            exists = pg_session.query(AnalysisJob).filter_by(job_id=j['job_id']).first()
            if not exists:
                # Ensure status is uppercase for Supabase if needed, or leave it as is 
                # (since the frontend now handles uppercase/lowercase). We will capitalize it for consistency.
                status = j['status'].upper() if j['status'] else None
                
                new_job = AnalysisJob(
                    job_id=j['job_id'],
                    repo_id=j['repo_id'],
                    project_name=j['project_name'],
                    status=status,
                    error=j['error'],
                    findings=json.loads(j['findings']) if j['findings'] else {},
                    graph_preview=json.loads(j['graph_preview']) if j['graph_preview'] else {},
                    created_at=j['created_at']
                )
                pg_session.add(new_job)
                migrated_jobs += 1

        pg_session.commit()
        print(f"Migrated {migrated_jobs} analysis jobs.")

    except Exception as e:
        print(f"Error during migration: {e}")
        pg_session.rollback()
    finally:
        sqlite_conn.close()
        pg_session.close()

if __name__ == "__main__":
    migrate_data()
