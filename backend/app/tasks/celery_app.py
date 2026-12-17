from celery import Celery

from app.config import get_settings

settings = get_settings()

celery_app = Celery("probashisathi", broker=settings.redis_url, backend=settings.redis_url)
celery_app.conf.beat_schedule = {
    "weekly-checkin-reminder": {
        "task": "app.tasks.checkins.send_weekly_reminders",
        "schedule": 604800.0,
    },
    "complaint-deadline-reminder": {
        "task": "app.tasks.checkins.complaint_deadline_reminders",
        "schedule": 86400.0,
    },
}
celery_app.autodiscover_tasks(["app.tasks"])