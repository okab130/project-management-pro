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
  InputLabel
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
import type { FunctionCategory, Project } from '../types';

const Categories: React.FC = () => {
  const { currentUser } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [categories, setCategories] = useState<FunctionCategory[]>([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<FunctionCategory | null>(null);
  const [formData, setFormData] = useState({
    system: '',
    function: '',
    screenName: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (currentUser) {
      fetchProjects();
    }
  }, [currentUser]);

  useEffect(() => {
    if (selectedProjectId) {
      fetchCategories();
    }
  }, [selectedProjectId]);

  const fetchProjects = async () => {
    try {
      const projectsRef = collection(db, 'projects');
      const q = query(
        projectsRef,
        where('members', 'array-contains', currentUser?.uid)
      );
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
      setError('プロジェクトの取得に失敗しました');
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
      setError('機能分類の取得に失敗しました');
    }
  };

  const handleOpenDialog = (category?: FunctionCategory) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        system: category.system,
        function: category.function,
        screenName: category.screenName
      });
    } else {
      setEditingCategory(null);
      setFormData({ system: '', function: '', screenName: '' });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingCategory(null);
    setFormData({ system: '', function: '', screenName: '' });
  };

  const handleCopy = (category: FunctionCategory) => {
    setEditingCategory(null); // 複写なので編集モードではない
    setFormData({
      system: category.system,
      function: category.function,
      screenName: `${category.screenName} - コピー`
    });
    setOpenDialog(true);
  };

  const handleSubmit = async () => {
    try {
      setError('');
      
      if (!formData.system.trim() || !formData.function.trim() || !formData.screenName.trim()) {
        setError('すべての項目を入力してください');
        return;
      }

      if (!selectedProjectId) {
        setError('プロジェクトを選択してください');
        return;
      }

      if (editingCategory) {
        const categoryRef = doc(db, 'functionCategories', editingCategory.id);
        await updateDoc(categoryRef, {
          system: formData.system,
          function: formData.function,
          screenName: formData.screenName,
          updatedAt: Timestamp.now()
        });
        setSuccess('機能分類を更新しました');
      } else {
        await addDoc(collection(db, 'functionCategories'), {
          projectId: selectedProjectId,
          system: formData.system,
          function: formData.function,
          screenName: formData.screenName,
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now()
        });
        setSuccess('機能分類を登録しました');
      }

      handleCloseDialog();
      fetchCategories();
    } catch (err) {
      console.error('Error saving category:', err);
      setError('機能分類の保存に失敗しました');
    }
  };

  const handleDelete = async (categoryId: string) => {
    if (!window.confirm('この機能分類を削除してもよろしいですか？')) {
      return;
    }

    try {
      await deleteDoc(doc(db, 'functionCategories', categoryId));
      setSuccess('機能分類を削除しました');
      fetchCategories();
    } catch (err) {
      console.error('Error deleting category:', err);
      setError('機能分類の削除に失敗しました');
    }
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4">
            機能分類マスタ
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
            新規登録
          </Button>
        </Box>

        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>システム</TableCell>
                  <TableCell>機能</TableCell>
                  <TableCell>画面・帳票名</TableCell>
                  <TableCell>アクション</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {categories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} align="center">
                      機能分類がありません
                    </TableCell>
                  </TableRow>
                ) : (
                  categories.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell>{category.system}</TableCell>
                      <TableCell>{category.function}</TableCell>
                      <TableCell>{category.screenName}</TableCell>
                      <TableCell>
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => handleOpenDialog(category)}
                          title="編集"
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="info"
                          onClick={() => handleCopy(category)}
                          title="複写"
                        >
                          <CopyIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDelete(category.id)}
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

        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>
            {editingCategory ? '機能分類編集' : '機能分類登録'}
          </DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="システム"
              type="text"
              fullWidth
              required
              value={formData.system}
              onChange={(e) => setFormData({ ...formData, system: e.target.value })}
            />
            <TextField
              margin="dense"
              label="機能"
              type="text"
              fullWidth
              required
              value={formData.function}
              onChange={(e) => setFormData({ ...formData, function: e.target.value })}
            />
            <TextField
              margin="dense"
              label="画面・帳票名"
              type="text"
              fullWidth
              required
              value={formData.screenName}
              onChange={(e) => setFormData({ ...formData, screenName: e.target.value })}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>キャンセル</Button>
            <Button onClick={handleSubmit} variant="contained">
              {editingCategory ? '更新' : '登録'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
};

export default Categories;
