from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import BigInteger, DateTime, ForeignKey, Index, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class QueryMonitor(Base):
    __tablename__ = "query_monitors"

    connection_id: Mapped[int] = mapped_column(ForeignKey("connections.id", ondelete="CASCADE"), primary_key=True)
    stream_id: Mapped[UUID] = mapped_column(default=uuid4)
    next_poll: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    sampled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    epoch: Mapped[str | None]
    counters: Mapped[dict] = mapped_column(JSONB, default=dict)
    error_message: Mapped[str | None] = mapped_column(Text)


class QueryWindow(Base):
    __tablename__ = "query_windows"
    __table_args__ = (UniqueConstraint("stream_id", "ended_at"), Index("ix_query_windows_ml_status_id", "ml_status", "id"))

    id: Mapped[int] = mapped_column(primary_key=True)
    connection_id: Mapped[int] = mapped_column(ForeignKey("connections.id", ondelete="CASCADE"), index=True)
    stream_id: Mapped[UUID]
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ended_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    normalizer_version: Mapped[str]
    skipped: Mapped[int]
    ml_status: Mapped[str] = mapped_column(server_default="disabled")
    ml_claimed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    ml_error: Mapped[str | None] = mapped_column(Text)


class QuerySample(Base):
    __tablename__ = "query_samples"
    __table_args__ = (UniqueConstraint("window_id", "statement_key"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    window_id: Mapped[int] = mapped_column(ForeignKey("query_windows.id", ondelete="CASCADE"))
    statement_key: Mapped[str]
    template_hash: Mapped[str]
    query: Mapped[str] = mapped_column(Text)
    calls: Mapped[int] = mapped_column(BigInteger)
    total_exec_ms: Mapped[float]
    statistical_analysis: Mapped[dict | None] = mapped_column(JSONB(none_as_null=True))
    ml_analysis: Mapped[dict | None] = mapped_column(JSONB(none_as_null=True))

    @property
    def mean_exec_ms(self) -> float:
        return self.total_exec_ms / self.calls


class QueryEmbedding(Base):
    __tablename__ = "query_embeddings"

    connection_id: Mapped[int] = mapped_column(ForeignKey("connections.id", ondelete="CASCADE"), primary_key=True)
    normalizer_version: Mapped[str] = mapped_column(primary_key=True)
    model_digest: Mapped[str] = mapped_column(primary_key=True)
    template_hash: Mapped[str] = mapped_column(primary_key=True)
    vector: Mapped[bytes]
