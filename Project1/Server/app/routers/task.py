from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.tasks import Tasks
from app.schemas.task import UpdateTaskIn

TaskRouter = APIRouter(prefix="/tasks", tags=["tasks"])


@TaskRouter.patch("/{id}")
def update_task(id: int, taskInfo: UpdateTaskIn, db: Session = Depends(get_db)):
    """更新任务（局部更新：只改请求里显式传入的字段）"""
    row = db.scalar(select(Tasks).where(Tasks.id == id))
    if row is None:
        raise HTTPException(status_code=404, detail="任务不存在")

    # exclude_unset=True：只更新请求里真正带上的字段。
    # 不能用 exclude_none=True，否则「显式传 null 清空 description」会被丢掉。
    for field, value in taskInfo.model_dump(exclude_unset=True).items():
        setattr(row, field, value)

    db.commit()
    db.refresh(row)

    return row


@TaskRouter.delete("/{id}")
def delete_task(id: int, db: Session = Depends(get_db)):
    """删除任务"""
    row = db.scalar(select(Tasks).where(Tasks.id == id))

    if row is None:
        raise HTTPException(status_code=404, detail="任务不存在")

    db.delete(row)
    db.commit()

    return {"code": 200, "message": "删除成功"}
