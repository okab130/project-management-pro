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
import type { Issue, Project, User, FunctionCategory, TaskStatus } from '../types';

const Issues: React.FC = () => {
  const { currentUser } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<FunctionCategory[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [issues, setIssues] = useState<Issue[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingIssue, setEditingIssue] = useState<Issue | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    detail: '',
    assignedTo: '',
    categoryId: '',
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
      fetchIssues();
      fetchCategories();
    }
  }, [selectedProjectId]);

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

  const fetchIssues = async () => {
    try {
      const IssuesRef = collection(db, 'Issues');
      const q = query(IssuesRef, where('projectId', '==', selectedProjectId));
      const querySnapshot = await getDocs(q);
      
      const IssuesList: Issue[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        IssuesList.push({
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
      
      setIssues(IssuesList);
    } catch (err) {
      console.error('Error fetching Issues:', err);
      setError('課題の取得に失敗しました');
    }
  };

  const handleOpenDialog = (Issue?: Issue) => {
    if (Issue) {
      setEditingIssue(Issue);
      setFormData({
        name: Issue.name,
        detail: Issue.detail,
        assignedTo: Issue.assignedTo,
        categoryId: Issue.categoryId,
        startDate: Issue.startDate.toISOString().split('T')[0],
        endDate: Issue.endDate.toISOString().split('T')[0],
        status: Issue.status
      });
    } else {
      setEditingIssue(null);
      setFormData({
        name: '',
        detail: '',
        assignedTo: '',
        categoryId: '',
        startDate: '',
        endDate: '',
        status: 'scheduled'
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingIssue(null);
  };

  const handleCopy = (issue: Issue) => {
    setEditingIssue(null); // 複写なので編集モードではない
    setFormData({
      name: `${issue.name} - コピー`,
      detail: issue.detail,
      assignedTo: issue.assignedTo,
      categoryId: issue.categoryId,
      startDate: issue.startDate.toISOString().split('T')[0],
      endDate: issue.endDate.toISOString().split('T')[0],
      status: 'scheduled' // 複写時はステータスを予定にリセット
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

      const IssueData = {
        projectId: selectedProjectId,
        name: formData.name,
        detail: formData.detail,
        assignedTo: formData.assignedTo,
        categoryId: formData.categoryId,
        startDate: Timestamp.fromDate(new Date(formData.startDate)),
        endDate: Timestamp.fromDate(new Date(formData.endDate)),
        status: formData.status,
        updatedAt: Timestamp.now()
      };

      if (editingIssue) {
        const IssueRef = doc(db, 'Issues', editingIssue.id);
        await updateDoc(IssueRef, {
          ...IssueData,
          completedAt: formData.status === 'completed' ? Timestamp.now() : null
        });
        setSuccess('課題を更新しました');
      } else {
        await addDoc(collection(db, 'Issues'), {
          ...IssueData,
          createdAt: Timestamp.now()
        });
        setSuccess('課題を作成しました');
      }

      handleCloseDialog();
      fetchIssues();
    } catch (err) {
      console.error('Error saving Issue:', err);
      setError('課題の保存に失敗しました');
    }
  };

  const handleDelete = async (IssueId: string) => {
    if (!window.confirm('この課題を削除してもよろしいですか？')) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'Issues', IssueId));
      setSuccess('課題を削除しました');
      fetchIssues();
    } catch (err) {
      console.error('Error deleting Issue:', err);
      setError('課題の削除に失敗しました');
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

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user?.displayName || 'Unknown';
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? `${category.system} / ${category.function}` : '-';
  };

  return (
    <Container maxWidth="xl">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4">
            課題管理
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
            新規課題
          </Button>
        </Box>

        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>課題名</TableCell>
                  <TableCell>担当者</TableCell>
                  <TableCell>機能分類</TableCell>
                  <TableCell>開始予定日</TableCell>
                  <TableCell>終了予定日</TableCell>
                  <TableCell>ステータス</TableCell>
                  <TableCell>アクション</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {issues.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center">
                      課題がありません
                    </TableCell>
                  </TableRow>
                ) : (
                  issues.map((issue) => (
                    <TableRow key={issue.id}>
                      <TableCell>{issue.name}</TableCell>
                      <TableCell>{getUserName(issue.assignedTo)}</TableCell>
                      <TableCell>{getCategoryName(issue.categoryId)}</TableCell>
                      <TableCell>{issue.startDate.toLocaleDateString('ja-JP')}</TableCell>
                      <TableCell>{issue.endDate.toLocaleDateString('ja-JP')}</TableCell>
                      <TableCell>
                        <Chip
                          label={getStatusLabel(issue.status)}
                          color={getStatusColor(issue.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleOpenDialog(issue)}
                          title="編集"
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="info"
                          onClick={() => handleCopy(issue)}
                          title="複写"
                        >
                          <CopyIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(issue.id)}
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
            {editingIssue ? '課題編集' : '新規課題'}
          </DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="課題名"
              type="text"
              fullWidth
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <TextField
              margin="dense"
              label="課題詳細"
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
              {editingIssue ? '更新' : '作成'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
};

export default Issues;
