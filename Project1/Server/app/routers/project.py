from fastapi import APIRouter, Body, Depends, HTTPException, Path, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.projects import Projects
from app.models.tasks import PriorityEnum, StatusEnum, Tasks
from app.models.users import User
from app.schemas.task import CreateTaskIn
from app.utils.jwt import get_user

ProjectRouter = APIRouter(prefix="/project", tags=["project"])


@ProjectRouter.get("/")
def get_project_list(db: Session = Depends(get_db), user: User = Depends(get_user)):
    """获取项目列表"""
    rows = db.scalars(select(Projects).where(Projects.user_id == user.id)).all()

    return rows


@ProjectRouter.post("/")
def create_project(
    name: str = Body(...),
    description: str | None = Body(default=None),
    db: Session = Depends(get_db),
    user: User = Depends(get_user),
):
    """新建项目"""
    row = Projects(name=name, description=description, user_id=user.id)

    db.add(row)
    db.commit()
    db.refresh(row)

    return row


@ProjectRouter.get("/{id}/tasks")
def get_project_task_list(
    id: int = Path(),
    status: StatusEnum | None = Query(None),
    priority: PriorityEnum | None = Query(None),
    db: Session = Depends(get_db),
):
    """获取项目下的任务列表"""
    conditions = [Tasks.project_id == id]
    if status is not None:
        conditions.append(Tasks.status == status)
    if priority is not None:
        conditions.append(Tasks.priority == priority)

    rows = db.scalars(select(Tasks).where(*conditions)).all()

    return rows


@ProjectRouter.post("/{id}/tasks")
def create_project_task(id: int, taskInfo: CreateTaskIn, db: Session = Depends(get_db)):
    """新建项目下的任务"""

    project = db.scalar(select(Projects).where(Projects.id == id))
    if project is None:
        raise HTTPException(status_code=404, detail="项目不存在")

    row = Tasks(**taskInfo.model_dump(exclude_none=True), project_id=id)

    db.add(row)
    db.commit()
    db.refresh(row)

    return row
