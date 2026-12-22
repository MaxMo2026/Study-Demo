from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.db.base import get_db
from app.models.note import Note
from app.models.tag import Tag
from app.models.user import User
from app.schemas.note import CreateNoteIn, NoteOut, UpdateNoteIn
from app.utils.security import get_current_user


router = APIRouter(prefix='/note', tags=['note'])


def _resolve_tags(db: Session, names: list[str]) -> list[Tag]:
    """按名称取 Tag，不存在则创建，返回去重后的 Tag 对象列表。"""
    names = list(dict.fromkeys(n.strip() for n in names if n.strip()))
    if not names:
        return []
    with db.no_autoflush:
        existing = {tag.name: tag for tag in db.scalars(select(Tag).where(Tag.name.in_(names))).all()}
        result = []
        for name in names:
            tag = existing.get(name)
            if tag is None:
                tag = Tag(name=name)
                db.add(tag)
            result.append(tag)
    return result


@router.get('/noteList', response_model=list[NoteOut])
def get_note_list(
    key_word: str | None = Query(None),
    tags: str | None = Query(None),
    page_size: int = Query(10, ge=1, le=100),
    page_number: int = Query(1, ge=1),
    db: Session = Depends(get_db)
):
    """查询笔记列表。tags 为逗号分隔字符串，AND 语义：需同时包含所有标签。"""
    # selectinload 预加载标签：无论返回多少条笔记，标签只用 1 条额外查询，
    # 避免序列化 response_model 时逐条懒加载造成的 N+1。
    stmt = select(Note).where(Note.deleted.is_(False)).options(selectinload(Note.tags))

    if key_word is not None:
        stmt = stmt.where(Note.name == key_word)

    if tags is not None:
        tag_list = list(dict.fromkeys(t.strip() for t in tags.split(',') if t.strip()))
        if tag_list:
            distinct_names = set(tag_list)
            # 跨表筛选：join 关联表与标签表，group_by 后 having 计数等于
            # 请求的标签数，保证每篇笔记同时包含全部标签（AND 语义）。
            stmt = (
                stmt.join(Note.tags)
                .where(Tag.name.in_(distinct_names))
                .group_by(Note.id)
                .having(func.count(func.distinct(Tag.id)) == len(distinct_names))
            )

    # group_by 已保证每篇笔记只有一行，无需再 distinct()。
    rows = db.scalars(
        stmt.order_by(Note.id)
        .offset((page_number - 1) * page_size)
        .limit(page_size)
    ).all()
    return rows


@router.post('/create', response_model=NoteOut)
def create_note(noteInfo: CreateNoteIn, db: Session = Depends(get_db), current: dict = Depends(get_current_user)):
    """创建笔记，同时建立标签关联。"""
    data = noteInfo.model_dump()
    tag_names = data.pop('tags')
    user_name = current['name']
    row = Note(**data, author=user_name, update_user=user_name)
    row.tags = _resolve_tags(db, tag_names)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.get('/noteDetail/{id}', response_model=NoteOut)
def query_note_detail(id: int, db: Session = Depends(get_db)):
    """查询笔记详情。"""
    row = db.scalar(select(Note).where(Note.id == id))
    if row is None:
        raise HTTPException(status_code=404, detail='笔记不存在')
    return row


@router.put('/updateNote/{id}')
def update_note_info(
    id: int,
    payload: UpdateNoteIn,
    db: Session = Depends(get_db),
    current: dict = Depends(get_current_user)
):
    """更新笔记，只更新显式传入的字段。"""
    row = db.scalar(select(Note).where(Note.id == id))
    if row is None:
        raise HTTPException(status_code=404, detail='笔记不存在')

    data = payload.model_dump(exclude_unset=True)
    tag_names = data.pop('tags', None)
    for key, value in data.items():
        setattr(row, key, value)
    if tag_names is not None:
        row.tags = _resolve_tags(db, tag_names)
    row.update_user = current['name']

    db.commit()
    return {'code': 200, 'message': '更新成功'}


@router.delete('/deleteNote/{id}')
def del_note(id: int, db: Session = Depends(get_db)):
    """删除笔记。"""
    row = db.scalar(select(Note).where(Note.id == id))
    if row is None:
        raise HTTPException(status_code=404, detail='笔记不存在')
    setattr(row, 'deleted', True)
    db.commit()
    return {'code': 200, 'message': '删除成功'}



@router.get('/cycleList')
def get_deleted_list(current: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """ 查询我删除的笔记 """
    rows = db.scalars(select(Note).where(Note.author == current['name'], Note.deleted.is_(True))).all()
    return {'code': 200, 'message': '查询成功', 'data': rows}