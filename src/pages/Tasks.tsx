import React, { useEffect, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Alert,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Chip
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon, ContentCopy as CopyIcon } from '@mui/icons-material';
import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  Timestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import type { Task, Project, User, FunctionCategory, TaskStatus, TaskPhase } from '../types';

const Tasks: React.FC = () => {
  const { currentUser } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<FunctionCategory[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  
  // フィルター用のstate
  const [filterSystem, setFilterSystem] = useState<string>('');
  const [filterFunction, setFilterFunction] = useState<string>('');
  const [filterScreen, setFilterScreen] = useState<string>('');
  const [filterPhase, setFilterPhase] = useState<TaskPhase | ''>('');
  const [filterStatus, setFilterStatus] = useState<TaskStatus | ''>('');
  const [formData, setFormData] = useState({
    name: '',
    detail: '',
    assignedTo: '',
    categoryId: '',
    phase: 'requirements' as TaskPhase,
    startDate: '',
    endDate: '',
    status: 'scheduled' as TaskStatus
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (currentUser) {
      fetchProjects();
      fetchUsers();
    }
  }, [currentUser]);

  useEffect(() => {
    if (selectedProjectId) {
      fetchTasks();
      fetchCategories();
    }
  }, [selectedProjectId]);

  // フィルター適用
  useEffect(() => {
    applyFilters();
  }, [tasks, filterSystem, filterFunction, filterScreen, filterPhase, filterStatus]);

  const fetchProjects = async () => {
    try {
      const projectsRef = collection(db, 'projects');
      const q = query(projectsRef, where('members', 'array-contains', currentUser?.uid));
      const querySnapshot = await getDocs(q);
      
      const projectsList: Project[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        projectsList.push({
          id: doc.id,
          name: data.name,
          description: data.description,
          ownerId: data.ownerId,
          members: data.members,
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate()
        });
      });
      
      setProjects(projectsList);
      if (projectsList.length > 0) {
        setSelectedProjectId(projectsList[0].id);
      }
    } catch (err) {
      console.error('Error fetching projects:', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const usersRef = collection(db, 'users');
      const q = query(usersRef, where('status', '==', 'approved'));
      const querySnapshot = await getDocs(q);
      
      const usersList: User[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        usersList.push({
          id: doc.id,
          email: data.email,
          displayName: data.displayName,
          role: data.role,
          status: data.status,
          createdAt: data.createdAt?.toDate()
        });
      });
      
      setUsers(usersList);
    } catch (err) {
      console.error('Error fetching users:', err);
    }
  };

  const fetchCategories = async () => {
    try {
      const categoriesRef = collection(db, 'functionCategories');
      const q = query(categoriesRef, where('projectId', '==', selectedProjectId));
      const querySnapshot = await getDocs(q);
      
      const categoriesList: FunctionCategory[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        categoriesList.push({
          id: doc.id,
          projectId: data.projectId,
          system: data.system,
          function: data.function,
          screenName: data.screenName,
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate()
        });
      });
      
      setCategories(categoriesList);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  const fetchTasks = async () => {
    try {
      const tasksRef = collection(db, 'tasks');
      const q = query(tasksRef, where('projectId', '==', selectedProjectId));
      const querySnapshot = await getDocs(q);
      
      const tasksList: Task[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        tasksList.push({
          id: doc.id,
          projectId: data.projectId,
          name: data.name,
          detail: data.detail,
          assignedTo: data.assignedTo,
          categoryId: data.categoryId,
          phase: data.phase || 'requirements',
          startDate: data.startDate?.toDate(),
          endDate: data.endDate?.toDate(),
          status: data.status,
          completedAt: data.completedAt?.toDate(),
          createdAt: data.createdAt?.toDate(),
          updatedAt: data.updatedAt?.toDate()
        });
      });
      
      // 開始予定日順にソート
      tasksList.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
      
      setTasks(tasksList);
    } catch (err) {
      console.error('Error fetching tasks:', err);
      setError('タスクの取得に失敗しました');
    }
  };

  const handleOpenDialog = (task?: Task) => {
    if (task) {
      setEditingTask(task);
      setFormData({
        name: task.name,
        detail: task.detail,
        assignedTo: task.assignedTo,
        categoryId: task.categoryId,
        phase: task.phase,
        startDate: task.startDate.toISOString().split('T')[0],
        endDate: task.endDate.toISOString().split('T')[0],
        status: task.status
      });
    } else {
      setEditingTask(null);
      setFormData({
        name: '',
        detail: '',
        assignedTo: '',
        categoryId: '',
        phase: 'requirements',
        startDate: '',
        endDate: '',
        status: 'scheduled'
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingTask(null);
  };

  const handleCopy = (task: Task) => {
    setEditingTask(null); // 複写なので編集モードではない
    setFormData({
      name: `${task.name} - コピー`,
      detail: task.detail,
      assignedTo: task.assignedTo,
      categoryId: task.categoryId,
      phase: task.phase,
      startDate: task.startDate.toISOString().split('T')[0],
      endDate: task.endDate.toISOString().split('T')[0],
      status: 'scheduled' // ステータスは初期化
    });
    setOpenDialog(true);
  };

  const handleSubmit = async () => {
    try {
      setError('');
      
      if (!formData.name.trim() || !formData.assignedTo || !formData.startDate || !formData.endDate) {
        setError('必須項目を入力してください');
        return;
      }

      const taskData = {
        projectId: selectedProjectId,
        name: formData.name,
        detail: formData.detail,
        assignedTo: formData.assignedTo,
        categoryId: formData.categoryId,
        phase: formData.phase,
        startDate: Timestamp.fromDate(new Date(formData.startDate)),
        endDate: Timestamp.fromDate(new Date(formData.endDate)),
        status: formData.status,
        updatedAt: Timestamp.now()
      };

      if (editingTask) {
        const taskRef = doc(db, 'tasks', editingTask.id);
        await updateDoc(taskRef, {
          ...taskData,
          completedAt: formData.status === 'completed' ? Timestamp.now() : null
        });
        setSuccess('タスクを更新しました');
      } else {
        await addDoc(collection(db, 'tasks'), {
          ...taskData,
          createdAt: Timestamp.now()
        });
        setSuccess('タスクを作成しました');
      }

      handleCloseDialog();
      fetchTasks();
    } catch (err) {
      console.error('Error saving task:', err);
      setError('タスクの保存に失敗しました');
    }
  };

  const handleDelete = async (taskId: string) => {
    if (!window.confirm('このタスクを削除してもよろしいですか？')) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'tasks', taskId));
      setSuccess('タスクを削除しました');
      fetchTasks();
    } catch (err) {
      console.error('Error deleting task:', err);
      setError('タスクの削除に失敗しました');
    }
  };

  const getStatusLabel = (status: TaskStatus) => {
    switch (status) {
      case 'scheduled': return '予定';
      case 'in-progress': return '作業中';
      case 'completed': return '完了';
      default: return status;
    }
  };

  const getStatusColor = (status: TaskStatus): "default" | "warning" | "success" => {
    switch (status) {
      case 'scheduled': return 'default';
      case 'in-progress': return 'warning';
      case 'completed': return 'success';
      default: return 'default';
    }
  };

  const getPhaseLabel = (phase: TaskPhase) => {
    switch (phase) {
      case 'requirements': return '要件定義';
      case 'design': return '設計';
      case 'development': return '製造';
      case 'testing': return 'テスト';
      case 'deployment': return '本番移行';
      case 'operation': return '運用';
      default: return phase;
    }
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user?.displayName || 'Unknown';
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? `${category.system} / ${category.function}` : '-';
  };

  const applyFilters = () => {
    let filtered = [...tasks];

    if (filterSystem) {
      filtered = filtered.filter(task => {
        const cat = categories.find(c => c.id === task.categoryId);
        return cat?.system === filterSystem;
      });
    }

    if (filterFunction) {
      filtered = filtered.filter(task => {
        const cat = categories.find(c => c.id === task.categoryId);
        return cat?.function === filterFunction;
      });
    }

    if (filterScreen) {
      filtered = filtered.filter(task => {
        const cat = categories.find(c => c.id === task.categoryId);
        return cat?.screenName === filterScreen;
      });
    }

    if (filterPhase) {
      filtered = filtered.filter(task => task.phase === filterPhase);
    }

    if (filterStatus) {
      filtered = filtered.filter(task => task.status === filterStatus);
    }

    setFilteredTasks(filtered);
  };

  const clearFilters = () => {
    setFilterSystem('');
    setFilterFunction('');
    setFilterScreen('');
    setFilterPhase('');
    setFilterStatus('');
  };

  // フィルター用の選択肢を取得
  const uniqueSystems = Array.from(new Set(categories.map(c => c.system)));
  const uniqueFunctions = Array.from(new Set(categories.map(c => c.function)));
  const uniqueScreens = Array.from(new Set(categories.map(c => c.screenName)));

  return (
    <Container maxWidth="xl">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4">
            タスク管理
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>
            {success}
          </Alert>
        )}

        <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
          <FormControl sx={{ minWidth: 300 }}>
            <InputLabel>プロジェクト</InputLabel>
            <Select
              value={selectedProjectId}
              label="プロジェクト"
              onChange={(e) => setSelectedProjectId(e.target.value)}
            >
              {projects.map((project) => (
                <MenuItem key={project.id} value={project.id}>
                  {project.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
            disabled={!selectedProjectId}
          >
            新規タスク
          </Button>
        </Box>

        {/* フィルターセクション */}
        {selectedProjectId && (
          <Paper sx={{ p: 2, mb: 3 }}>
            <Typography variant="h6" sx={{ mb: 2 }}>検索フィルター</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
              <FormControl sx={{ minWidth: 200 }}>
                <InputLabel>システム</InputLabel>
                <Select
                  value={filterSystem}
                  label="システム"
                  onChange={(e) => setFilterSystem(e.target.value)}
                >
                  <MenuItem value="">すべて</MenuItem>
                  {uniqueSystems.map((sys) => (
                    <MenuItem key={sys} value={sys}>{sys}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              <FormControl sx={{ minWidth: 200 }}>
                <InputLabel>機能</InputLabel>
                <Select
                  value={filterFunction}
                  label="機能"
                  onChange={(e) => setFilterFunction(e.target.value)}
                >
                  <MenuItem value="">すべて</MenuItem>
                  {uniqueFunctions.map((func) => (
                    <MenuItem key={func} value={func}>{func}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              <FormControl sx={{ minWidth: 200 }}>
                <InputLabel>画面・帳票名</InputLabel>
                <Select
                  value={filterScreen}
                  label="画面・帳票名"
                  onChange={(e) => setFilterScreen(e.target.value)}
                >
                  <MenuItem value="">すべて</MenuItem>
                  {uniqueScreens.map((screen) => (
                    <MenuItem key={screen} value={screen}>{screen}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              <FormControl sx={{ minWidth: 150 }}>
                <InputLabel>工程</InputLabel>
                <Select
                  value={filterPhase}
                  label="工程"
                  onChange={(e) => setFilterPhase(e.target.value as TaskPhase | '')}
                >
                  <MenuItem value="">すべて</MenuItem>
                  <MenuItem value="requirements">要件定義</MenuItem>
                  <MenuItem value="design">設計</MenuItem>
                  <MenuItem value="development">製造</MenuItem>
                  <MenuItem value="testing">テスト</MenuItem>
                  <MenuItem value="deployment">本番移行</MenuItem>
                  <MenuItem value="operation">運用</MenuItem>
                </Select>
              </FormControl>
              
              <FormControl sx={{ minWidth: 150 }}>
                <InputLabel>ステータス</InputLabel>
                <Select
                  value={filterStatus}
                  label="ステータス"
                  onChange={(e) => setFilterStatus(e.target.value as TaskStatus | '')}
                >
                  <MenuItem value="">すべて</MenuItem>
                  <MenuItem value="scheduled">予定</MenuItem>
                  <MenuItem value="in-progress">作業中</MenuItem>
                  <MenuItem value="completed">完了</MenuItem>
                </Select>
              </FormControl>
              
              <Button
                variant="outlined"
                onClick={clearFilters}
                sx={{ minWidth: 120 }}
              >
                クリア
              </Button>
            </Box>
          </Paper>
        )}

        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>タスク名</TableCell>
                  <TableCell>担当者</TableCell>
                  <TableCell>機能分類</TableCell>
                  <TableCell>工程</TableCell>
                  <TableCell>開始予定日</TableCell>
                  <TableCell>終了予定日</TableCell>
                  <TableCell>ステータス</TableCell>
                  <TableCell>アクション</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredTasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center">
                      タスクがありません
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTasks.map((task) => (
                    <TableRow key={task.id}>
                      <TableCell>{task.name}</TableCell>
                      <TableCell>{getUserName(task.assignedTo)}</TableCell>
                      <TableCell>{getCategoryName(task.categoryId)}</TableCell>
                      <TableCell>{getPhaseLabel(task.phase)}</TableCell>
                      <TableCell>{task.startDate.toLocaleDateString('ja-JP')}</TableCell>
                      <TableCell>{task.endDate.toLocaleDateString('ja-JP')}</TableCell>
                      <TableCell>
                        <Chip
                          label={getStatusLabel(task.status)}
                          color={getStatusColor(task.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleOpenDialog(task)}
                          title="編集"
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="info"
                          onClick={() => handleCopy(task)}
                          title="複写"
                        >
                          <CopyIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(task.id)}
                          title="削除"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>

        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
          <DialogTitle>
            {editingTask ? 'タスク編集' : '新規タスク'}
          </DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="タスク名"
              type="text"
              fullWidth
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <TextField
              margin="dense"
              label="タスク詳細"
              type="text"
              fullWidth
              multiline
              rows={3}
              value={formData.detail}
              onChange={(e) => setFormData({ ...formData, detail: e.target.value })}
            />
            <FormControl fullWidth margin="dense" required>
              <InputLabel>担当者</InputLabel>
              <Select
                value={formData.assignedTo}
                label="担当者"
                onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
              >
                {users.map((user) => (
                  <MenuItem key={user.id} value={user.id}>
                    {user.displayName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth margin="dense">
              <InputLabel>機能分類</InputLabel>
              <Select
                value={formData.categoryId}
                label="機能分類"
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
              >
                <MenuItem value="">なし</MenuItem>
                {categories.map((category) => (
                  <MenuItem key={category.id} value={category.id}>
                    {category.system} / {category.function} / {category.screenName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl fullWidth margin="dense" required>
              <InputLabel>工程</InputLabel>
              <Select
                value={formData.phase}
                label="工程"
                onChange={(e) => setFormData({ ...formData, phase: e.target.value as TaskPhase })}
              >
                <MenuItem value="requirements">要件定義</MenuItem>
                <MenuItem value="design">設計</MenuItem>
                <MenuItem value="development">製造</MenuItem>
                <MenuItem value="testing">テスト</MenuItem>
                <MenuItem value="deployment">本番移行</MenuItem>
                <MenuItem value="operation">運用</MenuItem>
              </Select>
            </FormControl>
            <TextField
              margin="dense"
              label="開始予定日"
              type="date"
              fullWidth
              required
              InputLabelProps={{ shrink: true }}
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
            />
            <TextField
              margin="dense"
              label="終了予定日"
              type="date"
              fullWidth
              required
              InputLabelProps={{ shrink: true }}
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
            />
            <FormControl fullWidth margin="dense" required>
              <InputLabel>ステータス</InputLabel>
              <Select
                value={formData.status}
                label="ステータス"
                onChange={(e) => setFormData({ ...formData, status: e.target.value as TaskStatus })}
              >
                <MenuItem value="scheduled">予定</MenuItem>
                <MenuItem value="in-progress">作業中</MenuItem>
                <MenuItem value="completed">完了</MenuItem>
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>キャンセル</Button>
            <Button onClick={handleSubmit} variant="contained">
              {editingTask ? '更新' : '作成'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
};

export default Tasks;
