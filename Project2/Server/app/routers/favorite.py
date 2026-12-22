from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.db.base import get_db
from app.models.favorite import Favorite
from app.models.note import Note
from app.schemas.note import FavoriteListOut
from app.utils.security import get_current_user


router = APIRouter(prefix='/favorite', tags=['favorite'])

@router.post('/add/{id}')
def add_favorite_note(id: int, user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """ 添加收藏的笔记（幂等：重复收藏直接返回成功） """
    user_id = int(user['sub'])
    note = db.scalar(select(Note).where(Note.id == id, Note.deleted == False))  # noqa: E712
    if note is None:
        raise HTTPException(status_code=400, detail='笔记不存在，请检查笔记ID')

    exists = db.scalar(select(Favorite).where(Favorite.note_id == id, Favorite.user_id == user_id))
    if exists is None:
        db.add(Favorite(note_id=id, user_id=user_id))
        db.commit()

    return {'code': 200, 'message': '收藏成功'}


@router.delete('/remove/{id}')
def remove_favorite_note(id: int, user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """ 取消收藏的笔记（幂等：未收藏时返回成功） """
    user_id = int(user['sub'])
    row = db.scalar(select(Favorite).where(Favorite.note_id == id, Favorite.user_id == user_id))
    if row is not None:
        db.delete(row)
        db.commit()

    return {'code': 200, 'message': '取消收藏成功'}


@router.get('/list', response_model=FavoriteListOut)
def get_favorite_list(
    page_size: int = Query(10, ge=1, le=100),
    page_number: int = Query(1, ge=1),
    user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """ 查询收藏笔记列表：按收藏时间倒序，过滤软删除笔记 """
    user_id = int(user['sub'])
    stmt = (
        select(Note)
        .join(Favorite, Note.id == Favorite.note_id)
        .where(Favorite.user_id == user_id, Note.deleted == False)  # noqa: E712
        .options(selectinload(Note.tags))
        .order_by(Favorite.create_time.desc())
        .offset((page_number - 1) * page_size)
        .limit(page_size)
    )
    rows = db.scalars(stmt).all()

    return {'message': '查询成功', 'data': rows}