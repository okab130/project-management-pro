import React, { useEffect, useState } from 'react';
import {
  Container,
  Box,
  Typography,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert
} from '@mui/material';
import {
  collection,
  getDocs,
  query,
  where
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import type { Task, Issue, Project } from '../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const Dashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [error, setError] = useState('');

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28'];

  useEffect(() => {
    if (currentUser) {
      fetchProjects();
    }
  }, [currentUser]);

  useEffect(() => {
    if (selectedProjectId) {
      fetchTasks();
      fetchIssues();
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
      
      setTasks(tasksList);
    } catch (err) {
      console.error('Error fetching tasks:', err);
      setError('タスクの取得に失敗しました');
    }
  };

  const fetchIssues = async () => {
    try {
      const issuesRef = collection(db, 'issues');
      const q = query(issuesRef, where('projectId', '==', selectedProjectId));
      const querySnapshot = await getDocs(q);
      
      const issuesList: Issue[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        issuesList.push({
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
      
      setIssues(issuesList);
    } catch (err) {
      console.error('Error fetching issues:', err);
      setError('課題の取得に失敗しました');
    }
  };

  const taskStats = {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'completed').length,
    inProgress: tasks.filter(t => t.status === 'in-progress').length,
    scheduled: tasks.filter(t => t.status === 'scheduled').length,
    completionRate: tasks.length > 0 ? Math.round((tasks.filter(t => t.status === 'completed').length / tasks.length) * 100) : 0
  };

  const issueStats = {
    total: issues.length,
    completed: issues.filter(i => i.status === 'completed').length,
    inProgress: issues.filter(i => i.status === 'in-progress').length,
    scheduled: issues.filter(i => i.status === 'scheduled').length,
    completionRate: issues.length > 0 ? Math.round((issues.filter(i => i.status === 'completed').length / issues.length) * 100) : 0
  };

  const taskChartData = [
    { name: '予定', value: taskStats.scheduled },
    { name: '作業中', value: taskStats.inProgress },
    { name: '完了', value: taskStats.completed }
  ];

  const issueChartData = [
    { name: '予定', value: issueStats.scheduled },
    { name: '作業中', value: issueStats.inProgress },
    { name: '完了', value: issueStats.completed }
  ];

  const combinedData = [
    {
      name: 'タスク',
      予定: taskStats.scheduled,
      作業中: taskStats.inProgress,
      完了: taskStats.completed
    },
    {
      name: 'Issue',
      予定: issueStats.scheduled,
      作業中: issueStats.inProgress,
      完了: issueStats.completed
    }
  ];

  return (
    <Container maxWidth="xl">
      <Box sx={{ mt: 4, mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4">
            ダッシュボード
          </Typography>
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
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
            {error}
          </Alert>
        )}

        {selectedProjectId ? (
          <>
            {/* KPI Cards */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mb: 4 }}>
              <Paper sx={{ flex: 1, minWidth: 250, p: 3 }}>
                <Typography variant="h6" color="primary" gutterBottom>
                  タスク総数
                </Typography>
                <Typography variant="h3">
                  {taskStats.total}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  完了率: {taskStats.completionRate}%
                </Typography>
              </Paper>

              <Paper sx={{ flex: 1, minWidth: 250, p: 3 }}>
                <Typography variant="h6" color="secondary" gutterBottom>
                  Issue総数
                </Typography>
                <Typography variant="h3">
                  {issueStats.total}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  完了率: {issueStats.completionRate}%
                </Typography>
              </Paper>

              <Paper sx={{ flex: 1, minWidth: 250, p: 3 }}>
                <Typography variant="h6" color="success.main" gutterBottom>
                  作業中
                </Typography>
                <Typography variant="h3">
                  {taskStats.inProgress + issueStats.inProgress}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  タスク: {taskStats.inProgress} / Issue: {issueStats.inProgress}
                </Typography>
              </Paper>

              <Paper sx={{ flex: 1, minWidth: 250, p: 3 }}>
                <Typography variant="h6" color="warning.main" gutterBottom>
                  完了済み
                </Typography>
                <Typography variant="h3">
                  {taskStats.completed + issueStats.completed}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  タスク: {taskStats.completed} / Issue: {issueStats.completed}
                </Typography>
              </Paper>
            </Box>

            {/* Charts */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              <Paper sx={{ flex: 1, minWidth: 400, p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  タスク・Issue ステータス別比較
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={combinedData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="予定" fill="#0088FE" />
                    <Bar dataKey="作業中" fill="#00C49F" />
                    <Bar dataKey="完了" fill="#FFBB28" />
                  </BarChart>
                </ResponsiveContainer>
              </Paper>

              <Paper sx={{ flex: 1, minWidth: 400, p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  タスクステータス分布
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={taskChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {taskChartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Paper>

              <Paper sx={{ flex: 1, minWidth: 400, p: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Issueステータス分布
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={issueChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${((percent || 0) * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {issueChartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Paper>
            </Box>
          </>
        ) : (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" color="text.secondary">
              プロジェクトを選択してください
            </Typography>
          </Paper>
        )}
      </Box>
    </Container>
  );
};

export default Dashboard;

