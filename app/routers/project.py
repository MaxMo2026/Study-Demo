

from fastapi import APIRouter


ProjectRouter = APIRouter(prefix='/project', tags=['projcet'])

@ProjectRouter.get('/')
def get_project_list():
    """ 获取项目列表 """
    pass


@ProjectRouter.post('/')
def create_project():
    """ 新建项目 """
    pass


@ProjectRouter.get('/{id}/tasks')
def get_project_task_list():
    """ 获取项目下的任务列表 """
    pass

@ProjectRouter.post('/{id}/tasks')
def create_project_task():
    """ 新建项目下的任务 """
    pass