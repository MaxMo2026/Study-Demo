<template>
  <div class="page-container">
    <el-row :gutter="16">
      <!-- 项目列表 -->
      <el-col :xs="24" :sm="24" :md="7" :lg="6">
        <el-card class="panel" shadow="never" v-loading="projectLoading">
          <template #header>
            <div class="card-title">
              <h2>项目</h2>
              <el-button type="primary" size="small" :icon="Plus" @click="openProjectDialog">
                新建
              </el-button>
            </div>
          </template>

          <div v-if="projects.length" class="project-list">
            <div
              v-for="project in projects"
              :key="project.id"
              class="project-item"
              :class="{ active: project.id === selectedProjectId }"
              @click="selectProject(project.id)"
            >
              <div class="project-icon"><el-icon><Folder /></el-icon></div>
              <div class="project-text">
                <div class="project-name">{{ project.name }}</div>
                <div class="project-desc muted">{{ project.description || '暂无描述' }}</div>
              </div>
              <el-icon v-if="project.id === selectedProjectId" class="check"><Check /></el-icon>
            </div>
          </div>
          <el-empty v-else description="暂无项目，点击右上角新建" :image-size="72" />
        </el-card>
      </el-col>

      <!-- 任务列表 -->
      <el-col :xs="24" :sm="24" :md="17" :lg="18">
        <el-card class="panel" shadow="never" v-loading="taskLoading">
          <template #header>
            <div class="card-title">
              <div>
                <h2>{{ selectedProject?.name || '任务看板' }}</h2>
                <div class="muted">
                  {{ selectedProject ? (selectedProject.description || '项目任务列表') : '请先选择一个项目' }}
                </div>
              </div>
              <el-button
                v-if="selectedProjectId"
                type="primary"
                size="small"
                :icon="Plus"
                @click="openTaskDialog"
              >
                新建任务
              </el-button>
            </div>
          </template>

          <template v-if="selectedProjectId">
            <div class="filters">
              <el-select v-model="filters.status" placeholder="全部状态" clearable size="default">
                <el-option label="待办 todo" value="todo" />
                <el-option label="进行中 doing" value="doing" />
                <el-option label="已完成 done" value="done" />
              </el-select>
              <el-select v-model="filters.priority" placeholder="全部优先级" clearable size="default">
                <el-option label="高 (1)" :value="1" />
                <el-option label="中 (2)" :value="2" />
                <el-option label="低 (3)" :value="3" />
              </el-select>
              <el-button :icon="Refresh" @click="fetchTasks">刷新</el-button>
              <span class="muted filter-count">共 {{ tasks.length }} 条任务</span>
            </div>

            <el-table :data="pagedTasks" stripe style="width: 100%" empty-text="暂无任务，点击「新建任务」试试">
              <el-table-column prop="title" label="任务标题" min-width="160" />
              <el-table-column prop="description" label="描述" min-width="180" show-overflow-tooltip />
              <el-table-column label="状态" width="140">
                <template #default="{ row }">
                  <el-select
                    :model-value="row.status"
                    size="small"
                    @change="(value) => changeStatus(row, value)"
                  >
                    <el-option label="待办" value="todo" />
                    <el-option label="进行中" value="doing" />
                    <el-option label="已完成" value="done" />
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column label="优先级" width="90" align="center">
                <template #default="{ row }">
                  <el-tag :type="priorityTag(row.priority)" size="small" effect="light">
                    {{ priorityLabel(row.priority) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="截止时间" width="170">
                <template #default="{ row }">
                  {{ formatDate(row.due_date) }}
                </template>
              </el-table-column>
              <el-table-column label="操作" width="80" align="center">
                <template #default="{ row }">
                  <el-button text type="danger" :icon="Delete" @click="removeTask(row)" />
                </template>
              </el-table-column>
            </el-table>

            <div class="pagination">
              <el-pagination
                v-model:current-page="filters.page"
                v-model:page-size="filters.size"
                :total="tasks.length"
                :page-sizes="[5, 10, 20]"
                layout="total, sizes, prev, pager, next"
                background
              />
            </div>
          </template>

          <el-empty v-else description="请选择一个项目查看任务" :image-size="100" />
        </el-card>
      </el-col>
    </el-row>

    <!-- 新建项目 -->
    <el-dialog v-model="projectDialog" title="新建项目" width="440px" @closed="resetProjectForm">
      <el-form ref="projectFormRef" :model="projectForm" :rules="projectRules" label-position="top">
        <el-form-item label="项目名称" prop="name">
          <el-input v-model="projectForm.name" placeholder="例如：读书计划" maxlength="64" />
        </el-form-item>
        <el-form-item label="项目描述" prop="description">
          <el-input
            v-model="projectForm.description"
            type="textarea"
            :rows="3"
            placeholder="简单描述这个项目（选填）"
            maxlength="256"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="projectDialog = false">取消</el-button>
        <el-button type="primary" :loading="projectSubmitting" @click="submitProject">确定</el-button>
      </template>
    </el-dialog>

    <!-- 新建任务 -->
    <el-dialog v-model="taskDialog" title="新建任务" width="480px" @closed="resetTaskForm">
      <el-form ref="taskFormRef" :model="taskForm" :rules="taskRules" label-position="top">
        <el-form-item label="任务标题" prop="title">
          <el-input v-model="taskForm.title" placeholder="例如：完成第一章阅读" maxlength="64" />
        </el-form-item>
        <el-form-item label="任务描述" prop="description">
          <el-input
            v-model="taskForm.description"
            type="textarea"
            :rows="2"
            placeholder="补充说明（选填）"
            maxlength="256"
          />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="优先级" prop="priority">
              <el-select v-model="taskForm.priority" style="width: 100%">
                <el-option label="高 (1)" :value="1" />
                <el-option label="中 (2)" :value="2" />
                <el-option label="低 (3)" :value="3" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="状态" prop="status">
              <el-select v-model="taskForm.status" style="width: 100%">
                <el-option label="待办" value="todo" />
                <el-option label="进行中" value="doing" />
                <el-option label="已完成" value="done" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="截止时间" prop="due_date">
          <el-date-picker
            v-model="taskForm.due_date"
            type="datetime"
            placeholder="选择截止时间（选填，默认当前时间）"
            value-format="YYYY-MM-DDTHH:mm:ss"
            style="width: 100%"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="taskDialog = false">取消</el-button>
        <el-button type="primary" :loading="taskSubmitting" @click="submitTask">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Folder, Check, Delete, Refresh } from '@element-plus/icons-vue'
import {
  createProject,
  createTask,
  deleteTask,
  getProjects,
  getTasks,
  updateTask,
} from '../api'

function formatDate(value) {
  if (!value) return '—'
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString('zh-CN', { hour12: false })
}

function priorityLabel(p) {
  return { 1: '高', 2: '中', 3: '低' }[p] || '低'
}
function priorityTag(p) {
  return { 1: 'danger', 2: 'warning', 3: 'info' }[p] || 'info'
}

/* ---------- 项目 ---------- */
const projects = ref([])
const selectedProjectId = ref(null)
const projectLoading = ref(false)
const projectDialog = ref(false)
const projectSubmitting = ref(false)
const projectFormRef = ref(null)
const projectForm = reactive({ name: '', description: '' })
const projectRules = {
  name: [{ required: true, message: '请输入项目名称', trigger: 'blur' }],
}

const selectedProject = computed(() =>
  projects.value.find((item) => item.id === selectedProjectId.value),
)

async function fetchProjects() {
  projectLoading.value = true
  try {
    projects.value = await getProjects()
    if (projects.value.length && !selectedProjectId.value) {
      selectedProjectId.value = projects.value[0].id
      await fetchTasks()
    }
  } catch {
    // 拦截器已提示
  } finally {
    projectLoading.value = false
  }
}

function selectProject(id) {
  if (id === selectedProjectId.value) return
  selectedProjectId.value = id
  filters.page = 1
  fetchTasks()
}

function openProjectDialog() {
  projectDialog.value = true
}
function resetProjectForm() {
  projectForm.name = ''
  projectForm.description = ''
  projectFormRef.value?.clearValidate()
}

async function submitProject() {
  try {
    await projectFormRef.value.validate()
  } catch {
    return
  }
  projectSubmitting.value = true
  try {
    const created = await createProject({
      name: projectForm.name.trim(),
      description: projectForm.description.trim() || null,
    })
    projects.value.unshift(created)
    selectedProjectId.value = created.id
    projectDialog.value = false
    ElMessage.success('项目创建成功')
    await fetchTasks()
  } catch {
    // 拦截器已提示
  } finally {
    projectSubmitting.value = false
  }
}

/* ---------- 任务 ---------- */
const tasks = ref([])
const taskLoading = ref(false)
const taskDialog = ref(false)
const taskSubmitting = ref(false)
const taskFormRef = ref(null)
const filters = reactive({ status: '', priority: null, page: 1, size: 10 })
const taskForm = reactive({
  title: '',
  description: '',
  status: 'todo',
  priority: 2,
  due_date: '',
})
const taskRules = {
  title: [{ required: true, message: '请输入任务标题', trigger: 'blur' }],
}

// 后端未做分页，这里做客户端分页。status/priority 的筛选已交给后端。
const pagedTasks = computed(() =>
  tasks.value.slice((filters.page - 1) * filters.size, filters.page * filters.size),
)

async function fetchTasks() {
  if (!selectedProjectId.value) return
  taskLoading.value = true
  try {
    tasks.value = await getTasks(selectedProjectId.value, {
      status: filters.status || undefined,
      priority: filters.priority ?? undefined,
    })
    if (filters.page > Math.max(1, Math.ceil(tasks.value.length / filters.size))) {
      filters.page = 1
    }
  } catch {
    // 拦截器已提示
  } finally {
    taskLoading.value = false
  }
}

// 筛选条件变化 → 重新请求后端，使用服务端的 status/priority 过滤
watch(
  () => [filters.status, filters.priority],
  () => {
    filters.page = 1
    fetchTasks()
  },
)

function openTaskDialog() {
  taskDialog.value = true
}
function resetTaskForm() {
  Object.assign(taskForm, { title: '', description: '', status: 'todo', priority: 2, due_date: '' })
  taskFormRef.value?.clearValidate()
}

async function submitTask() {
  try {
    await taskFormRef.value.validate()
  } catch {
    return
  }
  taskSubmitting.value = true
  try {
    const payload = {
      title: taskForm.title.trim(),
      description: taskForm.description.trim() || null,
      status: taskForm.status,
      priority: taskForm.priority,
      ...(taskForm.due_date ? { due_date: taskForm.due_date } : {}),
    }
    await createTask(selectedProjectId.value, payload)
    taskDialog.value = false
    ElMessage.success('任务创建成功')
    await fetchTasks()
  } catch {
    // 拦截器已提示
  } finally {
    taskSubmitting.value = false
  }
}

async function changeStatus(task, status) {
  const old = task.status
  try {
    const updated = await updateTask(task.id, { status })
    const index = tasks.value.findIndex((item) => item.id === task.id)
    if (index !== -1) tasks.value.splice(index, 1, updated)
    ElMessage.success('状态已更新')
  } catch {
    task.status = old
  }
}

async function removeTask(task) {
  try {
    await ElMessageBox.confirm(`确定删除任务「${task.title}」吗？`, '提示', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await deleteTask(task.id)
    tasks.value = tasks.value.filter((item) => item.id !== task.id)
    ElMessage.success('任务已删除')
  } catch {
    // 拦截器已提示
  }
}

onMounted(fetchProjects)
</script>

<style scoped>
.panel {
  min-height: 520px;
  border-radius: 12px;
}

.project-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.project-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border: 1px solid transparent;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s;
}

.project-item:hover {
  background: #f9fafb;
}

.project-item.active {
  background: #eef2ff;
  border-color: #c7d2fe;
}

.project-icon {
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: #eef2ff;
  color: #4f46e5;
  font-size: 17px;
}

.project-text {
  min-width: 0;
  flex: 1;
}

.project-name {
  font-size: 14px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.project-desc {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.check {
  color: #4f46e5;
}

.filters {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.filter-count {
  margin-left: auto;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
