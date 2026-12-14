from fastapi import APIRouter, Body, Depends
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.projects import Projects
from app.models.users import User
from app.utils.jwt import get_user

ProjectRouter = APIRouter(prefix="/project", tags=["projcet"])


@ProjectRouter.get("/")
def get_project_list():
    """获取项目列表"""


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
def get_project_task_list():
    """获取项目下的任务列表"""


@ProjectRouter.post("/{id}/tasks")
def create_project_task():
    """新建项目下的任务"""
