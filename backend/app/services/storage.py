import io

import boto3
from botocore.client import Config

from app.config import get_settings
from app.services.crypto import encrypt_bytes

settings = get_settings()


def _client():
    return boto3.client(
        "s3",
        endpoint_url=f"{'https' if settings.minio_secure else 'http'}://{settings.minio_endpoint}",
        aws_access_key_id=settings.minio_access_key,
        aws_secret_access_key=settings.minio_secret_key,
        config=Config(signature_version="s3v4"),
        region_name="us-east-1",
    )


def ensure_bucket() -> None:
    client = _client()
    try:
        client.head_bucket(Bucket=settings.minio_bucket)
    except Exception:
        client.create_bucket(Bucket=settings.minio_bucket)


def upload_encrypted(key: str, data: bytes, content_type: str = "application/octet-stream") -> str:
    ensure_bucket()
    enc = encrypt_bytes(data)
    _client().put_object(Bucket=settings.minio_bucket, Key=key, Body=enc, ContentType=content_type)
    return key


def download_encrypted(key: str) -> bytes:
    from app.services.crypto import decrypt_bytes

    obj = _client().get_object(Bucket=settings.minio_bucket, Key=key)
    body = obj["Body"].read()
    return decrypt_bytes(body)


def upload_stream(key: str, stream: io.BytesIO) -> str:
    return upload_encrypted(key, stream.getvalue())