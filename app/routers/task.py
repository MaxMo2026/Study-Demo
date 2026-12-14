from fastapi import APIRouter


TaskRouter = APIRouter(prefix="/tasks", tags=["tasks"])


@TaskRouter.patch("/{id}")
def update_task():
    """更新任务状态"""
    pass


@TaskRouter.delete("/{id}")
def delete_task():
    """删除任务"""
    pass
