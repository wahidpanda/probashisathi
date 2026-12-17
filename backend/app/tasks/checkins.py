import logging

from sqlalchemy.orm import Session

from app.db.models import Complaint, ComplaintStatus, User, WorkerProfile
from app.db.session import SessionLocal
from app.tasks.celery_app import celery_app

logger = logging.getLogger(__name__)


@celery_app.task(name="app.tasks.checkins.send_weekly_reminders")
def send_weekly_reminders():
    db: Session = SessionLocal()
    try:
        workers = db.query(WorkerProfile).all()
        for w in workers:
            user = db.get(User, w.user_id)
            if user and user.telegram_id:
                logger.info("Reminder worker %s telegram %s", w.id, user.telegram_id)
    finally:
        db.close()


@celery_app.task(name="app.tasks.checkins.complaint_deadline_reminders")
def complaint_deadline_reminders():
    db: Session = SessionLocal()
    try:
        pending = db.query(Complaint).filter(Complaint.status == ComplaintStatus.pending_review).all()
        for c in pending:
            logger.info("Pending complaint review %s", c.id)
    finally:
        db.close()