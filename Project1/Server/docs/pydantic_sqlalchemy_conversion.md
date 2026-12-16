# Pydantic v2 与 SQLAlchemy 2.x 对象互转

> 本文所有结论均在 `pydantic 2.14.4` / `SQLAlchemy 2.1.10` / `FastAPI 0.165.2` 下实测通过。

## 一、总览

```
请求方向  HTTP JSON ──FastAPI自动校验──> Pydantic Schema
                                             │ model_dump()
                                             ▼
                                          dict ──展开──> SQLAlchemy Model ──> DB

响应方向  DB ──session查询──> SQLAlchemy Model
                                   │ model_validate(obj, from_attributes=True)
                                   ▼
                            Pydantic Schema ──FastAPI response_model──> HTTP JSON
```

**核心原则：两边的字段名必须对齐。** Pydantic 与 SQLAlchemy 不会自动做 `username` → `userName` 这类改名，名字不一致就必须在中间显式映射。

---

## 二、ORM → Pydantic（出参）

### 方式 1：Schema 上声明 `from_attributes`（推荐）

```python
from pydantic import BaseModel, ConfigDict

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)   # Pydantic v2 写法
    id: int
    userName: str
    create_at: datetime

user_out = UserOut.model_validate(user_orm_obj)      # 直接传 ORM 对象
```

### 方式 2：调用时临时指定

```python
user_out = UserOut.model_validate(user_orm_obj, from_attributes=True)
```

### 方式 3：FastAPI 里声明 `response_model`（最省事）

FastAPI 会自动完成 ORM → Pydantic 转换，路由里直接 `return` ORM 对象即可：

```python
@app.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db)):
    return db.execute(select(User)).scalars().all()
```

**实测对比（同一份数据）：**

| 写法 | 最终 JSON | 密码是否泄露 |
|---|---|---|
| 声明 `response_model` | `[{'username': 'bob', 'create_at': '...'}]` | ❌ 否 |
| 不声明 `response_model` | `[{'userName': 'bob', 'id': 1, 'password_hash': 'secret', ...}]` | ✅ **是** |

> 不声明 `response_model` 时，FastAPI 用 `jsonable_encoder` 兜底序列化 ORM 对象，会把**所有列**输出，包括 `password_hash`。**出参接口必须声明 `response_model`。**

---

## 三、Pydantic → ORM（入参）

### 字段名一致时，直接展开

```python
row = User(**user_in.model_dump())
```

### 字段名不一致时，必须显式映射

```python
row = User(**user_in.model_dump())
# TypeError: 'username' is an invalid keyword argument for User
```

三种解决方式：

```python
# 方式 1：手动指定字段
row = User(
    userName=user_in.username,
    password_hash=hash_password(user_in.password),
)

# 方式 2：exclude 掉不需要的字段
row = User(**user_in.model_dump(exclude={"email"}))

# 方式 3：用 alias 对齐（见第四节，最省事）
row = User(**user_in.model_dump(by_alias=True))
```

---

## 四、用 alias 消除命名差异（实战最推荐）

让 Pydantic 用业务语义命名，用 alias 指向数据库列名：

```python
class UserCreate(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    username: str = Field(alias="userName")                  # 反向读取用 alias
    password: str = Field(serialization_alias="password_hash")  # 正向导出用 serialization_alias


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    username: str = Field(validation_alias="userName")       # 反向读取 ORM 用 validation_alias
    password_hash: str = Field(exclude=True)                 # 绝不外泄
    create_at: datetime
```

**实测输出：**

```
uc.model_dump()             -> {'username': 'alice', 'password': 'pw'}
uc.model_dump(by_alias=True) -> {'userName': 'alice', 'password_hash': 'pw'}
User(**uc.model_dump(by_alias=True))  -> OK
```

### 三个 alias 的区别（容易混）

| alias 类型 | 生效方向 | 用途 |
|---|---|---|
| `alias` | 读入 + 序列化 | 读写都用它，最通用 |
| `validation_alias` | 仅读入 | ORM → Pydantic 时按它找属性 |
| `serialization_alias` | 仅序列化 | Pydantic → ORM 时按它出键 |

> ⚠️ `by_alias=True` 会把**所有**字段换成 alias 名。只给需要改名的字段配 alias，其他字段保持原样。
> ⚠️ `Field(exclude=True)` 的字段在 `model_dump()` 时被剔除，但 `model_validate` 后对象上仍然存在该属性——**出参接口靠 `response_model` 才会真正过滤掉**（实测最终 JSON 中确实没有 `password_hash`）。

---

## 五、`model_dump()` 常用参数

```python
u = UserIn(username="a", password="b")

u.model_dump()                    # 全字段
u.model_dump(exclude={"email"})   # 排除指定字段
u.model_dump(exclude_unset=True)  # 只保留用户显式传值的字段 → PATCH 局部更新用
u.model_dump(exclude_none=True)   # 排除值为 None 的字段
u.model_dump(by_alias=True)       # 用 alias 作为键名
```

实测：`exclude_unset` / `exclude_none` 对未赋值字段（默认值）均不输出。

---

## 六、坑点清单（均已实测）

### 1. 字段名不一致不会自动转换
`TypeError: 'username' is an invalid keyword argument for User`。必须手动映射或用 alias。

### 2. `orm_mode` 已废弃
```python
class Config:
    orm_mode = True     # ❌ 触发 UserWarning: 'orm_mode' has been renamed to 'from_attributes'
                        # ❌ 且 class Config 本身也废弃
```
统一用 `ConfigDict(from_attributes=True)`。

### 3. 未 flush 的对象字段是 `None`
`Task(title="t1")` 刚 new 出来时，`id`、带 `server_default` 的字段都还是 `None`，此时 `model_validate` 会报：
```
ValidationError: id  Input should be a valid integer [input_value=None]
```
必须先 `db.add()` + `db.commit()` + `db.refresh()` 再转换。

### 4. lazy load 触发额外查询
`from_attributes` 读取 relationship 属性时，若对象已过期会触发 lazy load。SQLAlchemy 2.0 异步会话下可能抛 `MissingGreenlet`。建议路由里用 `selectinload` / `joinedload` 预加载。

### 5. 序列化 `password_hash`
出参 Schema 一定要 `exclude`，并且**必须声明 `response_model`**（见第二节实测对比）。

### 6. Enum 字段
实测 SQLAlchemy 侧存的是字符串 `"todo"`，Pydantic 侧用 `Enum` 校验，`from_attributes` 转换后能正确还原为枚举成员——前提是枚举值与库里存的值一致。

### 7. datetime 时区
MySQL 的 `DateTime` 不带时区信息，取出来是 naive datetime。Pydantic 侧若声明 aware datetime 会校验失败，建议统一约定 UTC naive。

---

## 七、本项目（Study-Demo）的对应关系

| 层 | 文件 | 说明 |
|---|---|---|
| ORM 模型 | `app/models/users.py` | `User`，字段 `userName` / `password_hash` / `create_at` |
| Pydantic Schema | `app/schemas/user.py` | `RegisterReq` / `LoginReq`，字段 `username` / `password` |
| 冲突点 | — | `username` ↔ `userName`，`password` ↔ `password_hash`，两边命名不一致 |

### 现有代码的问题

`app/routers/auth.py` 中：

```python
row = User(**userinfo.model_dump())   # ❌ 会 TypeError
```

`RegisterReq` 的字段是 `username` / `password` / `email` / `phone` / `age` / `sex` / `confirm_pwd`，而 `User` ORM 只有 `userName` / `password_hash` / `create_at`，直接展开必然报错——即便对齐了名字，`email`、`phone`、`age`、`sex`、`confirm_pwd` 这些字段在 ORM 里也不存在。

### 建议的修复方向

1. **补齐 ORM 字段**：`User` 增加 `email` / `phone` / `age` / `sex` 列，或在 Schema 里把这些字段 `exclude` 掉。
2. **统一命名**：推荐 ORM 侧用 `user_name` / `password_hash`（snake_case，与数据库惯例一致），Pydantic 侧用 `username` / `password`（业务语义），靠 alias 打通。
3. **密码处理**：密码不能明文存库，应在 Schema 层用 `exclude=True`，再单独做哈希；`password_hash` 在出参 Schema 里也必须 exclude。
4. **出参 Schema**：新增 `UserOut`（带 `from_attributes=True`），并给路由加上 `response_model=UserOut`。
